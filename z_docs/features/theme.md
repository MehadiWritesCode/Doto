# Theme

Light, dark and system themes.

**Files**

- `components/theme/theme-provider.tsx` — wraps `next-themes`
- `components/theme/theme-toggle.tsx` — the switch
- `app/layout.tsx` — sets up the provider
- `app/globals.css` — colors

## How it works

- `ThemeProvider` uses `next-themes` with `attribute="class"`, `defaultTheme="system"`, `enableSystem` and `disableTransitionOnChange`. The `dark` class is added to `<html>`.
- `<html>` has `suppressHydrationWarning` (needed by `next-themes`).
- `globals.css` defines color variables (`--background`, `--primary`, `--muted`, `--border` and so on) for `:root` and for `.dark`, and maps them into Tailwind 4 with `@theme inline`. Components use classes like `bg-background`, `text-muted-foreground`, `border-border`.
- The browser bar color (`themeColor`) is white in light mode and `#0a0a0a` in dark mode.

## The toggle

Three buttons: **Light**, **Dark**, **System**. Until the page is mounted a small grey placeholder is shown, so the server and browser output match.

It appears in:

- the bottom of the desktop **Sidebar**
- the **Header** on mobile (the sidebar is hidden there)
- the top right of the **login page**
