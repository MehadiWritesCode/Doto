# Layout and Shared UI

## Dashboard shell

**File:** `app/(dashboard)/layout.tsx`

Wraps `/tasks`, `/routine`, `/analytics` and `/settings`. It checks that a user is signed in (redirects to `/login` if not) and renders:

```
+----------+--------------------------------------+
| Sidebar  | Header                               |
| (md and  +--------------------------------------+
|  up)     | main (scrolls)                       |
|          |                                      |
+----------+--------------------------------------+
| BottomNav (below md)        [AI chat button]    |
+-------------------------------------------------+
```

The page height is the full screen and only `main` scrolls. On mobile `main` has extra bottom padding so content is not hidden by the bottom navigation.

## Navigation

Both navigation bars have the same four links:

| Link | Route |
| --- | --- |
| Tasks | `/tasks` |
| Analytics | `/analytics` |
| Routine | `/routine` |
| Settings | `/settings` |

- **Sidebar** (`components/layout/Sidebar.tsx`): shown from the `md` breakpoint up, 16 rem wide. Brand "Doto" with an icon at the top, links in the middle, the theme toggle at the bottom. The active link is filled with the primary color.
- **BottomNav** (`components/layout/BottomNav.tsx`): fixed to the bottom, shown below `md`. The active tab gets a small bar on top, a bigger icon and the primary color. A tab is active for its exact route or any nested route.

## Header

**File:** `components/layout/Header.tsx`

- Mobile: "Doto" brand on the left and the theme toggle.
- Right side: avatar button with the user menu (email and **Log out**). Click outside to close. See [auth.md](../features/auth.md).

## AI chat button

`components/chat/ChatAssistant.tsx` is a floating button (bottom right, above the bottom navigation on mobile) that opens the chat panel. See [ai-assistant.md](../features/ai-assistant.md).

## Toasts

**Files:** `components/notifications/Toast.tsx`, `lib/hooks/useToast.tsx`

`useToast()` gives `toasts`, `showToast(type, message)` (`"success"` or `"error"`) and `dismissToast(id)`. `ToastContainer` shows them at the bottom center, each with an icon and a close button, and removes each one after 4 seconds. Today only the Settings page uses toasts.

## Shared UI

| Component | File | What it is |
| --- | --- | --- |
| `CustomSelect` | `components/ui/CustomSelect.tsx` | Styled dropdown (value, onChange, options, optional `fullWidth`). Closes when you click or tap outside. The chosen option has a check mark. Used for priority and repeat. |
| `DateTimePicker` | `components/ui/DateTimePicker.tsx` | Button that opens a popover with a calendar (`react-day-picker`) and a time input. Shows the value as `MMM d, h:mm a`, has a clear (X) button, closes on outside click or tap. Value format is `yyyy-MM-dd'T'HH:mm`. Used for due date and reminders. A time change only applies after a day is picked. |

## Styling

- Tailwind CSS 4 with color variables in `app/globals.css`. See [theme.md](../features/theme.md).
- Font: Inter (`next/font/google`), exposed as `--font-inter`.
- Forms open as a bottom sheet on mobile and a centered modal from `md` up (`TaskForm`, `RoutineForm`).
- Buttons, links and switches turn off the mobile tap highlight and use `touch-action: manipulation`.
