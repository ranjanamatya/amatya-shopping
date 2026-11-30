/*
 * Amatya Shopping: a private shopping list organised by shop.
 * Plain JavaScript with no build step. Data is kept in this browser, and
 * js/sync.js can also share it between signed-in phones.
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'amatya-shopping:v1';
  const OLD_STORAGE_KEY = 'mero-jhola:v1';
  const CATALOG = window.SHOP_CATALOG;
  const CATEGORY_BY_ID = new Map(CATALOG.categories.map((c) => [c.id, c]));
  const CATEGORY_ORDER = new Map(CATALOG.categories.map((c, i) => [c.id, i]));

  const UNITS = ['pc', 'kg', 'g', 'L', 'ml', 'pack', 'bag', 'box', 'bottle', 'can', 'bunch', 'dozen'];
  const UNIT_WORDS = {
    x: 'pc', pc: 'pc', pcs: 'pc',
    kg: 'kg', kgs: 'kg', kilo: 'kg', kilos: 'kg',
    g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g',
    l: 'L', lt: 'L', ltr: 'L', litre: 'L', litres: 'L', liter: 'L', liters: 'L',
    ml: 'ml',
    pack: 'pack', packs: 'pack', pkt: 'pack', pkts: 'pack', packet: 'pack', packets: 'pack',
    bag: 'bag', bags: 'bag', box: 'box', boxes: 'box',
    bottle: 'bottle', bottles: 'bottle', can: 'can', cans: 'can', tin: 'can', tins: 'can',
    bunch: 'bunch', bunches: 'bunch', dozen: 'dozen', doz: 'dozen'
  };
  // Units that still make sense when only a number is typed ("2 achar" = 2 bottles).
  const CONTAINER_UNITS = new Set(['pack', 'bag', 'box', 'bottle', 'can', 'bunch']);

  const STORE_EMOJIS = ['🥦', '🏔️', '🛒', '💊', '🛍️', '🍅', '🥩', '🐟', '🍞', '🌶️', '🏬', '🎁'];
  const STORE_COLORS = ['#178841', '#b8235a', '#d4382c', '#2563c9', '#7552b8', '#c2650c', '#0d7f8c', '#5b6472'];
  const DEFAULT_STORES = [
    { id: 'woolworths', name: 'Woolworths', emoji: '🥦', color: '#178841' },
    { id: 'nepali', name: 'Nepali Store', emoji: '🏔️', color: '#b8235a' },
    { id: 'coles', name: 'Coles', emoji: '🛒', color: '#d4382c' },
    { id: 'chemist', name: 'Chemist', emoji: '💊', color: '#2563c9' },
    { id: 'other', name: 'Other', emoji: '🛍️', color: '#7552b8' }
  ].map((store, order) => ({ ...store, order }));
  const DEFAULT_STORE_IDS = new Set(DEFAULT_STORES.map((s) => s.id));
  const HISTORY_CHOICES = [3, 6, 12, 0]; // months; 0 keeps everything
  const STARTERS = ['Milk', 'Eggs', 'Bread', 'Onions', 'Basmati rice', 'Masoor dal', 'Turmeric', 'Wai Wai noodles'];
  const PAGE_TITLES = { list: 'Amatya Shopping', add: 'Quick Add', history: 'History', settings: 'Settings' };

  /* ───────────────────────── Small helpers ───────────────────────── */

  const $ = (id) => document.getElementById(id);

  /** Builds an element. Text is always added as text, never as HTML. */
  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    Object.entries(props || {}).forEach(([key, value]) => {
      if (value === null || value === undefined || value === false) return;
      if (key === 'class') el.className = value;
      else if (key === 'color') el.style.setProperty('--store', value);
      else if (key === 'width%') el.style.width = value + '%';
      else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
      else if (key === 'checked' || key === 'selected' || key === 'value') el[key] = value;
      else el.setAttribute(key, value === true ? '' : value);
    });
    el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false && c !== ''));
    return el;
  }

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const norm = (text) => String(text).toLowerCase().replace(/\s+/g, ' ').trim();
  const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const round2 = (n) => Math.round(n * 100) / 100;
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const money = (n) => state.settings.currency + n.toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sumPrices = (items) => round2(items.reduce((total, item) => total + (item.price || 0), 0));

  function formatQty(item) {
    if (item.unit === 'pc') return `× ${item.qty}`;
    if (item.qty > 1 && CONTAINER_UNITS.has(item.unit)) {
      return `${item.qty} ${item.unit}${/(x|ch)$/.test(item.unit) ? 'es' : 's'}`;
    }
    return `${item.qty} ${item.unit}`;
  }

  /* ───────────────────────── Saved data ───────────────────────── */

  const text = (value, max = 80) => (typeof value === 'string'
    ? value.trim().slice(0, max).replace(/\p{Surrogate}/gu, '').trim() // never leave half an emoji
    : '');
  const number = (value, min, max, fallback) => {
    if (value === null || value === undefined || value === '') return fallback;
    const n = Number(value);
    return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
  };
  const isId = (value) => typeof value === 'string' && /^[\w-]{1,40}$/.test(value) && !/^__.*__$/.test(value);
  const safeId = (value) => (isId(value) ? value : uid());
  const list = (value) => (Array.isArray(value) ? value.filter((v) => v && typeof v === 'object') : []);

  function freshState() {
    return {
      version: 1,
      settings: { name: '', currency: '$', budget: null, theme: 'auto', nepali: true, keepMonths: 12 },
      stores: DEFAULT_STORES.map((s) => ({ ...s })),
      items: [],
      trips: [],
      memory: Object.create(null)
    };
  }

  function cleanLine(raw) {
    return {
      name: text(raw.name),
      ne: text(raw.ne),
      emoji: text(raw.emoji, 8),
      qty: number(raw.qty, 0.01, 9999, 1),
      unit: UNITS.includes(raw.unit) ? raw.unit : 'pc',
      cat: CATEGORY_BY_ID.has(raw.cat) ? raw.cat : 'other',
      price: number(raw.price, 0, 100000, null),
      note: text(raw.note, 140)
    };
  }

  /** The settings that everyone sharing the list sees. Name and colours stay personal. */
  const cleanShared = (raw) => ({
    currency: text(raw.currency, 3) || '$',
    budget: number(raw.budget, 1, 1000000, null),
    keepMonths: HISTORY_CHOICES.includes(raw.keepMonths) ? raw.keepMonths : 12
  });

  const cleanStore = (raw, order) => ({
    id: safeId(raw.id),
    name: text(raw.name, 30) || 'Shop',
    emoji: text(raw.emoji, 8) || '🛍️',
    color: /^#[0-9a-f]{6}$/i.test(raw.color) ? raw.color : STORE_COLORS[0],
    order: number(raw.order, 0, 1e9, order)
  });

  const cleanItem = (raw) => ({
    ...cleanLine(raw),
    id: safeId(raw.id),
    storeId: text(raw.storeId, 40) || DEFAULT_STORES[0].id,
    done: raw.done === true,
    addedAt: number(raw.addedAt, 0, 1e15, 0)
  });

  const cleanTrip = (raw) => ({
    id: safeId(raw.id),
    storeId: text(raw.storeId, 40),
    storeName: text(raw.storeName, 30) || 'Shop',
    storeEmoji: text(raw.storeEmoji, 8) || '🛍️',
    date: Number.isNaN(Date.parse(raw.date)) ? new Date(0).toISOString() : String(raw.date),
    total: number(raw.total, 0, 1000000, null),
    items: list(raw.items).map(cleanLine).filter((item) => item.name)
  });

  const cleanMemory = (raw) => ({
    name: text(raw.name),
    ne: text(raw.ne),
    emoji: text(raw.emoji, 8),
    storeId: text(raw.storeId, 40),
    cat: CATEGORY_BY_ID.has(raw.cat) ? raw.cat : 'other',
    unit: UNITS.includes(raw.unit) ? raw.unit : 'pc',
    unitPrice: number(raw.unitPrice, 0, 1000000, null),
    count: number(raw.count, 0, 1e6, 0)
  });

  const byShopOrder = (a, b) => a.order - b.order || a.id.localeCompare(b.id);
  const newestFirst = (a, b) => Date.parse(b.date) - Date.parse(a.date);

  /** Checks every value, so a damaged or edited backup cannot break the app. */
  function cleanState(raw) {
    const result = freshState();
    if (!raw || typeof raw !== 'object') return result;

    const settings = raw.settings || {};
    result.settings = {
      ...cleanShared(settings),
      name: text(settings.name, 30),
      theme: ['auto', 'light', 'dark'].includes(settings.theme) ? settings.theme : 'auto',
      nepali: settings.nepali !== false
    };

    const stores = list(raw.stores).map(cleanStore).sort(byShopOrder);
    if (stores.length) result.stores = stores;
    result.items = list(raw.items).map(cleanItem).filter((item) => item.name);
    result.trips = list(raw.trips).map(cleanTrip);

    if (raw.memory && typeof raw.memory === 'object') {
      Object.keys(raw.memory).forEach((key) => {
        const entry = raw.memory[key];
        if (!entry || typeof entry !== 'object' || !text(entry.name)) return;
        result.memory[text(key)] = cleanMemory(entry);
      });
    }
    return result;
  }

  const noSync = () => ({ enabled: false, linked: false, confirmed: Object.create(null) });

  /** The list and the sync notes are saved together, so one can never be lost without the other. */
  function loadSaved() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(OLD_STORAGE_KEY);
      if (!saved) return { state: freshState(), syncInfo: noSync() };
      const data = JSON.parse(saved);
      const syncInfo = noSync();
      // Sync notes are only trusted with a complete list. Otherwise an empty list
      // could look like "everything was deleted" to the other phones.
      if (data && data.sync && ['stores', 'items', 'trips'].every((key) => Array.isArray(data[key]))) {
        syncInfo.enabled = data.sync.enabled === true;
        syncInfo.linked = data.sync.linked === true;
        Object.assign(syncInfo.confirmed, data.sync.confirmed);
      }
      return { state: cleanState(data), syncInfo };
    } catch (error) {
      console.error('Could not read the saved list', error);
      // Keep a copy of the unreadable data before anything overwrites it.
      try {
        localStorage.setItem(STORAGE_KEY + ':damaged', localStorage.getItem(STORAGE_KEY) || '');
      } catch (_) { /* storage is not available */ }
      return { state: freshState(), syncInfo: noSync() };
    }
  }

  let { state, syncInfo } = loadSaved();
  let cloudSync = null;

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, sync: syncInfo }));
    } catch (error) {
      console.error('Could not save the list', error);
      toast('Could not save. Your phone storage may be full, or private browsing is on.');
    }
  }

  function save() {
    persist();
    if (cloudSync) cloudSync.push();
  }

  /** Removes history older than the chosen time, to keep storage small. */
  function tripsOlderThan(months) {
    if (!months) return [];
    const limit = new Date();
    limit.setMonth(limit.getMonth() - months);
    return state.trips.filter((trip) => Date.parse(trip.date) < limit.getTime());
  }

  function pruneHistory() {
    const old = new Set(tripsOlderThan(state.settings.keepMonths).map((trip) => trip.id));
    if (!old.size) return;
    state.trips = state.trips.filter((trip) => !old.has(trip.id));
    save();
    render();
  }

  const ui = { tab: 'list', filter: 'all', target: 'auto', category: 'all', search: '' };

  const getStore = (id) => state.stores.find((s) => s.id === id);
  // If another phone removed a shop, its items still show, under the first shop.
  const shopIdOf = (item) => (getStore(item.storeId) ? item.storeId : state.stores[0].id);

  /* ───────────────────────── Item lookup ───────────────────────── */

  const LOOKUP = new Map();
  (function buildLookup() {
    const addKey = (key, entry) => {
      const k = norm(key);
      if (k && !LOOKUP.has(k)) LOOKUP.set(k, entry);
    };
    // Real names first, so a nickname never hides a real item.
    CATALOG.items.forEach((entry) => addKey(entry.name, entry));
    CATALOG.items.forEach((entry) => {
      entry.aliases.forEach((alias) => addKey(alias, entry));
      addKey(entry.ne, entry);
    });
    CATALOG.items.forEach((entry) => {
      const name = norm(entry.name);
      if (name.endsWith('oes')) addKey(name.slice(0, -2), entry);
      else if (name.endsWith('s')) addKey(name.slice(0, -1), entry);
      else addKey(name + 's', entry);
    });
  })();

  /** exact = the same item. Otherwise it is only a hint for category and shop. */
  function findInCatalog(name) {
    const key = norm(name);
    if (LOOKUP.has(key)) return { entry: LOOKUP.get(key), exact: true };

    const padded = ` ${key} `;
    let best = null;
    LOOKUP.forEach((entry, candidate) => {
      const at = padded.lastIndexOf(` ${candidate} `);
      if (at === -1) return;
      if (!best || candidate.length > best.length || (candidate.length === best.length && at > best.at)) {
        best = { entry, length: candidate.length, at };
      }
    });
    return best ? { entry: best.entry, exact: false } : { entry: null, exact: false };
  }

  /** Reads "2 kg rice", "rice 5kg", "milk x2" or just "milk". */
  function parseEntry(input) {
    const clean = input.replace(/\s+/g, ' ').trim();
    const words = clean.split(' ');
    const NUM = '(\\d+(?:\\.\\d+)?)';
    const result = (name, qty, unitWord) => {
      const value = Number(qty);
      if (!(value > 0 && value <= 9999)) return { name: clean, qty: null, unit: null };
      const word = unitWord ? unitWord.toLowerCase() : null;
      return { name: name.join(' '), qty: value, unit: word && word !== 'x' ? UNIT_WORDS[word] : null };
    };
    const isUnit = (word) => Object.prototype.hasOwnProperty.call(UNIT_WORDS, String(word).toLowerCase());
    if (words.length < 2) return { name: clean, qty: null, unit: null };

    // Number at the start
    let match = words[0].match(new RegExp(`^${NUM}([a-z×]*)$`, 'i'));
    if (match) {
      let rest = words.slice(1);
      let unit = match[2].replace('×', 'x');
      if (!unit && rest.length > 1 && isUnit(rest[0])) [unit, ...rest] = rest;
      // Product names such as "2 minute noodles" or "3 in 1 coffee" stay whole.
      if ((!unit || isUnit(unit)) && !/^(in|minute|min)$/i.test(rest[0])) return result(rest, match[1], unit);
    }

    // Number at the end
    const last = words[words.length - 1];
    match = last.match(new RegExp(`^[x×]${NUM}$`, 'i')) || last.match(new RegExp(`^${NUM}[x×]$`, 'i'));
    if (match) return result(words.slice(0, -1), match[1], null);

    match = last.match(new RegExp(`^${NUM}([a-z]+)$`, 'i'));
    if (match && isUnit(match[2])) return result(words.slice(0, -1), match[1], match[2]);

    if (words.length > 2 && isUnit(last) && new RegExp(`^${NUM}$`).test(words[words.length - 2])) {
      return result(words.slice(0, -2), words[words.length - 2], last);
    }
    return { name: clean, qty: null, unit: null };
  }

  /** Works out all details for something she typed or tapped. */
  function describe(input, forcedStoreId) {
    const parsed = parseEntry(input);
    if (!parsed.name) return null;
    const { entry, exact } = findInCatalog(parsed.name);
    const name = text(exact ? entry.name : capitalise(parsed.name));
    const remembered = state.memory[norm(name)];

    const storeId = [forcedStoreId, remembered && remembered.storeId, entry && entry.store]
      .find((id) => id && getStore(id)) || state.stores[0].id;

    const usualUnit = (remembered && remembered.unit) || (exact ? entry.unit : 'pc');
    let unit = parsed.unit;
    if (!unit) unit = parsed.qty === null || CONTAINER_UNITS.has(usualUnit) ? usualUnit : 'pc';
    const qty = parsed.qty === null ? 1 : parsed.qty;

    const price = remembered && remembered.unitPrice !== null && remembered.unit === unit
      ? round2(remembered.unitPrice * qty)
      : null;

    return {
      name,
      ne: exact ? entry.ne : (remembered ? remembered.ne : ''),
      emoji: exact ? entry.emoji : (remembered ? remembered.emoji : ''),
      qty,
      unit,
      typedQty: parsed.qty !== null,
      cat: (remembered && remembered.cat) || (entry ? entry.cat : 'other'),
      storeId,
      price,
      note: ''
    };
  }

  function remember(item) {
    const key = norm(item.name);
    const previous = state.memory[key];
    state.memory[key] = {
      name: item.name,
      ne: item.ne,
      emoji: item.emoji,
      storeId: item.storeId,
      cat: item.cat,
      unit: item.unit,
      unitPrice: item.price !== null ? item.price / item.qty : (previous && previous.unit === item.unit ? previous.unitPrice : null),
      count: previous ? previous.count : 0
    };
  }

  function setQuantity(item, qty, unit) {
    item.price = item.price !== null && unit === item.unit ? round2((item.price / item.qty) * qty) : null;
    item.qty = qty;
    item.unit = unit;
  }

  /** Adds to the list without creating the same item twice in one shop. */
  function putOnList(input, forcedStoreId) {
    const details = describe(input, forcedStoreId);
    if (!details) return null;
    const { typedQty, ...fields } = details;
    const existing = state.items.find((i) => shopIdOf(i) === fields.storeId && norm(i.name) === norm(fields.name));

    if (existing) {
      const wasDone = existing.done;
      existing.done = false;
      if (typedQty) setQuantity(existing, fields.qty, fields.unit);
      return { item: existing, status: wasDone || typedQty ? 'updated' : 'exists' };
    }
    const item = { ...fields, id: uid(), done: false, addedAt: Date.now() };
    state.items.push(item);
    return { item, status: 'added' };
  }

  function addFromText(input, forcedStoreId) {
    const results = input.split(/[,;\n]+/).map((part) => putOnList(part.trim(), forcedStoreId)).filter(Boolean);
    if (!results.length) return;
    save();
    render();

    if (results.length > 1) {
      toast(`Added ${plural(results.length, 'item')} to your list`);
      return;
    }
    const [{ item, status }] = results;
    const store = getStore(shopIdOf(item));
    if (status === 'exists') {
      toast(`${item.name} is already on your list`, 'Add 1 more', () => {
        setQuantity(item, round2(item.qty + stepFor(item.unit)), item.unit);
        save();
        render();
      });
    } else {
      toast(`${status === 'added' ? 'Added' : 'Updated'} ${item.name} · ${store.name}`, 'Edit', () => openItem(item.id));
    }
    flash(item.id);
  }

  function removeItem(id, message) {
    const index = state.items.findIndex((i) => i.id === id);
    if (index === -1) return;
    const [item] = state.items.splice(index, 1);
    save();
    render();
    toast(message || `Removed ${item.name}`, 'Undo', () => {
      if (!getStore(item.storeId)) item.storeId = state.stores[0].id;
      state.items.splice(index, 0, item);
      save();
      render();
    });
  }

  const stepFor = (unit) => (unit === 'g' || unit === 'ml' ? 100 : 1);

  /* ───────────────────────── Toast and dialogs ───────────────────────── */

  let toastTimer;
  function toast(message, actionLabel, action) {
    const box = $('toast');
    const button = $('toast-action');
    $('toast-text').textContent = message;
    button.hidden = !actionLabel;
    button.textContent = actionLabel || '';
    button.onclick = action ? () => { box.hidden = true; action(); } : null;
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.hidden = true; }, actionLabel ? 5500 : 3500);
  }

  function openDialog(dialog) {
    $('toast').hidden = true;
    hideSuggestions();
    dialog.showModal();
  }

  function confirmBox({ title, message, okLabel, danger }, onOk) {
    const dialog = $('confirm-dialog');
    $('confirm-title').textContent = title;
    $('confirm-message').textContent = message;
    const ok = $('confirm-ok');
    ok.textContent = okLabel;
    ok.className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;
    ok.onclick = () => { dialog.close(); onOk(); };
    openDialog(dialog);
  }

  function radioChip(group, value, label, checked, extra) {
    return h('label', { class: 'radio-chip', ...extra },
      h('input', { type: 'radio', name: group, value, checked }),
      h('span', null, label));
  }

  const pickedValue = (form, group) => {
    const picked = form.querySelector(`input[name="${group}"]:checked`);
    return picked ? picked.value : null;
  };

  /* ───────────────────────── Edit item ───────────────────────── */

  let editingId = null;

  function openItem(id) {
    const item = state.items.find((i) => i.id === id);
    if (!item) return;
    editingId = id;
    $('item-name').value = item.name;
    $('item-qty').value = item.qty;
    $('item-unit').replaceChildren(...UNITS.map((u) => h('option', { value: u, selected: u === item.unit }, u === 'pc' ? 'pieces' : u)));
    $('item-stores').replaceChildren(...state.stores.map((s) =>
      radioChip('item-store', s.id, `${s.emoji} ${s.name}`, s.id === shopIdOf(item), { color: s.color })));
    $('item-cat').replaceChildren(...CATALOG.categories.map((c) =>
      h('option', { value: c.id, selected: c.id === item.cat }, `${c.emoji} ${c.name}`)));
    $('item-price').value = item.price === null ? '' : item.price;
    $('item-price-label').textContent = `Price, total (${state.settings.currency})`;
    $('item-note').value = item.note;
    openDialog($('item-dialog'));
  }

  function saveItem(event) {
    event.preventDefault();
    const item = state.items.find((i) => i.id === editingId);
    const name = text($('item-name').value);
    if (!name) { $('item-name').focus(); return; }
    if (item) {
      if (norm(name) !== norm(item.name)) {
        const { entry, exact } = findInCatalog(name);
        item.ne = exact ? entry.ne : '';
        item.emoji = exact ? entry.emoji : '';
      }
      item.name = name;
      item.qty = number($('item-qty').value, 0.01, 9999, item.qty);
      item.unit = $('item-unit').value;
      item.storeId = pickedValue($('item-form'), 'item-store') || item.storeId;
      item.cat = $('item-cat').value;
      item.price = number($('item-price').value, 0, 100000, null);
      item.note = text($('item-note').value, 140);
      remember(item);
      // Clearing the price should also forget it.
      if (item.price === null) state.memory[norm(item.name)].unitPrice = null;
      save();
      render();
    } else {
      toast('That item was removed on another phone.');
    }
    $('item-dialog').close();
  }

  function stepQty(direction) {
    const input = $('item-qty');
    const step = stepFor($('item-unit').value);
    const next = round2((Number(input.value) || 0) + direction * step);
    if (next > 0 && next <= 9999) input.value = next;
  }

  /* ───────────────────────── Finish shopping ───────────────────────── */

  let finishingStoreId = null;

  function openFinish(storeId) {
    const store = getStore(storeId);
    const bought = state.items.filter((i) => shopIdOf(i) === storeId && i.done);
    if (!store || !bought.length) return;
    finishingStoreId = storeId;

    const allPriced = bought.every((i) => i.price !== null);
    const estimate = sumPrices(bought);
    const left = state.items.filter((i) => shopIdOf(i) === storeId && !i.done).length;

    $('finish-title').textContent = `Finish at ${store.name}`;
    $('finish-info').textContent = `${plural(bought.length, 'item')} in your trolley.` +
      (left ? ` ${plural(left, 'item')} not ticked will stay on your list.` : '');
    $('finish-total-label').textContent = `Total paid in ${state.settings.currency} (optional)`;
    $('finish-total').value = allPriced ? estimate.toFixed(2) : '';
    $('finish-hint').textContent = allPriced
      ? 'This is your estimate. Change it to match your receipt.'
      : 'Type the total from your receipt to track your spending.';
    openDialog($('finish-dialog'));
  }

  function finishShopping(event) {
    event.preventDefault();
    const store = getStore(finishingStoreId);
    const bought = state.items.filter((i) => shopIdOf(i) === finishingStoreId && i.done);
    $('finish-dialog').close();
    if (!store || !bought.length) return;

    const trip = {
      id: uid(),
      storeId: store.id,
      storeName: store.name,
      storeEmoji: store.emoji,
      date: new Date().toISOString(),
      total: number($('finish-total').value, 0, 1000000, null),
      items: bought.map(cleanLine)
    };
    bought.forEach((item) => {
      remember(item);
      state.memory[norm(item.name)].count += 1;
    });
    state.trips.unshift(trip);
    const boughtIds = new Set(bought.map((i) => i.id));
    state.items = state.items.filter((i) => !boughtIds.has(i.id));
    save();
    render();

    toast('Well done! Saved to history 🎉', 'Undo', () => {
      state.trips = state.trips.filter((t) => t.id !== trip.id);
      bought.forEach((item) => {
        const memory = state.memory[norm(item.name)];
        if (memory && memory.count > 0) memory.count -= 1;
        if (!getStore(item.storeId)) item.storeId = state.stores[0].id;
      });
      state.items.push(...bought);
      save();
      render();
    });
  }

  /* ───────────────────────── Share ───────────────────────── */

  function listAsText() {
    const stores = state.stores.filter((s) => ui.filter === 'all' || s.id === ui.filter);
    const blocks = stores.map((store) => {
      const lines = sortItems(state.items.filter((i) => shopIdOf(i) === store.id && !i.done))
        .map((i) => `• ${i.name}${i.qty === 1 && i.unit === 'pc' ? '' : ` (${formatQty(i)})`}${i.note ? `: ${i.note}` : ''}`);
      return lines.length ? `${store.emoji} ${store.name}\n${lines.join('\n')}` : null;
    }).filter(Boolean);
    return blocks.length ? `🛍️ Amatya Shopping list\n\n${blocks.join('\n\n')}` : '';
  }

  async function shareList() {
    const message = listAsText();
    if (!message) { toast('Nothing to share yet. Add some items first.'); return; }
    if (navigator.share) {
      try {
        await navigator.share({ text: message });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(message);
      toast('List copied. Paste it into a message.');
    } catch (_) {
      window.prompt('Copy your list:', message);
    }
  }

  /* ───────────────────────── Screen: My List ───────────────────────── */

  const sortItems = (items) => [...items].sort((a, b) =>
    (CATEGORY_ORDER.get(a.cat) - CATEGORY_ORDER.get(b.cat)) || (a.addedAt - b.addedAt));

  const nepaliName = (ne) => (state.settings.nepali && ne ? h('span', { class: 'ne', lang: 'ne' }, ne) : null);
  const itemEmoji = (item) => item.emoji || CATEGORY_BY_ID.get(item.cat).emoji;

  function itemRow(item) {
    const details = [nepaliName(item.ne), item.note ? h('span', { class: 'note' }, item.note) : null].filter(Boolean);
    return h('li', { class: `item${item.done ? ' done' : ''}`, 'data-id': item.id },
      h('button', {
        class: 'check', type: 'button', role: 'checkbox', 'aria-checked': String(item.done),
        'aria-label': `${item.name} in trolley`, onclick: () => toggleDone(item.id)
      }, h('span', null, '✓')),
      h('button', { class: 'item-main', type: 'button', title: 'Edit', onclick: () => openItem(item.id) },
        h('span', { class: 'item-emoji', 'aria-hidden': 'true' }, itemEmoji(item)),
        h('span', { class: 'item-text' },
          h('span', { class: 'item-name' }, item.name),
          details.length ? h('span', { class: 'item-meta' }, details) : null),
        h('span', { class: 'item-side' },
          h('span', { class: 'qty' }, formatQty(item)),
          item.price !== null ? h('span', { class: 'price' }, money(item.price)) : null)));
  }

  function toggleDone(id) {
    const item = state.items.find((i) => i.id === id);
    if (!item) return;
    item.done = !item.done;
    if (navigator.vibrate) navigator.vibrate(12);
    save();
    render();
    const row = document.querySelector(`.item[data-id="${id}"] .check`);
    if (row) row.focus({ preventScroll: true });
  }

  function flash(id) {
    const row = document.querySelector(`.item[data-id="${id}"]`);
    if (row) row.classList.add('flash');
  }

  function storeCard(store, items) {
    const waiting = sortItems(items.filter((i) => !i.done));
    const done = sortItems(items.filter((i) => i.done));
    const estimate = sumPrices(items);
    return h('section', { class: 'store-card', color: store.color },
      h('header', { class: 'store-head' },
        h('span', { class: 'store-icon', 'aria-hidden': 'true' }, store.emoji),
        h('div', null,
          h('h2', null, store.name),
          h('p', null, waiting.length ? `${plural(waiting.length, 'item')} to buy` : 'All picked up!')),
        estimate > 0 ? h('span', { class: 'store-total', title: 'Estimated total' }, money(estimate)) : null),
      waiting.length ? h('ul', { class: 'items' }, waiting.map(itemRow)) : null,
      done.length ? [
        h('p', { class: 'trolley-label' }, `In trolley (${done.length})`),
        h('ul', { class: 'items' }, done.map(itemRow)),
        h('button', { class: 'btn btn-finish', type: 'button', onclick: () => openFinish(store.id) }, '✓ Finish shopping here')
      ] : null);
  }

  function summaryCard(items) {
    const done = items.filter((i) => i.done).length;
    const left = items.length - done;
    const estimate = sumPrices(items);
    const percent = Math.round((done / items.length) * 100);
    const unpriced = items.some((i) => i.price === null);
    return h('div', { class: 'summary' },
      h('div', { class: 'summary-top' },
        h('div', null,
          h('p', { class: 'summary-big' }, left ? `${plural(left, 'item')} to buy` : 'All done! 🎉'),
          h('p', { class: 'summary-sub' }, `${done} of ${items.length} in your trolley`)),
        estimate > 0 ? h('div', { class: 'summary-money' },
          h('p', { class: 'summary-big' }, money(estimate)),
          h('p', { class: 'summary-sub' }, unpriced ? 'estimate so far' : 'estimated total')) : null),
      h('div', { class: 'progress', role: 'progressbar', 'aria-label': 'Shopping progress', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(percent) },
        h('span', { 'width%': percent })));
  }

  function emptyState(store) {
    const starters = STARTERS.filter((name) => {
      const entry = LOOKUP.get(norm(name));
      return !store || entry.store === store.id;
    });
    return h('div', { class: 'empty' },
      h('div', { class: 'empty-icon', 'aria-hidden': 'true' }, store ? store.emoji : '🛍️'),
      h('h2', null, store ? `Nothing for ${store.name} yet` : 'Your shopping list is empty'),
      h('p', null, 'Type an item in the box above, or tap one here.'),
      starters.length ? h('div', { class: 'starter-chips' }, starters.map((name) =>
        h('button', { type: 'button', class: 'starter', onclick: () => addFromText(name, store && store.id) },
          `${LOOKUP.get(norm(name)).emoji} ${name}`))) : null,
      h('a', { class: 'btn btn-primary', href: '#add' }, 'Browse all items'));
  }

  function chip(label, active, onclick, color, count) {
    return h('button', {
      class: `chip${active ? ' active' : ''}`, type: 'button', 'aria-pressed': String(active), color, onclick
    }, label, count ? h('b', null, String(count)) : null);
  }

  /** Redraws a row of chips and keeps it scrolled where she left it. */
  function fillChips(container, chips) {
    const scroll = container.scrollLeft;
    const hadFocus = container.contains(document.activeElement);
    container.replaceChildren(...chips);
    container.scrollLeft = scroll;
    if (hadFocus) {
      const active = container.querySelector('.active');
      if (active) active.focus({ preventScroll: true });
    }
  }

  function renderList() {
    if (ui.filter !== 'all' && !getStore(ui.filter)) ui.filter = 'all';
    const waiting = (id) => state.items.filter((i) => !i.done && (id === 'all' || shopIdOf(i) === id)).length;
    const pick = (id) => () => { ui.filter = id; renderList(); };

    fillChips($('store-chips'), [
      chip('All', ui.filter === 'all', pick('all'), null, waiting('all')),
      ...state.stores.map((s) => chip(`${s.emoji} ${s.name}`, ui.filter === s.id, pick(s.id), s.color, waiting(s.id)))
    ]);

    const selected = ui.filter === 'all' ? null : getStore(ui.filter);
    $('add-input').placeholder = selected ? `Add to ${selected.name}…` : 'Add item… milk, 2kg aalu';

    const visible = state.items.filter((i) => !selected || shopIdOf(i) === selected.id);
    $('summary').replaceChildren(...(visible.length ? [summaryCard(visible)] : []));

    const cards = state.stores
      .map((store) => ({ store, items: visible.filter((i) => shopIdOf(i) === store.id) }))
      .filter((group) => group.items.length)
      .map((group) => storeCard(group.store, group.items));
    const groups = $('list-groups');
    groups.className = cards.length > 1 ? 'groups many' : 'groups';
    groups.replaceChildren(...(cards.length ? cards : [emptyState(selected)]));
  }

  /* ───────────────────────── Typing suggestions ───────────────────────── */

  let suggestionIndex = -1;
  let suggestions = [];

  function findSuggestions(query) {
    const key = norm(query);
    if (!key) return [];
    const seen = new Set();
    const found = [];
    const consider = (candidate, aliases, bonus) => {
      const name = norm(candidate.name);
      if (seen.has(name)) return;
      const others = [norm(candidate.ne || ''), ...aliases];
      let score = null;
      if (name.startsWith(key)) score = 0;
      else if (others.includes(key)) score = 0;
      else if (others.some((w) => w.startsWith(key))) score = 1;
      else if ([name, ...others].some((w) => w.includes(` ${key}`))) score = 2;
      if (score === null) return;
      seen.add(name);
      found.push({ ...candidate, score: score - bonus });
    };
    Object.values(state.memory)
      .sort((a, b) => b.count - a.count)
      .forEach((m) => {
        const entry = LOOKUP.get(norm(m.name));
        consider(m, entry ? entry.aliases : [], 0.5);
      });
    CATALOG.items.forEach((entry) => consider(entry, entry.aliases, 0));
    return found.sort((a, b) => a.score - b.score).slice(0, 6);
  }

  function showSuggestions() {
    const value = $('add-input').value;
    const parsed = parseEntry(value);
    suggestions = /[,;]/.test(value) || parsed.name.length < 2 ? [] : findSuggestions(parsed.name);
    suggestionIndex = -1;
    drawSuggestions(parsed);
  }

  function drawSuggestions(parsed) {
    const box = $('suggestions');
    box.hidden = !suggestions.length;
    $('add-input').setAttribute('aria-expanded', String(!box.hidden));
    if (suggestionIndex === -1) $('add-input').removeAttribute('aria-activedescendant');
    else $('add-input').setAttribute('aria-activedescendant', `suggestion-${suggestionIndex}`);
    box.replaceChildren(...suggestions.map((s, index) => {
      const forced = ui.filter === 'all' ? null : ui.filter;
      const target = [forced, s.storeId || s.store].map(getStore).find(Boolean) || state.stores[0];
      return h('li', {
        id: `suggestion-${index}`, role: 'option', 'aria-selected': String(index === suggestionIndex),
        // Stops the text box losing focus before the tap is registered.
        onpointerdown: (e) => e.preventDefault(),
        onclick: () => chooseSuggestion(s.name, parsed || parseEntry($('add-input').value))
      },
      h('span', { class: 'item-emoji', 'aria-hidden': 'true' }, s.emoji || CATEGORY_BY_ID.get(s.cat).emoji),
      h('span', { class: 'item-text' }, h('span', { class: 'item-name' }, s.name), nepaliName(s.ne)),
      h('span', { class: 'suggestion-store' }, target.name));
    }));
  }

  function hideSuggestions() {
    suggestions = [];
    suggestionIndex = -1;
    drawSuggestions();
  }

  function submitText(value) {
    $('add-input').value = '';
    hideSuggestions();
    addFromText(value, ui.filter === 'all' ? null : ui.filter);
  }

  function chooseSuggestion(name, parsed) {
    let value = name;
    if (parsed.qty !== null) value = `${name} ${parsed.unit ? `${parsed.qty}${parsed.unit}` : `x${parsed.qty}`}`;
    submitText(value);
  }

  function onAddKeys(event) {
    if (event.key === 'Escape') { hideSuggestions(); return; }
    if (!suggestions.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const size = suggestions.length + 1;
      suggestionIndex = ((suggestionIndex + 1 + step + size) % size) - 1;
      drawSuggestions();
    } else if (event.key === 'Enter' && suggestionIndex >= 0) {
      event.preventDefault();
      chooseSuggestion(suggestions[suggestionIndex].name, parseEntry($('add-input').value));
    }
  }

  /* ───────────────────────── Screen: Quick Add ───────────────────────── */

  function onListMatch(name) {
    return state.items.find((i) => !i.done && norm(i.name) === norm(name) &&
      (ui.target === 'auto' || shopIdOf(i) === ui.target));
  }

  function tile(candidate) {
    const existing = onListMatch(candidate.name);
    return h('button', {
      class: `tile${existing ? ' added' : ''}`, type: 'button', 'aria-pressed': String(Boolean(existing)),
      'data-name': candidate.name,
      onclick: () => {
        const current = onListMatch(candidate.name);
        if (current) removeItem(current.id, `Removed ${current.name}`);
        else addFromText(candidate.name, ui.target === 'auto' ? null : ui.target);
        const again = [...document.querySelectorAll('.tile')].find((t) => t.dataset.name === candidate.name);
        if (again) again.focus({ preventScroll: true });
      }
    },
    h('span', { class: 'tile-mark', 'aria-hidden': 'true' }, existing ? '✓' : '+'),
    h('span', { class: 'tile-emoji', 'aria-hidden': 'true' }, candidate.emoji || CATEGORY_BY_ID.get(candidate.cat).emoji),
    h('span', { class: 'tile-name' }, candidate.name),
    nepaliName(candidate.ne));
  }

  const tileSection = (title, items) => [
    h('h2', { class: 'section-title' }, title),
    h('div', { class: 'tiles' }, items.map(tile))
  ];

  function renderBrowse() {
    if (ui.target !== 'auto' && !getStore(ui.target)) ui.target = 'auto';
    const favourites = Object.values(state.memory)
      .filter((m) => m.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 18);
    if (ui.category === 'favourites' && !favourites.length) ui.category = 'all';

    const pickTarget = (id) => () => { ui.target = id; renderBrowse(); };
    fillChips($('target-chips'), [
      chip('✨ Best shop', ui.target === 'auto', pickTarget('auto')),
      ...state.stores.map((s) => chip(`${s.emoji} ${s.name}`, ui.target === s.id, pickTarget(s.id), s.color))
    ]);

    const categories = CATALOG.categories.filter((c) => CATALOG.items.some((i) => i.cat === c.id));
    const pickCategory = (id) => () => { ui.category = id; renderBrowse(); };
    fillChips($('category-chips'), [
      chip('All', ui.category === 'all', pickCategory('all')),
      ...(favourites.length ? [chip('⭐ Buy again', ui.category === 'favourites', pickCategory('favourites'))] : []),
      ...categories.map((c) => chip(`${c.emoji} ${c.name}`, ui.category === c.id, pickCategory(c.id)))
    ]);

    const content = [];
    const query = norm(ui.search);
    if (query) {
      const matches = CATALOG.items.filter((i) =>
        [i.name, i.ne, ...i.aliases].some((w) => norm(w).includes(query)));
      const inCatalog = new Set(CATALOG.items.map((i) => norm(i.name)));
      const own = Object.values(state.memory).filter((m) => !inCatalog.has(norm(m.name)) && norm(m.name).includes(query));
      const all = [...own, ...matches];
      if (!all.some((i) => norm(i.name) === query) && !findInCatalog(query).exact) {
        const typed = ui.search.trim();
        content.push(h('button', {
          class: 'btn btn-soft btn-block add-custom', type: 'button',
          onclick: () => {
            addFromText(typed, ui.target === 'auto' ? null : ui.target);
            $('search-input').value = '';
            ui.search = '';
            renderBrowse();
          }
        }, `+ Add “${typed}” to my list`));
      }
      if (all.length) content.push(h('div', { class: 'tiles' }, all.map(tile)));
    } else {
      if (favourites.length && (ui.category === 'all' || ui.category === 'favourites')) {
        content.push(tileSection('⭐ Buy again', favourites));
      }
      categories
        .filter((c) => ui.category === 'all' || ui.category === c.id)
        .forEach((c) => content.push(tileSection(`${c.emoji} ${c.name}`, CATALOG.items.filter((i) => i.cat === c.id))));
    }
    $('browse-content').replaceChildren(...content.flat());
  }

  /* ───────────────────────── Screen: History ───────────────────────── */

  function buyAgain(trip) {
    const storeId = getStore(trip.storeId) ? trip.storeId : null;
    trip.items.forEach((line) => {
      const amount = line.unit === 'pc' ? `x${line.qty}` : `${line.qty}${line.unit}`;
      const result = putOnList(`${line.name} ${amount}`, storeId);
      if (result && result.status === 'added') {
        Object.assign(result.item, { name: line.name, ne: line.ne, emoji: line.emoji, cat: line.cat, price: line.price, note: line.note });
      }
    });
    save();
    ui.filter = storeId || 'all';
    location.hash = 'list';
    render();
    toast(`Added ${plural(trip.items.length, 'item')} back to your list`);
  }

  function deleteTrip(trip) {
    confirmBox({
      title: 'Delete this trip?',
      message: 'It will be removed from your history and spending totals.',
      okLabel: 'Delete', danger: true
    }, () => {
      state.trips = state.trips.filter((t) => t.id !== trip.id);
      save();
      render();
    });
  }

  function tripCard(trip) {
    const when = new Date(trip.date).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    return h('details', { class: 'trip' },
      h('summary', null,
        h('span', { class: 'store-icon', 'aria-hidden': 'true' }, trip.storeEmoji),
        h('span', { class: 'item-text' },
          h('span', { class: 'item-name' }, trip.storeName),
          h('span', { class: 'item-meta' }, `${when} · ${plural(trip.items.length, 'item')}`)),
        h('span', { class: 'trip-total' }, trip.total === null ? '–' : money(trip.total))),
      h('ul', null, trip.items.map((line) =>
        h('li', null, h('span', null, `${itemEmoji(line)} ${line.name}`), h('span', null, formatQty(line))))),
      h('div', { class: 'button-row' },
        h('button', { class: 'btn btn-primary', type: 'button', onclick: () => buyAgain(trip) }, 'Buy these again'),
        h('button', { class: 'btn btn-danger-text', type: 'button', onclick: () => deleteTrip(trip) }, 'Delete')));
  }

  function renderHistory() {
    const container = $('history-content');
    if (!state.trips.length) {
      container.replaceChildren(h('div', { class: 'empty' },
        h('div', { class: 'empty-icon', 'aria-hidden': 'true' }, '🧾'),
        h('h2', null, 'No shopping trips yet'),
        h('p', null, 'Tick items while you shop, then tap “Finish shopping here”. Your trips and spending will show up here.'),
        h('a', { class: 'btn btn-primary', href: '#list' }, 'Go to my list')));
      return;
    }

    const now = new Date();
    const thisMonth = state.trips.filter((t) => {
      const d = new Date(t.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    const totalOf = (trips) => round2(trips.reduce((sum, t) => sum + (t.total || 0), 0));
    const spent = totalOf(thisMonth);
    const budget = state.settings.budget;
    const monthName = now.toLocaleDateString('en-AU', { month: 'long' });

    const byStore = new Map();
    thisMonth.forEach((t) => {
      const key = t.storeName;
      byStore.set(key, (byStore.get(key) || 0) + (t.total || 0));
    });
    const rows = [...byStore.entries()].filter(([, total]) => total > 0).sort((a, b) => b[1] - a[1]);

    const nodes = [
      h('div', { class: 'summary' },
        h('p', { class: 'summary-sub' }, `Spent in ${monthName}`),
        h('p', { class: 'summary-huge' }, money(spent)),
        h('p', { class: 'summary-sub' }, plural(thisMonth.length, 'shopping trip') +
          (thisMonth.some((t) => t.total === null) ? ' · some without a total' : '')),
        budget ? [
          h('div', { class: `progress${spent > budget ? ' over' : ''}` }, h('span', { 'width%': Math.min(100, (spent / budget) * 100) })),
          h('p', { class: 'summary-sub' }, spent > budget
            ? `${money(round2(spent - budget))} over your ${money(budget)} budget`
            : `${money(round2(budget - spent))} left of your ${money(budget)} budget`)
        ] : null)
    ];

    if (rows.length) {
      const max = rows[0][1];
      nodes.push(h('div', { class: 'card' },
        h('h2', null, 'This month by shop'),
        h('ul', { class: 'bars' }, rows.map(([name, total]) => {
          const store = state.stores.find((s) => s.name === name);
          return h('li', { color: store ? store.color : null },
            h('div', null, h('span', null, name), h('strong', null, money(round2(total)))),
            h('div', { class: 'bar' }, h('span', { 'width%': (total / max) * 100 })));
        }))));
    }

    // Open cards stay open when the screen redraws.
    const open = new Set([...container.querySelectorAll('details[open]')].map((d) => d.dataset.id));
    nodes.push(h('h2', { class: 'section-title' }, 'Past trips'));
    nodes.push(...state.trips.map((trip) => {
      const card = tripCard(trip);
      card.dataset.id = trip.id;
      card.open = open.has(trip.id);
      return card;
    }));
    container.replaceChildren(...nodes);
  }

  /* ───────────────────────── Screen: Settings ───────────────────────── */

  function renderSettings() {
    const { settings } = state;
    if (document.activeElement !== $('set-name')) $('set-name').value = settings.name;
    if (document.activeElement !== $('set-budget')) $('set-budget').value = settings.budget === null ? '' : settings.budget;
    $('set-currency').value = settings.currency;
    $('set-theme').value = settings.theme;
    $('set-nepali').checked = settings.nepali;
    $('set-history').value = String(settings.keepMonths);
    $('storage-note').textContent = syncInfo.linked
      ? 'Your list is saved on this phone and online. Deleting something here also deletes it online.'
      : 'Your list is saved only on this device. Save a backup now and then, or use it to move your list to a new phone.';
    renderAccount();
    $('store-manager').replaceChildren(...state.stores.map((store) =>
      h('li', { color: store.color },
        h('button', { type: 'button', onclick: () => openStore(store.id) },
          h('span', { class: 'store-icon', 'aria-hidden': 'true' }, store.emoji),
          h('span', null, store.name),
          h('span', { class: 'edit-label' }, 'Edit')))));
  }

  let editingStoreId = null;

  function openStore(id) {
    const store = id ? getStore(id) : null;
    editingStoreId = store ? store.id : null;
    const emoji = store ? store.emoji : '🛍️';
    const color = store ? store.color : STORE_COLORS[state.stores.length % STORE_COLORS.length];
    const emojis = STORE_EMOJIS.includes(emoji) ? STORE_EMOJIS : [emoji, ...STORE_EMOJIS];
    const colors = STORE_COLORS.includes(color) ? STORE_COLORS : [color, ...STORE_COLORS];
    $('store-dialog-title').textContent = store ? 'Edit shop' : 'New shop';
    $('store-name').value = store ? store.name : '';
    $('store-emojis').replaceChildren(...emojis.map((e) => radioChip('store-emoji', e, e, e === emoji)));
    $('store-colors').replaceChildren(...colors.map((c, i) => {
      const swatch = radioChip('store-color', c, '', c === color, { color: c, class: 'radio-chip swatch' });
      swatch.querySelector('input').setAttribute('aria-label', `Colour ${i + 1}`);
      return swatch;
    }));
    $('store-delete').hidden = !store || state.stores.length < 2;
    openDialog($('store-dialog'));
  }

  function saveStore(event) {
    event.preventDefault();
    const name = text($('store-name').value, 30);
    if (!name) { $('store-name').focus(); return; }
    const values = {
      name,
      emoji: pickedValue($('store-form'), 'store-emoji') || '🛍️',
      color: pickedValue($('store-form'), 'store-color') || STORE_COLORS[0]
    };
    const store = getStore(editingStoreId);
    if (store) {
      Object.assign(store, values);
    } else if (editingStoreId) {
      toast('That shop was removed on another phone.');
    } else {
      state.stores.push({ id: uid(), ...values, order: 1 + Math.max(...state.stores.map((s) => s.order)) });
    }
    save();
    render();
    $('store-dialog').close();
  }

  function deleteStore() {
    const store = getStore(editingStoreId);
    if (!store || state.stores.length < 2) return;
    const fallback = state.stores.find((s) => s.id !== store.id);
    const count = state.items.filter((i) => shopIdOf(i) === store.id).length;
    $('store-dialog').close();
    confirmBox({
      title: `Delete ${store.name}?`,
      message: count ? `${plural(count, 'item')} will move to ${fallback.name}.` : 'Your history is kept.',
      okLabel: 'Delete shop', danger: true
    }, () => {
      state.items.forEach((i) => { if (shopIdOf(i) === store.id) i.storeId = fallback.id; });
      state.stores = state.stores.filter((s) => s.id !== store.id);
      save();
      render();
    });
  }

  /* ───────────────────────── Backup ───────────────────────── */

  function saveBackup() {
    const today = new Date();
    const stamp = [today.getFullYear(), today.getMonth() + 1, today.getDate()]
      .map((n) => String(n).padStart(2, '0')).join('-');
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = h('a', { href: url, download: `amatya-shopping-backup-${stamp}.json` });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    toast('Backup file created');
  }

  async function restoreBackup(event) {
    const input = event.target;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    let data;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('File is too large');
      data = JSON.parse(await file.text());
      if (!data || !Array.isArray(data.items) || !Array.isArray(data.stores)) throw new Error('Not a backup file');
    } catch (error) {
      console.error(error);
      toast('That file is not an Amatya Shopping backup.');
      return;
    }
    confirmBox({
      title: 'Restore this backup?',
      message: syncInfo.linked
        ? 'It will replace the shared list, shops and history for everyone who shares it.'
        : 'It will replace the list, shops and history on this device.',
      okLabel: 'Restore'
    }, () => {
      state = cleanState(data);
      save();
      applyTheme();
      render();
      toast('Backup restored');
    });
  }

  function eraseAll() {
    const shared = syncInfo.linked;
    confirmBox({
      title: shared ? 'Erase for everyone?' : 'Erase everything?',
      message: shared
        ? 'The list, shops and history will be deleted online and for everyone who shares them. This cannot be undone.'
        : 'Your list, shops, history and settings will be deleted from this device. This cannot be undone.',
      okLabel: shared ? 'Erase for everyone' : 'Erase', danger: true
    }, () => {
      state = freshState();
      ui.filter = 'all';
      ui.target = 'auto';
      save();
      applyTheme();
      render();
      toast('Everything was erased');
    });
  }

  function changeHistoryLimit(event) {
    const months = Number(event.target.value);
    const old = tripsOlderThan(months).length;
    const apply = () => {
      state.settings.keepMonths = months;
      save();
      pruneHistory();
      render();
    };
    if (!old) { apply(); return; }
    event.target.value = String(state.settings.keepMonths); // unchanged until she agrees
    confirmBox({
      title: 'Delete older history?',
      message: `${plural(old, 'older trip')} will be deleted${syncInfo.linked ? ' for everyone who shares the list' : ''}.`,
      okLabel: 'Delete', danger: true
    }, apply);
  }

  /* ───────────────────────── Sharing between phones ───────────────────────── */

  // Firebase does not allow "/" in a record name.
  const memoryId = (key) => `m_${encodeURIComponent(key.replace(/\p{Surrogate}/gu, ''))}`;

  /** The shared data as separate records, so two phones can change different things safely. */
  function sharedRecords() {
    const records = new Map([['meta', cleanShared(state.settings)]]);
    state.stores.forEach((s) => records.set(`stores/${s.id}`, cleanStore(s, 0)));
    state.items.forEach((i) => records.set(`items/${i.id}`, cleanItem(i)));
    state.trips.forEach((t) => records.set(`trips/${t.id}`, cleanTrip(t)));
    Object.keys(state.memory).forEach((key) => {
      records.set(`memory/${memoryId(key)}`, { key, ...cleanMemory(state.memory[key]) });
    });
    return records;
  }

  /** Checks a record that arrived from Firebase. */
  function cleanRecord(path, data) {
    const [kind, id] = path.split('/');
    if (!data || typeof data !== 'object') return null;
    if (kind === 'meta') return cleanShared(data);
    if (kind === 'memory') {
      const key = text(data.key);
      return key && text(data.name) && memoryId(key) === id ? { key, ...cleanMemory(data) } : null;
    }
    if (!isId(id)) return null;
    if (kind === 'stores') return cleanStore({ ...data, id }, 999);
    if (kind === 'trips') return cleanTrip({ ...data, id });
    const item = cleanItem({ ...data, id });
    return item.name ? item : null;
  }

  /** Puts changes from other phones into the list. */
  function applyRecords(changes) {
    changes.forEach(({ path, data }) => {
      const [kind, id] = path.split('/');
      if (kind === 'meta') {
        if (data) Object.assign(state.settings, data);
      } else if (kind === 'memory') {
        if (data) {
          const { key, ...entry } = data;
          state.memory[key] = entry;
        } else {
          const key = Object.keys(state.memory).find((k) => memoryId(k) === id);
          if (key !== undefined) delete state.memory[key];
        }
      } else {
        const index = state[kind].findIndex((record) => record.id === id);
        if (!data) {
          if (index !== -1) state[kind].splice(index, 1);
        } else if (index !== -1) {
          // Updating the same object keeps "Undo" and "Add 1 more" working.
          Object.assign(state[kind][index], data);
        } else {
          state[kind].push({ ...data });
        }
      }
    });
    if (!state.stores.length) state.stores = DEFAULT_STORES.map((s) => ({ ...s }));
    state.stores.sort(byShopOrder);
    state.trips.sort(newestFirst);
  }

  const hasOwnList = () => state.items.length > 0 || state.trips.length > 0 ||
    Object.keys(state.memory).length > 0 || state.stores.some((s) => !DEFAULT_STORE_IDS.has(s.id));

  /** Adds this phone's own list to the shared one, without making doubles. */
  function mergeOwnList(mine) {
    const shopFor = new Map();
    let order = Math.max(...state.stores.map((s) => s.order));
    mine.stores.forEach((shop) => {
      const match = getStore(shop.id) || state.stores.find((s) => norm(s.name) === norm(shop.name));
      if (match) {
        shopFor.set(shop.id, match.id);
      } else if (!DEFAULT_STORE_IDS.has(shop.id) || mine.items.some((i) => i.storeId === shop.id)) {
        order += 1;
        state.stores.push({ ...shop, order });
        shopFor.set(shop.id, shop.id);
      }
    });
    const newShop = (id) => shopFor.get(id) || state.stores[0].id;
    mine.items.forEach((item) => {
      const storeId = newShop(item.storeId);
      if (state.items.some((i) => shopIdOf(i) === storeId && norm(i.name) === norm(item.name))) return;
      state.items.push({ ...item, storeId, id: state.items.some((i) => i.id === item.id) ? uid() : item.id });
    });
    mine.trips.forEach((trip) => {
      if (!state.trips.some((t) => t.id === trip.id)) state.trips.push(trip);
    });
    state.trips.sort(newestFirst);
    Object.keys(mine.memory).forEach((key) => {
      if (!state.memory[key]) state.memory[key] = { ...mine.memory[key], storeId: newShop(mine.memory[key].storeId) };
    });
  }

  /** Runs once, the first time this phone is connected to the shared list. */
  function linkPhone({ cloud, confirmed, addMine }) {
    if (hasOwnList()) {
      try {
        localStorage.setItem(STORAGE_KEY + ':before-sync', JSON.stringify(state));
      } catch (_) { /* a safety copy only */ }
    }
    if (cloud) {
      const mine = state;
      state = freshState();
      Object.assign(state.settings, { name: mine.settings.name, theme: mine.settings.theme, nepali: mine.settings.nepali });
      state.stores = [];
      applyRecords([...cloud].map(([path, data]) => ({ path, data })));
      if (addMine) mergeOwnList(mine);
    }
    syncInfo = { enabled: true, linked: true, confirmed: Object.assign(Object.create(null), confirmed) };
    persist();
    render();
  }

  /** Signing out removes the shared list from this phone. An unshared list is left alone. */
  function unlinkPhone() {
    if (syncInfo.linked) {
      const { name, theme, nepali } = state.settings;
      state = freshState();
      Object.assign(state.settings, { name, theme, nepali });
      ui.filter = 'all';
      ui.target = 'auto';
    }
    syncInfo = noSync();
    persist();
    render();
  }

  function askMerge() {
    const dialog = $('merge-dialog');
    $('merge-message').textContent = state.items.length
      ? `This phone already has its own list with ${plural(state.items.length, 'item')}.`
      : 'This phone already has its own history or shops.';
    dialog.returnValue = '';
    openDialog(dialog);
    return new Promise((resolve) => {
      dialog.addEventListener('close', () => resolve(dialog.returnValue), { once: true });
    });
  }

  const SYNC_LABELS = {
    off: 'Sign in to share between phones',
    connecting: 'Connecting…',
    saving: 'Saving…',
    synced: 'Synced',
    offline: 'Offline · changes will sync later',
    'signed-out': 'Signed out · tap to sign in again',
    denied: 'No access yet · tap for help',
    error: 'Sync problem · tap for details'
  };

  function renderSyncStatus() {
    if (!cloudSync) return;
    const status = cloudSync.status();
    const pill = $('sync-pill');
    pill.hidden = false;
    pill.dataset.status = status;
    $('sync-pill-text').textContent = SYNC_LABELS[status];
    if (ui.tab === 'settings') renderAccount();
  }

  function renderAccount() {
    $('sync-card').hidden = !cloudSync;
    if (!cloudSync) return;
    const status = cloudSync.status();
    const user = cloudSync.user();
    const askToSignIn = status === 'off' || status === 'signed-out';
    $('signin-form').hidden = !askToSignIn;
    $('sync-account').hidden = askToSignIn;
    $('signin-lead').textContent = status === 'signed-out'
      ? 'Please type the family password again to keep sharing. Your list is still on this phone.'
      : 'Type your family password to see the same list on every phone.';
    $('sync-status').dataset.status = status;
    $('sync-status').textContent = {
      connecting: 'Connecting…',
      saving: 'Saving your changes…',
      synced: 'Up to date. Changes appear on other signed-in phones.',
      offline: 'No connection. Keep using the list. Changes are sent when you are back online.',
      denied: 'Firebase has not allowed this sign-in to open the list yet.',
      error: 'Something went wrong while syncing. Your list is safe on this phone.'
    }[status] || '';
    $('sync-denied').hidden = status !== 'denied';
    $('sync-uid').textContent = user ? user.uid : '';
    $('retry-btn').hidden = !['denied', 'error', 'offline'].includes(status);
    $('signout-btn').hidden = !user;
  }

  const SIGN_IN_ERRORS = {
    'auth/invalid-credential': 'That password is not correct.',
    'auth/wrong-password': 'That password is not correct.',
    'auth/user-not-found': 'That password is not correct.',
    'auth/invalid-email': 'The family account is not set up correctly.',
    'auth/missing-password': 'Please type the family password.',
    'auth/user-disabled': 'The family account is turned off in Firebase.',
    'auth/too-many-requests': 'Too many tries. Please wait a few minutes.',
    'auth/network-request-failed': 'No connection. Please check your internet.',
    'auth/operation-not-allowed': 'Email sign-in is not turned on in Firebase yet.',
    'auth/configuration-not-found': 'Sign-in is not set up in Firebase yet.'
  };

  function showSignInError(message) {
    $('signin-error').textContent = message;
    $('signin-error').hidden = !message;
  }

  const signInMessage = (error) => SIGN_IN_ERRORS[error.code] || `Could not sign in (${error.code || 'unknown error'}).`;

  async function onSignIn(event) {
    event.preventDefault();
    const button = $('signin-btn');
    showSignInError('');
    button.disabled = true;
    button.textContent = 'Signing in…';
    try {
      await cloudSync.signIn($('signin-password').value);
      $('signin-password').value = '';
      $('signin-show').checked = false;
      $('signin-password').type = 'password';
    } catch (error) {
      console.warn('Sign-in failed', error);
      showSignInError(signInMessage(error));
    } finally {
      button.disabled = false;
      button.textContent = 'Sign in';
    }
  }

  function onSignOut() {
    const unsent = cloudSync.unsent();
    let message = 'Your list stays on this phone.';
    if (syncInfo.linked) {
      message = unsent
        ? 'Some changes have not been sent yet. If you sign out now, they will be lost. Connect to the internet first to keep them.'
        : 'The shared list will be removed from this phone. It stays saved online and returns when you sign in again.';
    }
    confirmBox({ title: 'Sign out?', message, okLabel: 'Sign out', danger: unsent > 0 }, () => {
      cloudSync.signOut().catch((error) => console.warn('Sign-out problem', error));
    });
  }

  async function copyUserId() {
    try {
      await navigator.clipboard.writeText($('sync-uid').textContent);
      toast('User ID copied');
    } catch (_) {
      window.prompt('Copy your user ID:', $('sync-uid').textContent);
    }
  }

  function startSync() {
    if (!window.SHOP_SYNC || !window.createShopSync) return;
    cloudSync = window.createShopSync(window.SHOP_SYNC, {
      records: sharedRecords,
      clean: cleanRecord,
      apply: applyRecords,
      confirmed: () => syncInfo.confirmed,
      persist,
      refresh: render,
      ready: pruneHistory,
      status: renderSyncStatus,
      isEnabled: () => syncInfo.enabled,
      setEnabled: () => {
        if (syncInfo.enabled) return;
        syncInfo.enabled = true;
        persist();
      },
      isLinked: () => syncInfo.linked,
      hasOwnList,
      askMerge,
      link: linkPhone,
      unlink: unlinkPhone
    });

    $('signin-form').addEventListener('submit', onSignIn);
    $('signin-user').value = window.SHOP_SYNC.familyEmail;
    $('signin-show').addEventListener('change', (e) => { $('signin-password').type = e.target.checked ? 'text' : 'password'; });
    $('signout-btn').addEventListener('click', onSignOut);
    $('retry-btn').addEventListener('click', () => cloudSync.retry());
    $('copy-uid-btn').addEventListener('click', copyUserId);
    document.querySelectorAll('#merge-dialog [data-choice]').forEach((button) => {
      button.addEventListener('click', () => $('merge-dialog').close(button.dataset.choice));
    });
    cloudSync.start();
  }

  /* ───────────────────────── Page ───────────────────────── */

  function applyTheme() {
    const { theme } = state.settings;
    if (theme === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
    const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]').content = background;
  }

  function render() {
    const { name } = state.settings;
    $('greeting').textContent = name ? `Namaste, ${name} 🙏` : 'Namaste 🙏';
    $('page-title').textContent = PAGE_TITLES[ui.tab];
    $('share-btn').hidden = ui.tab !== 'list';

    const waiting = state.items.filter((i) => !i.done).length;
    $('tab-badge').hidden = !waiting;
    $('tab-badge').textContent = waiting > 99 ? '99+' : String(waiting);

    if (ui.tab === 'list') renderList();
    else if (ui.tab === 'add') renderBrowse();
    else if (ui.tab === 'history') renderHistory();
    else renderSettings();
  }

  function showTab() {
    const wanted = location.hash.slice(1);
    ui.tab = Object.prototype.hasOwnProperty.call(PAGE_TITLES, wanted) ? wanted : 'list';
    document.querySelectorAll('.view').forEach((view) => { view.hidden = view.id !== `view-${ui.tab}`; });
    document.querySelectorAll('.tabbar a').forEach((link) => {
      if (link.dataset.tab === ui.tab) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    hideSuggestions();
    render();
    window.scrollTo(0, 0);
  }

  function updateSetting(key, value) {
    state.settings[key] = value;
    save();
    if (key === 'theme') applyTheme();
    render();
  }

  function start() {
    $('add-form').addEventListener('submit', (event) => {
      event.preventDefault();
      const value = $('add-input').value.trim();
      if (value) submitText(value);
      else $('add-input').focus();
    });
    $('add-input').addEventListener('input', showSuggestions);
    $('add-input').addEventListener('focus', showSuggestions);
    $('add-input').addEventListener('blur', hideSuggestions);
    $('add-input').addEventListener('keydown', onAddKeys);

    $('search-input').addEventListener('input', (event) => {
      ui.search = event.target.value;
      renderBrowse();
    });
    $('share-btn').addEventListener('click', shareList);

    $('item-form').addEventListener('submit', saveItem);
    $('item-delete').addEventListener('click', () => {
      $('item-dialog').close();
      removeItem(editingId);
    });
    $('qty-minus').addEventListener('click', () => stepQty(-1));
    $('qty-plus').addEventListener('click', () => stepQty(1));
    $('finish-form').addEventListener('submit', finishShopping);

    $('add-store-btn').addEventListener('click', () => openStore(null));
    $('store-form').addEventListener('submit', saveStore);
    $('store-delete').addEventListener('click', deleteStore);

    $('set-name').addEventListener('input', (e) => updateSetting('name', e.target.value.slice(0, 30)));
    $('set-budget').addEventListener('change', (e) => updateSetting('budget', number(e.target.value, 1, 1000000, null)));
    $('set-currency').addEventListener('change', (e) => updateSetting('currency', e.target.value));
    $('set-theme').addEventListener('change', (e) => updateSetting('theme', e.target.value));
    $('set-nepali').addEventListener('change', (e) => updateSetting('nepali', e.target.checked));
    $('backup-btn').addEventListener('click', saveBackup);
    $('restore-input').addEventListener('change', restoreBackup);
    $('reset-btn').addEventListener('click', eraseAll);
    $('set-history').addEventListener('change', changeHistoryLimit);

    document.querySelectorAll('dialog').forEach((dialog) => {
      dialog.addEventListener('click', (event) => {
        // A tap on the dark area, or on a close button, closes the sheet.
        if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
      });
    });

    window.addEventListener('hashchange', showTab);
    // Keeps two open tabs from overwriting each other.
    window.addEventListener('storage', (event) => {
      if (event.key !== STORAGE_KEY) return;
      ({ state, syncInfo } = loadSaved());
      if (cloudSync) {
        cloudSync.detach();
        cloudSync.push(); // does nothing unless this tab is connected
      }
      applyTheme();
      render();
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

    applyTheme();
    showTab();
    startSync();
    // A shared list is tidied only after the latest settings arrive from the server.
    if (!syncInfo.enabled) pruneHistory();

    // Asks the browser not to clear the saved list when storage runs low.
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch((error) => console.warn('Offline mode is not available', error));
    }
  }

  start();
})();
