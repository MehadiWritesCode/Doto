# Auth

Doto uses **Google sign-in** through Supabase Auth. There is no email and password login.

**Files**

- `app/(auth)/login/page.tsx` — login page
- `app/auth/callback/route.ts` — OAuth callback
- `app/page.tsx` — decides where to go after opening `/`
- `proxy.ts` and `lib/supabase/middleware.ts` — session refresh and route protection
- `app/(dashboard)/layout.tsx` — second check for signed-in user
- `components/layout/Header.tsx` — logout
- `lib/supabase/client.ts`, `lib/supabase/server.ts` — Supabase clients

## Login page

- One button: **Continue with Google**. It calls `supabase.auth.signInWithOAuth` with `provider: "google"`, `redirectTo` set to `/auth/callback`, and `access_type: "offline"`, `prompt: "consent"`.
- While the redirect starts the button shows "Redirecting to Google..." and is disabled.
- If the callback fails, the app returns to `/login?error=auth_failed` and the page shows "Google sign-in failed. Please try again."
- The theme toggle is available in the top right corner.

## Callback

`GET /auth/callback?code=...&next=...`

1. Exchanges the `code` for a session (`exchangeCodeForSession`).
2. Redirects to `next` (default `/tasks`).
   - In development it uses the request origin.
   - In production, if the `x-forwarded-host` header exists, it redirects to `https://<that host>`. Otherwise it uses the origin.
3. If the exchange fails or there is no code, it redirects to `/login?error=auth_failed`.

## Opening `/`

`app/page.tsx` checks the user on the server. Signed in goes to `/tasks`. Signed out goes to `/login`.

## Route protection

`proxy.ts` runs on every request except `_next/static`, `_next/image`, `favicon.ico` and image files (`svg`, `png`, `jpg`, `jpeg`, `gif`, `webp`). It calls `updateSession()`, which:

1. Creates a Supabase server client that reads and writes the auth cookies.
2. Calls `supabase.auth.getUser()` to refresh the session.
3. If there is no user and the path does not start with `/login`, `/register` or `/auth`, redirects to `/login`.

The dashboard layout (`app/(dashboard)/layout.tsx`) checks the user again and redirects to `/login` if missing, so it never renders without a user.

> A signed-in user who opens `/login` is **not** redirected away. See [limits-and-notes.md](../guides/limits-and-notes.md).

## Logout

The avatar button in the header opens a small menu with the user's email and **Log out**. A confirmation dialog follows ("You'll be signed out of ... on this device."). On confirm the app calls `supabase.auth.signOut()`, goes to `/login` and refreshes the router.

The avatar image comes from the Google profile (`user_metadata.avatar_url`). If it fails to load, a user icon is shown instead.

## Supabase clients

| File | Use in |
| --- | --- |
| `lib/supabase/client.ts` | Client Components (browser client) |
| `lib/supabase/server.ts` | Server Components and Route Handlers (uses `await cookies()`) |

Both are typed with `Database` from `types/database.types.ts`.
