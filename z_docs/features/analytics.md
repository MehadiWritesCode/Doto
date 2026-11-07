# Analytics

Stats about your tasks at `/analytics`.

**Files**

- `app/(dashboard)/analytics/page.tsx`
- `lib/hooks/useAnalytics.ts`

## What it shows

**Four cards**

| Card | Meaning |
| --- | --- |
| Total Tasks | All tasks |
| Completed | Tasks with `completed = true` |
| Completion Rate | Completed / total, rounded percent |
| Current Streak | Days in a row with at least one completed task (see below) |

**Tasks completed — last 7 days:** a bar chart (`recharts`), one bar per day, counted from `completed_at`.

**Priority breakdown:** High, Medium and Low bars with counts. The bars show each priority as a share of **all** tasks (done and not done).

If there are no tasks, the cards show zeros and a message says "No tasks yet — add some tasks to see your analytics here." While loading, grey skeleton blocks are shown.

## Streak

The streak counts back from today. Each day that has at least one task completed adds 1. If today has no completed task yet, the streak is **not** broken: it starts counting from yesterday. The first earlier day without a completion ends the streak. It looks back at most 365 days.

## How data is loaded

`useAnalytics()` runs one query on `tasks` (`id, completed, completed_at, priority, created_at` for the signed-in user) when the page opens and calculates everything in the browser. It does not update live. Reopen the page to refresh.
