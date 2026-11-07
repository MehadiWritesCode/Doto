# Task Reminders

A task can have any number of reminders. Each one is a time when you get a push notification.

**Files**

- `components/tasks/TaskForm.tsx` — Reminders section
- `lib/hooks/useTasks.ts` — `addReminders`
- `supabase/functions/send-reminders/index.ts` — sends them
- Table: `task_reminders`

## Adding reminders

In the **New Task** form, under Due date:

- **Add** adds an empty reminder row. Pick a date and time with the date-time picker. The trash icon removes the row.
- When a due date is set, quick buttons appear: **1 hr before**, **1 day before**, **2 days before**. Each adds a reminder at that offset from the due date.
- With no reminders: "No reminders set. Tap "Add" for a custom time, or use a preset above."

Empty rows are ignored on submit. The reminders are saved after the task is created, as one row each in `task_reminders` (`remind_at` stored in UTC, `sent = false`).

## Sending

The `send-reminders` Edge Function looks for rows with `sent = false` and `remind_at` in the past, and sends a push to every saved device of that user. See [edge-functions.md](./edge-functions.md).

## Notes

- Reminders can only be added when creating a task. There is no screen to see, edit or delete them later.
- Reminders only reach you if push notifications are turned on in Settings. See [push-notifications.md](./push-notifications.md).
