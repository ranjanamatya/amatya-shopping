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
- **Works without internet** once it has been opened online. Light and dark colours.

## Where is the list saved?

Only **inside the browser on that phone**. There is no account and no server, and your list is not uploaded anywhere.
This also means:

- Two phones **do not sync**. Use the share button to send the list to someone else.
- Clearing browser data deletes the list. Use **Settings → Save backup** now and then.

## Try it on your computer

Double-click `index.html`. Offline mode and "install" only work after the app is online.

## Put it online with GitHub Pages (free)

1. Sign in at [github.com](https://github.com) and create a **new repository**, for example `amatya-shopping`. Choose **Public** (free GitHub accounts need this for Pages).
2. On the repository page choose **uploading an existing file**. Drag in **everything inside this folder**, including the `css`, `js` and `icons` folders. `index.html` must be at the top level. Click **Commit changes**.
3. Open **Settings → Pages**. Under *Build and deployment* choose **Deploy from a branch**, then branch `main` and folder `/ (root)`. Click **Save**.
4. After a minute or two, your app is at `https://YOUR-USERNAME.github.io/amatya-shopping/`

A public repository means anyone can see the **app's code**. Nobody can see your shopping list.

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
| Colours (see `--primary` at the top) | `css/styles.css` |
| How the app works | `js/app.js` |
| Screen layout and text | `index.html` |

Please ask her to check the Nepali names, and fix any that she says differently.

**After you upload a change:** open the app, close it, and open it again to see the new version. If you add a new file, add it to the list in `sw.js` too.
