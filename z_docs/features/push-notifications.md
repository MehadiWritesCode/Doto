# Push Notifications

Doto sends Web Push notifications to your browser or installed app, even when the app is closed.

**Files**

- `app/(dashboard)/settings/page.tsx` — the on/off switch
- `lib/hooks/usePushNotification.ts` — permission, subscribe, unsubscribe
- `app/sw.ts` — shows the notification and handles clicks
- Table: `push_subscriptions`
- Sender side: [edge-functions.md](./edge-functions.md)

## Turning it on

1. Open **Settings** and tap the Push Notifications switch.
2. The browser asks for permission.
3. The app registers the service worker (if needed), subscribes with the **VAPID public key**, and saves the subscription (`endpoint`, `p256dh`, `auth`) to `push_subscriptions` for the signed-in user. The row is upserted by `endpoint`, so the same device is not saved twice.

Turning it off unsubscribes the browser and deletes that row.

## `usePushNotification()`

Returns `permission` (including `"unsupported"`), `subscribed`, `initializing`, `loading`, `error`, `subscribe`, `unsubscribe`.

- It remembers the last known state in `localStorage` (key `doto-push-subscribed`) so the switch shows at once, then checks the real state in the background.
- It re-checks when the tab becomes visible again (for example after you change the permission in browser settings).
- A request counter drops stale results so a slow check cannot flip the switch back after you toggled it.
- If the service worker is not active within 8 seconds, it fails with a clear message instead of waiting forever.
- It fails early with "VAPID public key is not configured." if `NEXT_PUBLIC_VAPID_PUBLIC_KEY` is missing.

## In the service worker

`app/sw.ts` adds two listeners on top of Serwist:

- **`push`** — reads the JSON `{ title, body, url, icon }` (or plain text) and shows a notification. Icon and badge default to `/icons/icon-192x192.png`.
- **`notificationclick`** — closes the notification, then focuses an open Doto window and navigates it to the `url` (default `/tasks`), or opens a new window.

## What gets sent

| Message | Title | From |
| --- | --- | --- |
| Reminder | "⏰ Reminder" — `Don't forget: "<task title>"` | `send-reminders` |
| Daily digest | "Good morning! ☀️" — how many tasks are due today | `daily-digest` |

## Notes

- The service worker is only built for production. Test push with `npm run build` and `npm start`. See [pwa.md](./pwa.md).
- Expired subscriptions (HTTP 404 or 410 from the push service) are deleted by the Edge Functions.
