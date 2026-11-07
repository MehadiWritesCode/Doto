# PWA

Doto can be installed as an app and has an offline fallback page.

**Files**

- `next.config.ts` — Serwist setup
- `app/sw.ts` — service worker source
- `public/sw.js` — the built service worker (generated, git-ignored)
- `public/manifest.json` — app manifest
- `app/offline/page.tsx` — offline page

## Service worker

`@serwist/next` registers the service worker automatically and builds `app/sw.ts` into `public/sw.js`.

- **Disabled outside production** (`disable: process.env.NODE_ENV !== "production"`). Use `npm run build` and `npm start` to test.
- Precaches the build files, uses Serwist's default runtime caching, `skipWaiting` and `clientsClaim` are on, navigation preload is on.
- **Offline fallback:** when a page (document) request fails, `/offline` is shown.
- Also handles push events. See [push-notifications.md](./push-notifications.md).

## Offline page

Shows a Wi-Fi-off icon, "You're offline", the text "Doto needs an internet connection to sync your tasks. Check your connection and try again.", and a **Try again** button that reloads the page.

Doto does not keep task data offline. Tasks need the network.

## Manifest

`public/manifest.json`: name "Doto — Smart Todo", short name "Doto", `start_url` `/`, `display: standalone`, portrait, background `#ffffff`, theme `#000000`. Icons: 192 and 512 (`any`), and maskable 192 and 512, all in `public/icons/`.

The root layout links the manifest, sets Apple web app options (`capable`, title "Doto"), the favicons (`favicon.ico`, 16, 32 and 192 px) and `apple-touch-icon.png`. The viewport is locked to scale 1 (no pinch zoom) and `interactiveWidget` is `resizes-content`.
