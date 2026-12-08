# Doto — Docs

Doto is a personal **smart todo app**. You sign in with Google, manage tasks and subtasks, plan your weekly class routine, get push reminders, and can talk to an AI assistant that adds or removes things for you.

## What you can do

- Sign in with Google
- Add tasks with priority, due date, tags, reminders and repeat setting
- Type dates in plain words ("tomorrow 5pm") and let the app fill the due date
- Break a task into subtasks with AI
- Reorder tasks by drag and drop, select many and complete or delete them
- See tasks on a calendar
- Add your weekly class routine
- Chat with an AI assistant to add, list and delete tasks and classes
- Get push notifications for reminders and a daily digest
- See analytics: completion rate, streak, last 7 days
- Switch between light, dark and system theme
- Install the app (PWA)

## Feature docs

| Feature                                                                     | File                                                      |
| --------------------------------------------------------------------------- | --------------------------------------------------------- |
| Google sign-in, sessions, route protection                                  | [auth.md](./features/auth.md)                             |
| Tasks: add, complete, delete, filter, reorder, bulk actions, subtasks, tags | [tasks.md](./features/tasks.md)                           |
| Natural-language dates                                                      | [natural-dates.md](./features/natural-dates.md)           |
| Calendar view                                                               | [calendar-view.md](./features/calendar-view.md)           |
| Task reminders                                                              | [reminders.md](./features/reminders.md)                   |
| Push notifications (settings toggle, service worker)                        | [push-notifications.md](./features/push-notifications.md) |
| Edge Functions: send reminders, daily digest, auto-prioritize               | [edge-functions.md](./features/edge-functions.md)         |
| AI subtask suggestions                                                      | [ai-task-breakdown.md](./features/ai-task-breakdown.md)   |
| AI assistant chat                                                           | [ai-assistant.md](./features/ai-assistant.md)             |
| Class routine                                                               | [routine.md](./features/routine.md)                       |
| Analytics                                                                   | [analytics.md](./features/analytics.md)                   |
| Settings page                                                               | [settings.md](./features/settings.md)                     |
| Theme (light, dark, system)                                                 | [theme.md](./features/theme.md)                           |
| PWA (install, offline page)                                                 | [pwa.md](./features/pwa.md)                               |
| Layout, navigation, toasts, shared UI                                       | [ui-layout.md](./architecture/ui-layout.md)               |

## Setup and reference

| Topic                               | File                                                        |
| ----------------------------------- | ----------------------------------------------------------- |
| Database tables                     | [database.md](./architecture/database.md)                   |
| Install, env variables, run, deploy | [setup.md](./guides/setup.md)                               |
| Folder structure                    | [project-structure.md](./architecture/project-structure.md) |
| Known limits, unused code, bugs     | [limits-and-notes.md](./guides/limits-and-notes.md)         |

## Tech stack (short)

- Next.js 16 (App Router, no `src/` folder) + TypeScript + Tailwind CSS 4
- Supabase: Auth (Google), PostgreSQL, Realtime, Edge Functions
- Groq (`openai/gpt-oss-120b`) for AI features
- Serwist (service worker) and Web Push (VAPID)
- `chrono-node`, `date-fns`, `react-day-picker`, `@dnd-kit`, `recharts`, `next-themes`, Lucide icons

## Big picture

```
Browser (Next.js pages + hooks)
   |  supabase-js (user session, Row Level Security)
   v
Supabase: tasks, subtasks, tags, task_tags, task_reminders,
          class_routine, push_subscriptions
   ^                                  ^
   | Realtime (live refresh)          | service role (Edge Functions)
   |                                  |
Browser tabs                send-reminders, daily-digest, auto-prioritize
                                      |
                                      v
                          Web Push  ->  service worker  ->  notification

Browser  ->  /api/ai/chat, /api/ai/breakdown  ->  Groq
```
