# Database

Doto uses Supabase (PostgreSQL). The tables below come from `types/database.types.ts` and from how the code uses them.

> The SQL for these tables, their Row Level Security policies, the Realtime settings and any cron schedules is **not in this repo**. Only `supabase/config.toml` and the Edge Functions are. Keep your own SQL migration next to them so a new setup is easy.

All tables are in the `public` schema. Every table except `task_tags` has a `user_id`. The app does not add `user_id` filters to most reads. It relies on **Row Level Security** so each user only gets their own rows, so RLS must be on for every table.

## Tables

### `tasks`

| Column | Meaning |
| --- | --- |
| `id` | Task id |
| `user_id` | Owner |
| `title` | Title |
| `description` | Optional details |
| `due_date` | Due time (timestamp), or empty |
| `priority` | `low`, `medium` or `high` (text) |
| `completed` | Done or not |
| `completed_at` | Set when completed, cleared when un-completed |
| `position` | Order in the list (lower first) |
| `is_recurring` | Repeat switch from the form |
| `recurrence` | `daily`, `weekly` or `monthly` (text) |
| `created_at`, `updated_at` | Times |

### `subtasks`

| Column | Meaning |
| --- | --- |
| `id`, `user_id` | Id and owner |
| `task_id` | Parent task (foreign key to `tasks`) |
| `title` | Title |
| `completed` | Done or not |
| `position` | Order |
| `created_at` | Time |

### `tags` and `task_tags`

`tags`: `id`, `user_id`, `name`, `color`, `created_at`. A tag is found by name for the user, or created if missing.

`task_tags` is the join table: `task_id` and `tag_id` (both foreign keys). It has no `user_id`.

### `task_reminders`

| Column | Meaning |
| --- | --- |
| `id`, `user_id` | Id and owner |
| `task_id` | Task (foreign key to `tasks`) |
| `remind_at` | When to notify |
| `sent` | `true` after the Edge Function handled it |
| `created_at` | Time |

### `push_subscriptions`

One row per browser/device: `id`, `user_id`, `endpoint`, `p256dh`, `auth`, `created_at`. The app saves with `upsert` using `endpoint` as the conflict key, so `endpoint` needs a unique constraint.

### `class_routine`

One row per class **per day**.

| Column | Meaning |
| --- | --- |
| `id`, `user_id` | Id and owner |
| `day_of_week` | `0` = Sunday ... `6` = Saturday |
| `start_time`, `end_time` | Time as `HH:MM` |
| `subject` | Subject name |
| `teacher`, `room` | Optional |
| `color` | Hex color for the dot in the routine table |
| `created_at` | Time |

## Realtime

The app listens to changes on `tasks`, `subtasks` and `class_routine`. Realtime must be enabled for these three tables. `tags`, `task_tags` and `task_reminders` are not listened to.

## Who uses what

| Table | Used by |
| --- | --- |
| `tasks` | `useTasks`, `useAnalytics`, AI chat, `daily-digest`, `auto-prioritize` |
| `subtasks` | `useTasks` |
| `tags`, `task_tags` | `useTasks` (when adding a task) |
| `task_reminders` | `useTasks.addReminders`, `send-reminders` |
| `push_subscriptions` | `usePushNotification`, `send-reminders`, `daily-digest` |
| `class_routine` | `useRoutine`, AI chat |

The browser uses the user's session. The Edge Functions use the **service role key**, so they bypass RLS and work across all users.
