# Class Routine

A weekly class schedule at `/routine`.

**Files**

- `app/(dashboard)/routine/page.tsx` — the table
- `components/routine/RoutineForm.tsx` — "Add Class" form
- `lib/hooks/useRoutine.ts` — data
- `lib/types/routine.ts` — types and day names
- Table: `class_routine`

## The page

- Title **Class Routine**, with a subtitle such as "3 courses, 5 weekly sessions" (or "Your weekly class schedule" when empty).
- **Add Class** button.
- A table with columns **Course**, **Day**, **Room**, **Time**.
- Sessions of the same course (same subject and teacher, ignoring letter case) are grouped under one course cell with a colored dot. Courses are ordered by their first session in the week (Sunday first). Sessions inside a course are ordered by day, then time.
- Times show in 12-hour format (for example `9:00 AM – 10:00 AM`). A missing room shows a dash.
- A trash button on each session deletes that one row. There is no confirmation.
- Empty state: "No classes added yet. Tap "Add Class" to build your routine."

## Add Class form

- **Days**: pick one or more days (Sun to Sat).
- **Start** and **End** time (default 09:00 and 10:00).
- **Subject** (required), **Teacher**, **Room** (optional).
- **Color**: one of six colors.

The form needs a subject and at least one day. One row is saved **per selected day**.

## Realtime

`useRoutine` subscribes to `class_routine`, so changes made by the AI assistant or another device show up at once.

## Notes

- The form does not check that the end time is after the start time.
- Rows cannot be edited. Delete and add again.
- The AI assistant can add, list and delete routine slots too. See [ai-assistant.md](./ai-assistant.md).
