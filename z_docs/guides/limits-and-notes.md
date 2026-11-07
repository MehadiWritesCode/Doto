# Known Limits, Unused Code and Bugs

## Limits

- **Google only.** No email and password sign-in.
- **No offline data.** The service worker shows an offline page. Tasks and routine need the network.
- **Repeat does not repeat.** The Repeat setting (`is_recurring`, `recurrence`) is saved on the task, but no code creates the next task when you complete one.
- **No task editing.** A task cannot be edited after it is created (title, date, priority, tags). Only done / not done, order and subtasks change.
- **Subtasks cannot be deleted** from the UI (`deleteSubtask` exists in `useTasks` but no screen calls it).
- **Tags are add-only.** They are created from the form and shown on cards. There is no tag filter, no tag editing, and no search.
- **Reminders can only be added when creating a task.** There is no screen to see, edit or delete them. A reminder for a user with no push subscription is marked as sent and lost.
- **Delete is immediate.** The trash button on a task has no confirmation and no undo. (`softDeleteTask` in `useTasks` is built for undo but is not used.)
- **Routine slots cannot be edited,** and the form does not check that the end time is after the start time.
- **Natural dates are English only** in the task title.
- **Calendar view ignores the filter tabs,** and has no drag and drop or bulk select.
- **Reordering with a filter** saves the visible tasks first and the rest after them.
- **Daily digest "today"** uses the Edge Function's timezone (normally UTC), not the user's.
- **Edge Function schedules are not in the repo.** You must create them in Supabase.
- **Database SQL, RLS policies and Realtime settings are not in the repo.** See [database.md](../architecture/database.md).
- **Analytics** are calculated in the browser from all tasks and do not update live.

## Unused code

| Item | Note |
| --- | --- |
| `softDeleteTask` in `lib/hooks/useTasks.ts` | Delayed delete with a cancel function. No screen uses it. |
| `deleteSubtask` in `lib/hooks/useTasks.ts` | No screen uses it. |
| `TaskFilters` type in `lib/types/task.ts` | No `TaskFilters` component exists. The filter state in `TaskList` is its own. |
| `/register` in `lib/supabase/middleware.ts` | The path is allowed for signed-out users, but there is no register page. |

All files in `app/`, `components/` and `lib/` are imported somewhere. There are no unused files.

## Bugs and rough edges

1. **Chat history key:** `ChatAssistant` accepts a `userId` prop to keep a separate history per account, but `app/(dashboard)/layout.tsx` renders `<ChatAssistant />` without it. Every account on the same browser uses `doto-chat-guest`.
2. **Manifest and service worker for signed-out visitors:** the `proxy.ts` matcher excludes images but not `/manifest.json` or `/sw.js`. For a signed-out visitor these requests are redirected to `/login`. Add them (and `/offline` if you want it open when signed out) to the matcher exclusions.
3. **Signed-in users can open `/login`.** The proxy and the login page do not send them to `/tasks`.
4. **Lint script:** `package.json` has `"lint": "next lint"`. Next.js 16 removed the `next lint` command, so this script may fail. Use `"lint": "eslint"`.
5. **Bangla comments:** `components/layout/BottomNav.tsx` has two comments in Bangla, but the project rule is English-only comments (see [project-structure.md](../architecture/project-structure.md)).
6. **Package name:** `package.json` name is `smartodo`, while the app is called Doto.
7. **Auto-prioritize ignores overdue tasks.** Only tasks due in the next 72 hours are changed.
