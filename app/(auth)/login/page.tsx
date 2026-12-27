"use client";

/*
 * Doto - A personal smart todo app
 * Copyright (C) 2026 Md. Mehadi Hasan
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Licensed under the GNU AGPL-3.0-only, with additional terms under
 * Section 7 of the AGPL-3.0. See LICENSE and NOTICE for details.
 *
 * Original Author: Md. Mehadi Hasan
 */

import { createClient } from "@/lib/supabase/client";
import { useSearchParams } from "next/navigation";
import { useState, useEffect, Suspense } from "react";
import { Loader2 } from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const GREETINGS = [
  { from: 5, text: "Good morning" },
  { from: 12, text: "Good afternoon" },
  { from: 17, text: "Good evening" },
  { from: 22, text: "Working late?" },
];

const HANDS = {
  hour: { color: "#ff2e7e", ring: 36, width: 3 },
  minute: { color: "#ffd60a", ring: 48, width: 2 },
  second: { color: "#10e060", ring: 60, width: 1 },
};

// Soft raised and pressed surfaces, matching the app's colours.
const RAISED =
  "border border-border bg-[var(--surface)] shadow-[10px_10px_24px_var(--shade),-8px_-8px_20px_var(--shine)]";
const PRESSED =
  "border border-border bg-[var(--surface)] shadow-[inset_4px_4px_8px_var(--shade),inset_-3px_-3px_7px_var(--shine)]";

function Clock({ now }: { now: Date | null }) {
  const s = now?.getSeconds() ?? 0;
  const m = now?.getMinutes() ?? 0;
  const h = now?.getHours() ?? 0;
  const turns = {
    hour: ((h % 12) + m / 60) * 30,
    minute: (m + s / 60) * 6,
    second: s * 6,
  };
  // The second hand sweeps with CSS. The negative delay starts it at the current
  // second. With reduced motion turned on, it ticks once a second instead.
  const [delay, setDelay] = useState<number | null>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const d = new Date();
    setDelay(-(d.getSeconds() + d.getMilliseconds() / 1000));
  }, []);
  const two = (n: number) => (now ? String(n).padStart(2, "0") : "--");

  return (
    <div className="pointer-events-none flex w-[min(68vw,35dvh,15rem)] shrink-0 select-none flex-col items-center lg:w-[min(32vw,55dvh,24rem)]">
      <div className={`aspect-square w-full rounded-full ${RAISED}`}>
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          {Object.values(HANDS).map((hand) => (
            <circle
              key={hand.ring}
              cx="100"
              cy="100"
              r={hand.ring}
              fill="none"
              stroke="currentColor"
              opacity="0.1"
            />
          ))}
          {Array.from({ length: 12 }, (_, i) => {
            const angle = ((i + 1) * Math.PI) / 6;
            return (
              <text
                key={i}
                x={(100 + 79 * Math.sin(angle)).toFixed(2)}
                y={(100 - 79 * Math.cos(angle)).toFixed(2)}
                textAnchor="middle"
                dominantBaseline="central"
                fill="currentColor"
                opacity="0.45"
                fontSize="13"
                fontWeight="600"
              >
                {i + 1}
              </text>
            );
          })}
          {now &&
            (["hour", "minute", "second"] as const).map((key) => {
              const { color, ring, width } = HANDS[key];
              return (
                <g
                  key={key}
                  // The sweep must start from 0, so no transform attribute then.
                  transform={
                    key === "second" && delay !== null
                      ? undefined
                      : `rotate(${turns[key]} 100 100)`
                  }
                  style={
                    key === "second" && delay !== null
                      ? {
                          animation: `spin 60s linear ${delay}s infinite`,
                          transformOrigin: "100px 100px",
                        }
                      : undefined
                  }
                >
                  <line
                    x1="100"
                    y1="100"
                    x2="100"
                    y2={100 - ring * 0.6}
                    stroke={color}
                    strokeWidth={width}
                    strokeLinecap="round"
                  />
                  <circle
                    cx="100"
                    cy={100 - ring}
                    r="3.5"
                    fill={color}
                    style={{ filter: `drop-shadow(0 0 4px ${color})` }}
                  />
                </g>
              );
            })}
          <circle
            cx="100"
            cy="100"
            r="3"
            fill="var(--surface)"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      </div>

      <div
        className={`mt-5 flex items-center gap-1.5 rounded-full px-6 py-2 text-lg font-semibold tabular-nums ${PRESSED}`}
      >
        <span style={{ color: HANDS.hour.color }}>{two(h % 12 || 12)}</span>
        <span>:</span>
        <span className="text-[#c99700] dark:text-[#ffd60a]">{two(m)}</span>
        <span>:</span>
        <span className="text-[#0a9d45] dark:text-[#10e060]">{two(s)}</span>
        <span className="ml-2 text-xs opacity-60">
          {now ? (h < 12 ? "AM" : "PM") : ""}
        </span>
      </div>
    </div>
  );
}

function LoginForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const [today, setToday] = useState<Date | null>(null);

  // Set after mount (the visitor's own clock, no hydration mismatch), then refresh.
  useEffect(() => {
    setToday(new Date());
    const timer = setInterval(() => setToday(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Before 5 am the last entry (late night) still applies.
  const greeting = today
    ? (GREETINGS.findLast((g) => today.getHours() >= g.from) ?? GREETINGS[3])
        .text
    : "";

  // Pick up error from the OAuth callback redirect (?error=auth_failed)
  useEffect(() => {
    const callbackError = searchParams.get("error");
    if (callbackError === "auth_failed") {
      setError("Google sign-in failed. Please try again.");
    }
  }, [searchParams]);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (error) {
        setError(error.message);
        setLoading(false);
      }
      // On success, Supabase redirects to Google — no need to reset loading here.
    } catch (err) {
      console.error("OAuth sign-in failed:", err);
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="relative flex h-dvh flex-col overflow-y-auto bg-background px-6 text-foreground [--shade:#d3d5de] [--shine:#ffffff] [--surface:#f7f7f9] dark:[--shade:#1c2026] dark:[--shine:#3c434e] dark:[--surface:#2c323a]">
      <header className="relative flex shrink-0 items-center justify-between pt-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-light.png" alt="Doto" className="h-8 w-auto dark:hidden" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-dark.png" alt="Doto" className="hidden h-8 w-auto dark:block" />
        <ThemeToggle />
      </header>

      <div className="relative m-auto flex w-full max-w-4xl flex-col items-center gap-6 py-4 lg:flex-row lg:justify-between lg:gap-16">
        <Clock now={today} />

        {/* Same soft depth as the clock: a raised panel on desktop */}
        <div className="w-full max-w-sm text-center lg:rounded-[2.5rem] lg:border lg:border-border lg:bg-[var(--surface)] lg:p-10 lg:shadow-[10px_10px_24px_var(--shade),-8px_-8px_20px_var(--shine)]">
          <h1 className="min-h-9 text-3xl font-semibold tracking-tight">
            {greeting}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in and plan the hours that matter.
          </p>
          {/* The three hand colours, tying this side to the clock */}
          <div aria-hidden="true" className="mt-4 flex justify-center gap-3">
            {Object.values(HANDS).map(({ color }) => (
              <span
                key={color}
                className="h-2 w-2 rounded-full"
                style={{ background: color, boxShadow: `0 0 8px ${color}` }}
              />
            ))}
          </div>

          <button
            onClick={handleGoogleSignIn}
            disabled={loading}
            aria-busy={loading}
            className={`mt-5 flex h-14 w-full items-center justify-center gap-3 rounded-full px-4 text-base font-semibold ring-1 ring-transparent transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[14px_14px_28px_var(--shade),-10px_-10px_24px_var(--shine)] hover:ring-[#ff2e7e]/70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:translate-y-0 active:scale-[0.96] active:shadow-[inset_5px_5px_10px_var(--shade),inset_-4px_-4px_9px_var(--shine)] active:ring-[#ff2e7e] disabled:pointer-events-none motion-reduce:transform-none ${loading ? PRESSED : RAISED}`}
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Redirecting to Google...</span>
              </>
            ) : (
              <>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${PRESSED}`}
                >
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                </span>
                <span>Continue with Google</span>
              </>
            )}
          </button>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2 text-sm"
            >
              {error}
            </p>
          )}
        </div>
      </div>

      <p className="relative shrink-0 pb-4 text-center text-xs text-muted-foreground">
        By continuing, you agree to keep your tasks organized 📝
      </p>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
