# Doto — Smart Todo PWA

A personal smart todo app built with Next.js and Supabase. It has task management with subtasks and drag-and-drop ordering, natural-language due dates, an AI assistant that can manage your tasks and class routine from chat, push-notification reminders, and an installable PWA with light and dark themes.

## 📄 License

[![License: AGPL v3](https://img.shields.io/badge/License-AGPLv3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)

Copyright © 2026 **Md. Mehadi Hasan**.

Doto is licensed under the [GNU Affero General Public License v3.0](./LICENSE) (AGPL-3.0-only), with additional attribution and naming terms under Section 7 of the AGPL-3.0. See the [NOTICE.md](./NOTICE.md) file for details.

Created by **Md. Mehadi Hasan**.

## Features

- 🔐 **Google Sign-In** with Supabase Auth, and route protection on every page
- ✅ **Tasks** with title, description, due date, priority (low / medium / high), tags and a completed toggle
- 🧩 **Subtasks** (checklist inside each task)
- 🗣️ **Natural-language dates** — type "Call mom tomorrow 5pm" and the due date is filled in for you (`chrono-node`)
- 🤖 **AI subtask suggestions** — one click breaks a task into 3–6 steps (Groq, Llama 3.3 70B)
- 💬 **AI assistant chat** — add, list and delete tasks and class routine slots by chatting (English, Bangla or Banglish)
- ↕️ **Drag-and-drop** task ordering, **bulk select** with bulk complete / delete
- 🗓️ **Calendar view** with a dot on every day that has tasks
- ⏰ **Reminders** per task (custom times or 1 hour / 1 day / 2 days before due)
- 🔔 **Web Push notifications** — task reminders and a daily digest of tasks due today
- ⚡ **Auto-prioritize** — an Edge Function (run it on a schedule) raises the priority of tasks that are due soon
- 🔄 **Realtime sync** — tasks, subtasks and routine update live across devices
- 🏫 **Class routine** — weekly class schedule grouped by course
- 📊 **Analytics** — completion rate, current streak, last 7 days chart, priority breakdown
- 🌗 **Light / dark / system theme**
- 📱 **Installable PWA** (Serwist) with an offline fallback page
- 📲 **Responsive layout** — sidebar on desktop, bottom navigation on mobile

## How it works

1. **Sign in with Google.** Supabase creates a session stored in cookies. `proxy.ts` refreshes the session on every request and sends signed-out visitors to `/login`.
2. **Use the app.** Pages talk to Supabase directly from the browser (hooks in `lib/hooks/`). Every row has a `user_id`, and the app relies on Row Level Security so each user only sees their own data.
3. **Ask the AI.** The chat and subtask routes (`app/api/ai/`) call Groq. The chat route can run tools (add / list / delete tasks and routine) using the signed-in user's own session.
4. **Get notified.** Supabase Edge Functions (`supabase/functions/`) read due reminders and tasks and send Web Push messages. The service worker (`app/sw.ts`) shows them.

## Tech stack

| Layer                | Technology                                                          |
| -------------------- | ------------------------------------------------------------------- |
| Framework            | Next.js 16 (App Router, **no `src/` folder**), React 19, TypeScript |
| Styling              | Tailwind CSS 4 (CSS variables for light and dark theme)             |
| Auth                 | Supabase Auth (Google OAuth) via `@supabase/ssr`                    |
| Database / Realtime  | Supabase (PostgreSQL + Realtime)                                    |
| Scheduled jobs       | Supabase Edge Functions (Deno)                                      |
| AI                   | Groq SDK (`llama-3.3-70b-versatile`)                                |
| Date parsing         | `chrono-node`                                                       |
| Dates / calendar     | `date-fns`, `react-day-picker`                                      |
| Drag and drop        | `@dnd-kit/core`, `@dnd-kit/sortable`                                |
| Charts               | `recharts`                                                          |
| Theme                | `next-themes`                                                       |
| Icons                | `lucide-react`                                                      |
| PWA / service worker | Serwist (`@serwist/next`, `serwist`)                                |
| Push notifications   | Web Push API with VAPID keys (`web-push` inside the Edge Functions) |

## Project structure

```
app/
├── (auth)/login/              # Google sign-in page
├── (dashboard)/
│   ├── layout.tsx             # Sidebar, Header, BottomNav, ChatAssistant
│   ├── tasks/                 # Task list and calendar view
│   ├── routine/               # Weekly class routine
│   ├── analytics/             # Charts and stats
│   └── settings/              # Push notification toggle
├── api/ai/
│   ├── breakdown/route.ts     # Task → subtasks (Groq)
│   └── chat/route.ts          # AI assistant with tool calling (Groq)
├── auth/callback/route.ts     # OAuth callback
├── offline/page.tsx           # Offline fallback page
├── layout.tsx                 # Root layout, fonts, theme provider, metadata
├── page.tsx                   # Redirects to /tasks or /login
├── sw.ts                      # Service worker source (Serwist + push)
├── error.tsx, not-found.tsx, globals.css, favicon.ico
components/
├── chat/                      # ChatAssistant (floating AI chat)
├── layout/                    # Sidebar, BottomNav, Header
├── notifications/             # Toast
├── routine/                   # RoutineForm
├── tasks/                     # TaskList, TaskItem, SortableTaskItem, TaskForm, CalendarView
├── theme/                     # theme-provider, theme-toggle
└── ui/                        # CustomSelect, DateTimePicker
lib/
├── hooks/                     # useTasks, useRoutine, useAnalytics, usePushNotification, useToast
├── supabase/                  # client.ts, server.ts, middleware.ts (updateSession)
├── types/                     # task.ts, routine.ts
└── utils/                     # parseNaturalDate.ts
types/
└── database.types.ts          # Generated Supabase types
supabase/
├── config.toml
└── functions/
    ├── send-reminders/        # Sends due task reminders
    ├── daily-digest/          # Morning summary of tasks due today
    └── auto-prioritize/       # Raises priority of tasks due soon
public/
├── icons/                     # PWA icons (192, 512, maskable)
├── apple-touch-icon.png, favicon-16x16.png, favicon-32x32.png
├── manifest.json              # PWA manifest
└── sw.js                      # Generated by Serwist at build (git-ignored)
proxy.ts                       # Session refresh + route protection (runs on every request)
z_docs/                        # Detailed documentation
```

## Getting started

### 1. Install

```bash
npm install
```

Node.js 20.9 or newer is needed (Next.js 16).

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Create the tables listed in [z_docs/architecture/database.md](./z_docs/architecture/database.md) and turn on Row Level Security with a "user can only access their own rows" policy on each one. The SQL file is not included in this repo.
3. Enable **Realtime** for `tasks`, `subtasks` and `class_routine`.
4. Enable Google under **Authentication → Providers → Google**.
5. Add your site URL and `/auth/callback` to the allowed redirect URLs (for local work: `http://localhost:3000/auth/callback`).

### 3. Environment variables

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
GROQ_API_KEY=your-groq-api-key
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your-vapid-public-key
```

Generate the VAPID key pair once:

```bash
npx web-push generate-vapid-keys
```

### 4. Deploy the Edge Functions (for push notifications and auto-prioritize)

Set the secrets, then deploy the three functions:

```bash
supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com
supabase functions deploy send-reminders
supabase functions deploy daily-digest
supabase functions deploy auto-prioritize
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to Edge Functions by Supabase. The schedule that calls each function (for example Supabase Cron) is not defined in this repo, so set it up in your Supabase project. See [z_docs/features/edge-functions.md](./z_docs/features/edge-functions.md).

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> **Note:** the service worker is disabled in development and only built for production. To test the PWA, offline page and push notifications, run:
>
> ```bash
> npm run build
> npm start
> ```

## Documentation

Detailed docs for every feature live in [`z_docs/`](./z_docs/README.md): features, database tables, project structure, setup and known limits.

## Conventions

- **No `src/` folder** — all routes live directly under `app/`.
- Route groups `(auth)` and `(dashboard)` split layouts without changing URLs.
- Server Components by default; add `'use client'` only when hooks or interactivity are needed.
- Use `lib/supabase/client.ts` in Client Components and `lib/supabase/server.ts` in Server Components and Route Handlers.
- Code comments are written in **English only**.
- AI features are optional add-ons. Core task management works without them.
