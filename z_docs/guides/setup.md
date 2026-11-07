# Setup

## You need

- Node.js 20.9 or newer (Next.js 16)
- A Supabase project with Google sign-in
- A Groq API key (for AI features)
- VAPID keys (for push notifications)
- Supabase CLI (to deploy the Edge Functions)

## Install

```bash
npm install
```

## Supabase setup

1. Create a project at https://supabase.com
2. Create the tables and RLS policies (see [database.md](../architecture/database.md)). The SQL is not in this repo.
3. Turn on Realtime for `tasks`, `subtasks` and `class_routine`.
4. Turn on Google: Authentication, Providers, Google.
5. Add your site URL and `/auth/callback` to the allowed redirect URLs.

## Environment variables

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
GROQ_API_KEY=your-groq-api-key
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your-vapid-public-key
```

| Variable | Used by | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | browser, server, `proxy.ts` | Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser, server, `proxy.ts` | Public. Security comes from RLS |
| `GROQ_API_KEY` | `app/api/ai/*` | Server only. Keep it secret |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | `usePushNotification` | Public key of the VAPID pair |

Create the VAPID pair once:

```bash
npx web-push generate-vapid-keys
```

## Edge Functions

Set secrets and deploy (details in [edge-functions.md](../features/edge-functions.md)):

```bash
supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com
supabase functions deploy send-reminders
supabase functions deploy daily-digest
supabase functions deploy auto-prioritize
```

Then add a schedule for each function in your Supabase project. The schedule is not part of this repo.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server (webpack) at http://localhost:3000 |
| `npm run build` | Production build (webpack) |
| `npm start` | Run the production build |

The service worker only works in production builds, so test the PWA and push notifications with `npm run build` then `npm start`. See [pwa.md](../features/pwa.md).

## Deploy

Set the four environment variables on your host (the Groq key as a server secret). Add the live URL and its `/auth/callback` to Supabase's allowed redirect URLs.
