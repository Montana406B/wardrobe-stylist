# Wardrobe Stylist

An installable, offline wardrobe app for iPhone and desktop. The app uses plain HTML, CSS and JavaScript. It has no build step, package installations, server-side storage, accounts or API keys.

## Run on your computer

With Node.js 18 or later installed, run this from the project folder:

```sh
node serve.mjs
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000) in a regular browser window. Use the same URL each time. Localhost supports service workers; opening the HTML file directly does not.

## Publish on GitHub Pages

1. Create a **public** GitHub repository, for example `wardrobe-stylist`. Public repositories support GitHub Pages on GitHub Free.
2. Put the **contents** of this folder at the repository root on `main`, including the hidden `.nojekyll` file. Keep personal photos and backup files out of the repository. If uploading through the website omits hidden files, use **Add file → Create new file** to add `.nojekyll` at the root.
3. In the repository, open **Settings → Pages**. Choose **Deploy from a branch**, select **main** and **/ (root)**, then save.
4. When Pages reports that the site is live, use the HTTPS link in **Settings → Pages**. It will look like `https://YOUR-USERNAME.github.io/wardrobe-stylist/`.

[GitHub Pages publishing instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Install on iPhone

Open the deployed HTTPS link in Safari. Use **Share → Add to Home Screen**, enable **Open as Web App** if offered, then tap **Add**. Open the Home Screen app while online and wait for **Ready for offline use**. To verify, enable Airplane Mode, close and reopen the app, and generate an outfit. Add your permanent wardrobe from the Home Screen app so you use the same storage context each time.

[Apple's iPhone web app instructions](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/27/ios/27)

## Use and back up your wardrobe

- Add clean tops, bottoms and shoes, or a one-piece and shoes, to make your first outfit. Photos are resized and saved with the items in IndexedDB. **Backup → Load sample items** provides a labeled demo.
- In **Stylist**, enter the weather manually, choose an occasion, and optionally lock one clean piece. The engine scores season and formality, favors fewer competing accent colors, and prefers layering in cooler weather. It can suggest the closest available match when some tags differ. Laundry pieces are always excluded from suggestions. Existing favorites identify pieces in laundry.
- **Backup → Export backup** saves a JSON file with photos, tags, laundry, and favorites. **Import backup** validates the file before offering to replace your current wardrobe. Use export/import to move between URLs, devices, or browser storage contexts. Clearing site data or removal by the browser can erase the local wardrobe.
- The ChatGPT companion prepares a text prompt for you to review, copy and paste. It includes wardrobe descriptions, your selected occasion and weather, and any typed preferences. It leaves photos on the device.

## Check and update

Run `node --test checks.test.mjs` with Node.js 18 or later. For a browser smoke test, load samples, generate an outfit with a locked piece, save a favorite, move an item to laundry, then export and reimport a backup. For each app release, increment the cache version in `sw.js`. Close all open app tabs or windows to let the waiting offline update activate, then reopen.
