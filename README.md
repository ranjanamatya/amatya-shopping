# 🛍️ Amatya Shopping

A simple shopping list, organised by shop: Woolworths, the Nepali store, Coles, the chemist, or any shop you add.

## What it does

- **One list for each shop.** Milk goes to Woolworths and gundruk goes to the Nepali Store automatically.
- **Fast adding.** Type `milk`, `2kg aalu`, `eggs x2`, or several at once: `milk, bread, besar`.
- **Understands Nepali words** typed in English letters, such as `aalu`, `besar`, `dudh` and `chamal`.
- **Quick Add.** Tap pictures of common items instead of typing.
- **Shopping mode.** Tick items as they go in the trolley, then tap **Finish shopping here**.
- **History and budget.** See past trips, this month's spending, and buy the same things again.
- **It learns.** It remembers the shop, unit and price you used last time.
- **Share.** Send the list by Messenger, WhatsApp or SMS.
- **Same list on several phones** (optional): sign in with the family password and see each other's changes.
- **Works without internet** once it has been opened online. Light and dark colours.

## Where is the list saved?

**Without signing in:** only inside the browser on that phone. Nothing is uploaded.

- Clearing browser data deletes the list. Use **Settings → Save backup** now and then.

**After signing in:** on the phone **and** in your Firebase database, so phones with the family password see the same list.

- It still works without internet. Changes are sent when the phone is back online and the app is open.
- If two people change the **same item** while one is offline, the change that is sent last wins.
- Deleting in the app also deletes the record in Firebase. This affects everyone sharing the list.
- History older than 12 months is deleted when someone opens the app. Change this in **Settings → Keep shopping history for**.
- Names and prices of items you have used are remembered for suggestions until **Erase everything**.
- The owner of the Firebase project can see the shared lists in the Firebase console.

## Share between phones (Firebase setup)

Do this once, at [console.firebase.google.com](https://console.firebase.google.com).

1. Create a project and add a **Web app**. Its settings go in `js/firebase-config.js` (already filled in for this app).
2. **Authentication → Get started → Sign-in method → Email/Password**: turn on the first switch and save.
3. **Authentication → Users → Add user**. Add **one** shared account. For the email, use `amatya.family@example.com` (it must match `familyEmail` in `js/firebase-config.js`). For the password, use at least four random words, such as words joined with `-`. This is the **family password**.
4. **Firestore → Create database**, in **Production mode**.
5. **Firestore → Rules**: replace everything with the text in `firestore.rules`, then replace `PASTE_AMATYA_SHOPPING_USER_UID` with that account's **User UID** from the Users page. Click **Publish**.

Then, on each phone, open the app, go to **Settings → Share between phones**, type the family password and tap **Sign in**.
**Sign in first on the phone whose list you want to keep.** The first sign-in uploads that phone's list. Later phones can add their own items to it.

If the app says an account is not allowed, add the user ID it shows to the rules, publish, and tap **Try again**.

Safety notes:

- The settings in `js/firebase-config.js`, including the family email, are public. The family password and the rules protect the list, so keep the password long and private. Anyone who has it can see, change and delete the list.
- **Forgot or need to change the password?** On each phone that still works, save a backup first. In Firebase, delete the family user and add it again with the same email and a new password. Put the new **User UID** in the rules and publish. On each phone, sign out and sign in again. The online list is kept.
- Never add passwords, "service account" files or private keys to this project.
- Because the web key is public, do not turn on Gemini (Generative Language API) or other paid Google APIs in this project.
- Optional: if you see **Authentication → Settings → User actions → Enable create (sign-up)**, you can turn it off. Accounts not listed in the rules cannot open the list either way.

## Try it on your computer

Double-click `index.html`. Offline mode and "install" only work after the app is online.

## Put it online with GitHub Pages (free)

1. Sign in at [github.com](https://github.com) and create a **new repository**, for example `amatya-shopping`. Choose **Public** (free GitHub accounts need this for Pages).
2. On the repository page choose **uploading an existing file**. Drag in **everything inside this folder**, including the `css`, `js` and `icons` folders. `index.html` must be at the top level. Click **Commit changes**.
3. Open **Settings → Pages**. Under *Build and deployment* choose **Deploy from a branch**, then branch `main` and folder `/ (root)`. Click **Save**.
4. After a minute or two, your app is at `https://YOUR-USERNAME.github.io/amatya-shopping/`

A public repository means anyone can see the **app's code**. Your shopping list is not stored in GitHub.

Any other static web host (such as Netlify or Cloudflare Pages) also works: upload this folder. No build step is needed.

## Install it on her phone

Open the web address, then:

- **iPhone (Safari):** Share button → **Add to Home Screen**
- **Android (Chrome):** ⋮ menu → **Add to Home screen** or **Install app**

**Add it to the home screen first, then start using it from that icon.** On iPhone, the home screen app keeps its own saved list, separate from Safari.

## Changing things

| What you want to change | File |
|---|---|
| Add or edit common items and Nepali words | `js/catalog.js` |
| Firebase project settings | `js/firebase-config.js` |
| Who may open the shared list | `firestore.rules` (then paste into Firebase) |
| How syncing works | `js/sync.js` |
| Colours (see `--primary` at the top) | `css/styles.css` |
| How the app works | `js/app.js` |
| Screen layout and text | `index.html` |

Please ask her to check the Nepali names, and fix any that she says differently.

**After you upload a change:** open the app, close it, and open it again to see the new version. If you add a new file, add it to the list in `sw.js` too.
