# Doto — Smart Todo PWA

> **Note for Claude / future contributor:** This README is the single source of truth for this project. Read it fully before making changes. It documents the tech stack, folder structure, what's already done, and the exact order to build the remaining features. Follow the phase order — later phases depend on earlier ones (e.g., push notifications need auth + tasks table to exist first).

## Project Summary

A personal Smart Todo App built as an installable PWA with push notifications, AI-assisted task features, and a polished responsive UI with theme toggle.

## Tech Stack

| Layer                         | Choice                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------ |
| Framework                     | Next.js (App Router, **no `src/` folder** — routes start directly from `app/`) |
| Language                      | TypeScript                                                                     |
| Styling                       | Tailwind CSS                                                                   |
| Backend / DB / Auth           | Supabase (Postgres + Auth + Realtime + Edge Functions)                         |
| Theme toggle                  | `next-themes`                                                                  |
| Animation                     | Framer Motion                                                                  |
| Icons                         | `lucide-react`                                                                 |
| Natural language date parsing | `chrono-node`                                                                  |
| Command palette               | `cmdk`                                                                         |
| Charts (analytics)            | `recharts`                                                                     |
| PWA                           | `next-pwa` + manual service worker for push                                    |
| Push notifications            | Web Push API + VAPID keys + Supabase Edge Function (cron-triggered)            |

## Folder Structure (current)

```
smartodo/  (package name: doto)
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── register/
│   ├── (dashboard)/
│   │   ├── tasks/
│   │   ├── analytics/
│   │   └── settings/
│   ├── api/
│   │   ├── push/
│   │   │   ├── subscribe/
│   │   │   └── send/
│   │   └── tasks/
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── components/
│   ├── ui/
│   ├── tasks/
│   ├── layout/
│   ├── theme/
│   │   ├── theme-provider.tsx
│   │   └── theme-toggle.tsx
│   └── notifications/
├── lib/
│   ├── supabase/
│   │   ├── client.ts        ✅ done
│   │   ├── server.ts        ✅ done
│   │   └── middleware.ts    ✅ done
│   ├── hooks/
│   │   ├── useTasks.ts
│   │   └── usePushNotification.ts
│   ├── utils/
│   └── types/
│       └── task.ts
├── public/
│   ├── icons/
│   ├── manifest.json
│   └── sw.js
├── middleware.ts             ✅ done (root, calls lib/supabase/middleware.ts)
├── .env.local                ✅ created (keys to be filled by user)
├── tailwind.config.ts
├── next.config.mjs
└── package.json
```

## Progress So Far ✅

1. Project scaffolded: `npx create-next-app@latest smartodo --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*"`
2. Packages installed: `@supabase/supabase-js`, `@supabase/ssr`, `next-themes`, `framer-motion`, `lucide-react`, `chrono-node`, `date-fns`, `next-pwa`, `cmdk`, `recharts`, `clsx`, `tailwind-merge`
3. Folder structure created under `app/`, `components/`, `lib/`, `public/`
4. Supabase client setup complete:
   - `lib/supabase/client.ts` — browser client (Client Components)
   - `lib/supabase/server.ts` — server client (Server Components / Route Handlers), uses `await cookies()` (Next.js 15+ async cookies)
   - `lib/supabase/middleware.ts` — `updateSession()` helper that refreshes auth session on every request and redirects unauthenticated users to `/login`
   - `middleware.ts` (root) — calls `updateSession()`, matcher excludes static/image assets
5. `.env.local` created with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` placeholders (user fills in from Supabase dashboard)

## What's NOT Done Yet — Build in This Order

The order below matters. Each phase depends on the previous one being functional.

### Phase 1 — Database Schema (do this first, nothing else works without it)

- [ ] Create Supabase tables via SQL editor: `tasks`, `subtasks`, `tags`, `task_tags` (join table), `push_subscriptions`
- [ ] Enable Row Level Security (RLS) on every table
- [ ] Write RLS policies: users can only `select`/`insert`/`update`/`delete` rows where `user_id = auth.uid()`
- [ ] Add indexes on `user_id`, `due_date`, `completed`
- [ ] Define matching TypeScript types in `lib/types/task.ts`

### Phase 2 — Auth Pages

- [ ] `app/(auth)/login/page.tsx` — email/password login form, calls `supabase.auth.signInWithPassword`
- [ ] `app/(auth)/register/page.tsx` — signup form, calls `supabase.auth.signUp`
- [ ] Optional: Google OAuth button (`supabase.auth.signInWithOAuth`)
- [ ] `app/api/auth/callback/route.ts` — OAuth callback handler if using OAuth
- [ ] Logout button/action (Server Action calling `supabase.auth.signOut()`)
- [ ] Verify middleware correctly redirects unauthenticated users to `/login` and logged-in users away from `/login`

### Phase 3 — Core Task CRUD (no AI yet — get basic functionality working first)

- [ ] `lib/hooks/useTasks.ts` — fetch/create/update/delete tasks against Supabase, with Supabase Realtime subscription for live sync across devices
- [ ] `components/tasks/TaskList.tsx`, `TaskItem.tsx`, `TaskForm.tsx`, `TaskFilters.tsx`
- [ ] `app/(dashboard)/tasks/page.tsx` — main task list view
- [ ] Basic task fields working: title, description, due date, priority, tags, completed toggle
- [ ] Subtasks/checklist UI
- [ ] Bulk select + bulk delete/complete
- [ ] Undo delete (toast with countdown)

### Phase 4 — Theme Toggle & Base Layout (can be done in parallel with Phase 3)

- [ ] `components/theme/theme-provider.tsx` — wraps `next-themes` `ThemeProvider`
- [ ] `components/theme/theme-toggle.tsx` — light/dark/system toggle button
- [ ] `app/layout.tsx` — wrap app in `ThemeProvider`, set up fonts, base HTML structure
- [ ] `components/layout/` — Sidebar (desktop), Bottom Nav (mobile), Header
- [ ] Responsive breakpoints: mobile-first, sidebar collapses to bottom nav under `md`

### Phase 5 — PWA Setup

- [ ] Configure `next-pwa` in `next.config.mjs`
- [ ] `public/manifest.json` — app name, icons, theme color, display: standalone
- [ ] Generate icon set in `public/icons/` (multiple sizes: 192x192, 512x512, maskable)
- [ ] Test "Add to Home Screen" / installability on mobile and desktop Chrome
- [ ] Offline fallback page

### Phase 6 — Push Notifications (depends on Phase 1 + 5)

- [ ] Generate VAPID keys (`web-push generate-vapid-keys`), store in `.env.local`
- [ ] `public/sw.js` — service worker with `push` and `notificationclick` event listeners
- [ ] `lib/hooks/usePushNotification.ts` — request permission, subscribe via `PushManager`, save subscription to `push_subscriptions` table
- [ ] `app/api/push/subscribe/route.ts` — save subscription object to Supabase
- [ ] `app/api/push/send/route.ts` — server route that sends a push using `web-push` npm package
- [ ] Supabase Edge Function + `pg_cron` — checks due tasks periodically, triggers push notifications (due date reminders, daily digest)

### Phase 7 — Smart / AI Features (do last — depends on core CRUD working well)

- [ ] Natural language input parsing with `chrono-node` (e.g., "tomorrow 5pm call mom" → auto-fills due date)
- [ ] AI task breakdown — call an LLM API (OpenAI or Claude API) to split a big task into subtasks
- [ ] Daily AI digest — Edge Function generates a summary, sent via push each morning
- [ ] Smart snooze quick actions ("remind me in 1 hour")
- [ ] Voice input via Web Speech API
- [ ] Habit tracking mode with streaks

### Phase 8 — Analytics & Polish

- [ ] `app/(dashboard)/analytics/page.tsx` — completion rate, streaks, charts via `recharts`
- [ ] Command palette (`cmdk`) for quick add/search (Cmd+K)
- [ ] Framer Motion micro-animations (task complete checkmark, list transitions)
- [ ] Skeleton loading states
- [ ] Calendar view toggle
- [ ] Final responsive QA pass (mobile, tablet, desktop)
- [ ] Settings page — profile, notification preferences, theme, data export

## Conventions to Follow

- **No `src/` folder** — all routes live directly under `app/`
- Use route groups `(auth)` and `(dashboard)` to separate layouts without affecting URL paths
- Server Components by default; add `'use client'` only when hooks/interactivity are needed
- Use `lib/supabase/client.ts` in Client Components, `lib/supabase/server.ts` in Server Components/Route Handlers — never mix them up
- All comments in code: **English only** (no Bangla comments in code files)
- Keep AI/smart features scoped and optional — core CRUD must work reliably before adding AI on top
- This is a **personal single-user app**, so auth can stay simple (no complex roles/permissions needed)

## Next Immediate Step

👉 **Phase 1: Supabase SQL schema for `tasks` table + RLS policies** — this is the next thing to build.
