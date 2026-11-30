/*
 * Keeps the list the same on every signed-in phone, using Firebase.
 *
 * The app is "phone first": it always works from the copy saved on the phone.
 * For every record (item, shop, trip...) it also remembers the version the server last confirmed.
 *
 *   phone  differs from confirmed  ->  this phone changed it    ->  send it
 *   server differs from confirmed  ->  another phone changed it ->  take it
 *
 * So changes made without internet are kept, and deleted items do not come back.
 */
(function () {
  'use strict';

  const COLLECTIONS = ['stores', 'items', 'trips', 'memory'];
  const KINDS = ['meta', ...COLLECTIONS];
  const BATCH_SIZE = 400; // Firestore accepts at most 500 changes in one go.

  /** A text form of a record that does not depend on the order of its fields. */
  const fingerprint = (record) => JSON.stringify(record, (key, value) => (
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map((k) => [k, value[k]]))
      : value
  ));

  const kindOf = (path) => path.split('/')[0];

  window.createShopSync = function createShopSync(settings, app) {
    let sdk = null; // Firebase functions, loaded only when needed
    let loading = null;
    let auth = null;
    let db = null;
    let user = null;
    let authKnown = false;
    let live = false; // true once it is safe to send and receive
    let connecting = false;
    let announcedReady = false;
    let session = 0; // goes up on every stop, so that late answers are ignored
    let ticket = 0;
    let problem = null; // { type: 'denied' | 'offline' | 'error', code }
    let listeners = [];
    const sending = new Map(); // path -> { value, ticket }
    const received = new Map(); // kind -> Map(path -> record), as confirmed by the server
    const unchecked = new Set(); // kinds that are not currently checked with the server

    const confirmed = () => app.confirmed();
    const expected = (path) => (sending.has(path) ? sending.get(path).value : confirmed()[path]);

    const listParts = ['lists', settings.listId];
    const refFor = (path) => sdk.doc(db, ...listParts, ...(path === 'meta' ? [] : path.split('/')));
    const collectionFor = (kind) => sdk.collection(db, ...listParts, kind);

    function toRecords(pairs) {
      const records = new Map();
      pairs.forEach(([path, data]) => {
        const record = app.clean(path, data);
        if (record) records.set(path, record);
      });
      return records;
    }

    /* ───────────── Status ───────────── */

    function status() {
      if (problem && problem.type === 'denied') return 'denied';
      if (!user) {
        if (!app.isEnabled()) return 'off';
        if (authKnown) return 'signed-out';
        return problem ? problem.type : 'connecting';
      }
      if (!navigator.onLine) return 'offline';
      if (problem) return problem.type;
      if (!live) return 'connecting';
      if (unchecked.size) return 'offline';
      if (received.size < KINDS.length) return 'connecting';
      return sending.size ? 'saving' : 'synced';
    }

    const report = () => app.status(status());

    /* ───────────── Sending ───────────── */

    /** What this phone has changed that has not been sent yet. */
    function localChanges() {
      const local = app.records();
      const changes = [];
      local.forEach((data, path) => {
        const value = fingerprint(data);
        if (value !== expected(path)) changes.push({ path, data, value });
      });
      new Set([...Object.keys(confirmed()), ...sending.keys()]).forEach((path) => {
        if (!local.has(path) && expected(path) !== undefined) changes.push({ path, data: null, value: undefined });
      });
      return changes;
    }

    function push() {
      if (!live) return;
      const changes = localChanges();
      for (let start = 0; start < changes.length; start += BATCH_SIZE) {
        send(changes.slice(start, start + BATCH_SIZE));
      }
      report();
    }

    function send(changes) {
      const mine = ++ticket;
      const current = session;
      const batch = sdk.writeBatch(db);
      changes.forEach(({ path, data, value }) => {
        if (data) batch.set(refFor(path), data);
        else batch.delete(refFor(path)); // really deleted, so it stops using storage
        sending.set(path, { value, ticket: mine });
      });
      const finished = () => changes.forEach(({ path }) => {
        if (sending.has(path) && sending.get(path).ticket === mine) sending.delete(path);
      });

      // Without internet this waits, and completes when the phone is back online.
      batch.commit().then(() => {
        if (current !== session) return;
        changes.forEach(({ path, value }) => {
          if (value === undefined) delete confirmed()[path];
          else confirmed()[path] = value;
        });
        finished();
        problem = null;
        app.persist();
        new Set(changes.map((change) => kindOf(change.path))).forEach(receive);
        report();
      }).catch((error) => {
        if (current !== session) return;
        finished(); // still "changed on this phone", so it is sent again next time
        fail(error);
      });
    }

    /* ───────────── Receiving ───────────── */

    function receive(kind) {
      if (!live || !received.has(kind)) return;
      const remote = received.get(kind);
      const local = app.records();
      const paths = new Set([...remote.keys(), ...Object.keys(confirmed()), ...local.keys()]
        .filter((path) => kindOf(path) === kind));
      const incoming = [];
      let noted = false;

      paths.forEach((path) => {
        if (sending.has(path)) return; // our newer change is on its way
        const here = local.has(path) ? fingerprint(local.get(path)) : undefined;
        const there = remote.has(path) ? fingerprint(remote.get(path)) : undefined;
        const before = confirmed()[path];
        if (here !== there) {
          if (here !== before) return; // an unsent change on this phone wins
          incoming.push({ path, data: remote.get(path) || null });
        }
        if (there !== before) {
          noted = true;
          if (there === undefined) delete confirmed()[path];
          else confirmed()[path] = there;
        }
      });

      if (incoming.length) app.apply(incoming);
      if (noted || incoming.length) app.persist();
      if (incoming.length) app.refresh();
    }

    function listen() {
      const current = session;
      KINDS.forEach((kind) => {
        const target = kind === 'meta' ? refFor('meta') : collectionFor(kind);
        listeners.push(sdk.onSnapshot(target, { includeMetadataChanges: true }, (snapshot) => {
          if (current !== session) return;
          if (snapshot.metadata.fromCache) {
            // Not checked with the server: something missing here must never count as deleted.
            unchecked.add(kind);
            received.delete(kind);
          } else {
            unchecked.delete(kind);
            const pairs = kind === 'meta'
              ? (snapshot.exists() ? [['meta', snapshot.data()]] : [])
              : snapshot.docs.map((entry) => [`${kind}/${entry.id}`, entry.data()]);
            received.set(kind, toRecords(pairs));
            if (problem && problem.type === 'offline') problem = null;
            receive(kind);
            if (!announcedReady && received.size === KINDS.length) {
              announcedReady = true;
              app.ready();
            }
          }
          report();
        }, (error) => {
          if (current !== session) return;
          stop(); // Firebase closes a listener after an error
          fail(error);
        }));
      });
    }

    /* ───────────── Connecting ───────────── */

    function stop() {
      session += 1;
      live = false;
      connecting = false;
      announcedReady = false;
      listeners.forEach((unsubscribe) => unsubscribe());
      listeners = [];
      sending.clear();
      received.clear();
      unchecked.clear();
    }

    function fail(error) {
      console.warn('Sync problem', error);
      const code = (error && error.code) || 'unknown';
      if (code === 'permission-denied') {
        stop();
        problem = { type: 'denied', code };
      } else if (code === 'unavailable' || !navigator.onLine) {
        problem = { type: 'offline', code };
      } else {
        problem = { type: 'error', code };
      }
      report();
    }

    async function fetchAll() {
      const groups = await Promise.all(COLLECTIONS.map(async (kind) => {
        const result = await sdk.getDocsFromServer(collectionFor(kind));
        return result.docs.map((entry) => [`${kind}/${entry.id}`, entry.data()]);
      }));
      const meta = await sdk.getDocFromServer(refFor('meta'));
      return toRecords([...(meta.exists() ? [['meta', meta.data()]] : []), ...groups.flat()]);
    }

    /** The first sign-in on a phone. Nothing on the phone changes until the server has answered. */
    async function firstLink(current) {
      const meta = await sdk.getDocFromServer(refFor('meta'));
      if (current !== session) return false;
      if (!meta.exists()) {
        // Nobody has synced yet, so this phone's list becomes the shared one.
        app.link({ cloud: null, confirmed: {}, addMine: false });
        return true;
      }
      let cloud = await fetchAll();
      if (current !== session) return false;
      let addMine = false;
      if (app.hasOwnList()) {
        const choice = await app.askMerge();
        if (current !== session) return false;
        if (choice !== 'add' && choice !== 'skip') {
          await signOut();
          return false;
        }
        addMine = choice === 'add';
        cloud = await fetchAll(); // it may have changed while the question was open
        if (current !== session) return false;
      }
      const known = {};
      cloud.forEach((record, path) => { known[path] = fingerprint(record); });
      app.link({ cloud, confirmed: known, addMine });
      return true;
    }

    async function connect() {
      if (!user || live || connecting) return;
      connecting = true;
      problem = null;
      const current = session;
      report();
      try {
        if (!app.isLinked() && !(await firstLink(current))) return;
        if (current !== session) return;
        live = true;
        push(); // send what changed on this phone while it was not connected
        listen();
      } catch (error) {
        if (current === session) fail(error);
      } finally {
        if (current === session) connecting = false;
        report();
      }
    }

    function onUser(next) {
      authKnown = true;
      if (user && next && user.uid === next.uid) return;
      stop();
      user = next;
      problem = null;
      if (user) {
        app.setEnabled();
        connect();
      }
      report();
    }

    function load() {
      if (!loading) {
        const base = `https://www.gstatic.com/firebasejs/${settings.sdkVersion}/firebase-`;
        loading = Promise.all(['app', 'auth', 'firestore'].map((name) => import(`${base}${name}.js`)))
          .then((modules) => {
            sdk = Object.assign({}, ...modules);
            // The app name keeps each app's sign-in separate, even at the same web address.
            const firebaseApp = sdk.initializeApp(settings.config, settings.listId);
            auth = sdk.getAuth(firebaseApp);
            db = sdk.getFirestore(firebaseApp);
            sdk.onAuthStateChanged(auth, onUser);
          })
          .catch((error) => {
            loading = null;
            throw Object.assign(new Error(error.message), { code: 'auth/network-request-failed' });
          });
      }
      return loading;
    }

    function retry() {
      if (!app.isEnabled() && !user) return;
      if (problem) problem = null;
      if (!sdk) load().catch(() => fail({ code: 'unavailable' }));
      else if (live) push(); // send again anything that failed
      else connect();
      report();
    }

    async function signIn(password) {
      await load();
      await sdk.signInWithEmailAndPassword(auth, settings.familyEmail, password);
    }

    async function signOut() {
      stop(); // stop first: clearing the phone must never delete the shared list
      user = null;
      problem = null;
      app.unlink();
      report();
      if (sdk) await sdk.signOut(auth);
    }

    window.addEventListener('online', retry);
    window.addEventListener('offline', report);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !live) retry();
    });

    return {
      start() {
        if (app.isEnabled()) retry();
        report();
      },
      push,
      retry,
      signIn,
      signOut,
      status,
      user: () => user,
      // Includes changes that are on their way but not yet confirmed by the server.
      unsent: () => (app.isLinked() ? localChanges().length + sending.size : 0),
      /** Another tab signed out, so this one must stop too. */
      detach() {
        if (!app.isLinked()) stop();
        report();
      }
    };
  };
})();
