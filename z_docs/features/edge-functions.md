# Edge Functions

Three Supabase Edge Functions (Deno) in `supabase/functions/`. They run with the **service role key**, so they work across all users and bypass Row Level Security. All three are enabled in `supabase/config.toml` with `verify_jwt = false`.

> **The schedule is not in this repo.** Nothing here calls the functions automatically. Set up a schedule in your Supabase project (for example Supabase Cron / `pg_cron`) that calls each function. As a guide: `send-reminders` should run often (every minute or every few minutes), `daily-digest` once each morning, and `auto-prioritize` once or a few times a day.

## Secrets

| Name | Used by | Notes |
| --- | --- | --- |
| `SUPABASE_URL` | all | Provided by Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | all | Provided by Supabase |
| `VAPID_PUBLIC_KEY` | `send-reminders`, `daily-digest` | You set it |
| `VAPID_PRIVATE_KEY` | `send-reminders`, `daily-digest` | You set it |
| `VAPID_SUBJECT` | `send-reminders`, `daily-digest` | You set it, for example `mailto:you@example.com` |

Deploy:

```bash
supabase functions deploy send-reminders
supabase functions deploy daily-digest
supabase functions deploy auto-prioritize
```

## `send-reminders`

1. Finds rows in `task_reminders` where `sent = false` and `remind_at` is now or earlier, with the task title.
2. For each reminder, loads the user's `push_subscriptions` and sends: **"⏰ Reminder"** — `Don't forget: "<title>"` (opens `/tasks`).
3. Marks a reminder `sent = true` if at least one push worked, **or if the user has no subscriptions**.
4. Deletes subscriptions that return 404 or 410.

Returns `{ sent, failed }`, or `{ message: "No reminders due" }`.

## `daily-digest`

1. Finds all tasks with `completed = false` and `due_date` between the start and end of **today**.
2. Groups them by user and sends one push per device: title **"Good morning! ☀️"**, body "You have 1 task due today: "..."" or "You have N tasks due today (M high priority)."
3. Deletes subscriptions that return 404 or 410.

Returns `{ sent, failed, usersNotified }`, or `{ message: "No due tasks today" }`.

"Today" is calculated in the function's own timezone (normally UTC), not in each user's timezone.

## `auto-prioritize`

Raises priority for tasks that are not completed:

| Due in | Change |
| --- | --- |
| Next 24 hours | any priority other than high becomes **high** |
| 24 to 72 hours | **low** becomes **medium** |

It never lowers a priority. Tasks that are already overdue (due time in the past) are not changed. Returns `{ escalatedToHigh, escalatedToMedium }`.

## Notes

- `supabase/functions/*/deno.json` and `.npmrc` are the standard config files of each function (import map and private registry settings).
- `.vscode/settings.json` enables the Deno extension only for `supabase/functions`, so the rest of the project stays normal TypeScript.
