# Tasks

The main screen of the app, at `/tasks`.

**Files**

- `app/(dashboard)/tasks/page.tsx` — renders `TaskList`
- `components/tasks/TaskList.tsx` — header, filters, view switch, selection, drag and drop
- `components/tasks/TaskItem.tsx` — one task card
- `components/tasks/SortableTaskItem.tsx` — drag handle or checkbox around a task card
- `components/tasks/TaskForm.tsx` — the "New Task" form
- `lib/hooks/useTasks.ts` — all data work
- `lib/types/task.ts` — types

## Fields

| Field | Notes |
| --- | --- |
| Title | Required |
| Description | Optional |
| Due date | Optional, date and time |
| Priority | Low, Medium (default) or High |
| Repeat | Off, or Daily / Weekly / Monthly (saved only, see below) |
| Tags | Comma separated, for example `work, personal` |
| Reminders | See [reminders.md](./reminders.md) |
| Subtasks | Added from AI suggestions in the form, or inside the card later |

## Task list

- Header shows **Tasks** and "N remaining" (all tasks that are not completed).
- **Filter tabs:** All, Active, Completed.
- **View switch:** List or Calendar (see [calendar-view.md](./calendar-view.md)).
- **Add Task** button opens the form (a bottom sheet on mobile, a modal on desktop).
- Empty states: "No tasks here. Add one to get started!" or "No completed tasks yet."
- While loading, three skeleton cards are shown.
- Errors from Supabase appear in a red box above the list.

Tasks are loaded with their subtasks and tags in one query, ordered by `position` (lowest first), then newest first.

## Task card

- Round button to mark complete or incomplete. Completing sets `completed_at`; un-completing clears it.
- Title (struck through when done), a priority badge, the description (two lines max).
- Due date as `MMM d, h:mm a`. It turns red when the task is not done and the due time has passed.
- Tag chips.
- Arrow button to expand the subtasks.
- Trash button deletes the task at once. There is no confirmation and no undo.

## Subtasks

Expand a card with the arrow. You can:

- Tap a subtask to toggle it done or not done.
- Type in "Add subtask..." and press Enter to add one.

Subtasks cannot be deleted from the UI.

## Drag and drop

Each card has a grip handle. Drag it to change the order. The drag starts only after the pointer moves 8 px, so a normal tap does not start a drag. The new order is saved by writing the list index into `position` for every task (the UI updates first). If saving fails, the list reloads.

When a filter is active (Active or Completed), only the visible tasks are reordered. They are then saved first, followed by the other tasks.

## Selection and bulk actions

The checklist button in the header turns on selection mode. The drag handles become checkboxes. When at least one task is selected, a bar appears with:

- **Complete** — marks the selected tasks done.
- **Delete** — asks for confirmation ("Delete N task(s)? This can't be undone."), then deletes them.

**Cancel** leaves selection mode.

## Add Task form

Opens from **Add Task**. Fields in order: Title, Description, Due date, Reminders, Priority and Repeat, Tags, and **Suggest subtasks with AI**.

- Typing a date in the title fills the due date. See [natural-dates.md](./natural-dates.md).
- The page behind the form does not scroll while the form is open.
- On submit the app:
  1. Creates the task (the title is saved without the detected date words).
  2. Finds or creates each tag by name for the user and links it through `task_tags`.
  3. Adds the AI subtasks you kept selected (see [ai-task-breakdown.md](./ai-task-breakdown.md)).
  4. Saves the reminders.
- The due date is stored in UTC (converted from your local time).

## Repeat

The Repeat switch saves `is_recurring` and `recurrence` on the task. **Nothing creates the next copy of a repeating task yet.** See [limits-and-notes.md](../guides/limits-and-notes.md).

## Realtime

`useTasks` subscribes to changes on `tasks` and `subtasks`. Any change from another tab, another device, the AI assistant or an Edge Function reloads the list.

## Hook functions

`useTasks()` returns: `tasks`, `loading`, `error`, `fetchTasks`, `addTask`, `updateTask`, `toggleComplete`, `deleteTask`, `addSubtask`, `toggleSubtask`, `deleteSubtask`, `reorderTasks`, `bulkComplete`, `bulkDelete`, `softDeleteTask`, `addReminders`.

Not used by any screen yet: `deleteSubtask` and `softDeleteTask` (delete after a delay, with a cancel function for undo).
