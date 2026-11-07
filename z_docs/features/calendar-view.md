# Calendar View

A month calendar of tasks, opened with the calendar icon next to the list icon on the Tasks page.

**File:** `components/tasks/CalendarView.tsx` (uses `react-day-picker`)

## What it shows

- A month calendar. Days that have at least one task with a due date get a small dot.
- Below it, the tasks due on the selected day. Today is selected at first. The heading says "Today" or the day name (for example "Monday, Nov 9") with a count.
- If no task is due that day: "No tasks due on this day."

Tasks use the normal task card, so you can complete, delete, expand and add subtasks from here.

## Notes

- Only tasks with a due date appear.
- The calendar uses **all** tasks. The All / Active / Completed tabs do not filter it, and drag and drop and bulk selection are not available in this view.
