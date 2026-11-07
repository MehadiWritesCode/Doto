# Project Structure

```
proxy.ts                          Session refresh + route protection (runs on requests)
next.config.ts                    Next.js + Serwist (PWA) config
eslint.config.mjs, postcss.config.mjs, tsconfig.json
.vscode/                          Deno settings for supabase/functions
supabase/
  config.toml                     Local Supabase CLI config (the 3 functions)
  functions/
    send-reminders/               Sends due task reminders as push
    daily-digest/                 Morning push: tasks due today
    auto-prioritize/              Raises priority of tasks due soon
types/
  database.types.ts               Generated Supabase types
public/
  manifest.json                   PWA manifest
  icons/                          192, 512 and maskable icons
  apple-touch-icon.png, favicon-16x16.png, favicon-32x32.png
  sw.js                           Built by Serwist (git-ignored, regenerated on build)
app/
  layout.tsx                      Root layout, Inter font, metadata, ThemeProvider
  page.tsx                        Redirect to /tasks or /login
  globals.css                     Tailwind 4 + theme color variables
  sw.ts                           Service worker source (Serwist + push handlers)
  error.tsx, not-found.tsx        Error and 404 pages
  offline/page.tsx                Offline fallback page
  (auth)/login/page.tsx           Google sign-in
  auth/callback/route.ts          OAuth callback
  (dashboard)/
    layout.tsx                    Shell: Sidebar, Header, BottomNav, ChatAssistant
    tasks/page.tsx                Renders TaskList
    routine/page.tsx              Class routine table
    analytics/page.tsx            Stats and charts
    settings/page.tsx             Push notification toggle
  api/ai/
    breakdown/route.ts            Task -> subtasks (Groq)
    chat/route.ts                 AI assistant with tools (Groq)
components/
  chat/ChatAssistant.tsx
  layout/                         Sidebar, BottomNav, Header
  notifications/Toast.tsx
  routine/RoutineForm.tsx
  tasks/                          TaskList, TaskItem, SortableTaskItem, TaskForm, CalendarView
  theme/                          theme-provider, theme-toggle
  ui/                             CustomSelect, DateTimePicker
lib/
  hooks/                          useTasks, useRoutine, useAnalytics, usePushNotification, useToast
  supabase/                       client.ts, server.ts, middleware.ts
  types/                          task.ts, routine.ts
  utils/parseNaturalDate.ts
z_docs/                           These docs
```

## Rules used in this project

- No `src/` folder. The import alias `@/*` points to the project root.
- Route groups `(auth)` and `(dashboard)` do not appear in URLs.
- `lib/supabase/client.ts` is for Client Components. `lib/supabase/server.ts` is for Server Components and Route Handlers.
- `proxy.ts` is the Next.js 16 name for the request-interception file (it was `middleware.ts` in older versions). It calls `updateSession()` from `lib/supabase/middleware.ts`.
