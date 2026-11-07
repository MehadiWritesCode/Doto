# Settings

The page at `/settings`.

**File:** `app/(dashboard)/settings/page.tsx`

## What is on it

One card: **Push Notifications**, with a switch.

| State | Text under the title |
| --- | --- |
| Checking | "Checking status..." |
| Browser cannot do push | "Not supported in this browser" (the switch is hidden and the card is disabled) |
| Working | "Updating..." |
| On | "Enabled — you'll get task reminders" |
| Off | "Get reminders for due tasks" |

After you toggle it, a toast tells you the result, for example "Notifications turned on! You'll get task reminders." or "Couldn't enable notifications."

See [push-notifications.md](./push-notifications.md) for how it works.

## Notes

- The theme is changed with the toggle in the sidebar or header, not here. See [theme.md](./theme.md).
- There are no profile, data export or other settings yet.
