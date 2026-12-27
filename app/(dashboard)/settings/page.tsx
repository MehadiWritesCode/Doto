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

import { usePushNotification } from "@/lib/hooks/usePushNotification";
import { useToast } from "@/lib/hooks/useToast";
import { ToastContainer } from "@/components/notifications/Toast";
import { createClient } from "@/lib/supabase/client";
import {
  Bell,
  BellOff,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Sun,
  User,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "Auto", icon: Monitor },
];

// Native radio buttons underneath, so arrow keys and screen readers work.
function ThemePicker() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <fieldset className="p-3">
      <legend className="sr-only">Theme</legend>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
        {THEMES.map(({ value, label, icon: Icon }) => {
          const active = mounted && theme === value;
          return (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                name="theme"
                value={value}
                checked={active}
                onChange={() => setTheme(value)}
                className="peer sr-only"
              />
              <span
                className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-sm transition peer-focus-visible:outline-2 peer-focus-visible:outline-ring ${active ? "bg-card font-semibold text-foreground shadow-sm ring-1 ring-border" : "text-muted-foreground"}`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-primary" : ""}`} />
                {label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

// Who is signed in on this device.
function Account() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data: { user } }) => {
        setEmail(user?.email ?? "");
        setName(user?.user_metadata?.full_name ?? "");
        setAvatar(user?.user_metadata?.avatar_url ?? "");
      });
  }, []);

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-muted-foreground">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setAvatar("")}
            className="h-full w-full object-cover"
          />
        ) : (
          <User className="h-5 w-5" />
        )}
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-foreground">
          {name || "Your account"}
        </p>
        <p className="truncate text-xs text-muted-foreground">{email}</p>
      </div>
    </div>
  );
}

// Same card style as the rest of the page. Asks once more before signing out.
function LogoutButton() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    setLoggingOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card text-sm font-medium text-destructive transition hover:bg-destructive/5 active:scale-[0.98] active:bg-destructive/10"
      >
        <LogOut className="h-4 w-4" />
        Log out
      </button>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => !loggingOut && setConfirmOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-card p-5 shadow-2xl"
          >
            <h2
              id="logout-title"
              className="text-base font-semibold text-foreground"
            >
              Log out?
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              You&apos;ll need to sign in again to continue.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={loggingOut}
                className="flex-1 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-accent active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex-1 rounded-xl bg-destructive px-4 py-2.5 text-sm font-semibold text-destructive-foreground transition hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loggingOut ? "Logging out..." : "Log out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function SettingsPage() {
  const {
    permission,
    subscribed,
    initializing,
    loading,
    subscribe,
    unsubscribe,
  } = usePushNotification();
  const { toasts, showToast, dismissToast } = useToast();

  const handleToggle = async () => {
    if (subscribed) {
      const success = await unsubscribe();
      showToast(
        success ? "success" : "error",
        success
          ? "Notifications turned off."
          : "Couldn't turn off notifications.",
      );
    } else {
      const success = await subscribe();
      showToast(
        success ? "success" : "error",
        success
          ? "Notifications turned on! You'll get task reminders."
          : "Couldn't enable notifications.",
      );
    }
  };

  return (
    <div className="px-4 pt-4 pb-6 md:p-6">
      <h1 className="mx-auto max-w-md text-xl font-semibold text-foreground md:text-2xl">
        Settings
      </h1>

      <div className="mx-auto mt-4 max-w-md space-y-3">
        <Account />

        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          <ThemePicker />

          <button
            type="button"
            role="switch"
            aria-checked={subscribed}
            aria-label="Toggle push notifications"
            onClick={handleToggle}
            disabled={loading || initializing || permission === "unsupported"}
            className="flex w-full items-center gap-3 p-3 text-left transition active:bg-accent/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {/* Icon */}
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all duration-300 ${
                subscribed
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {loading || initializing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : subscribed ? (
                <Bell className="h-4 w-4" />
              ) : (
                <BellOff className="h-4 w-4" />
              )}
            </div>

            {/* Text */}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">
                Notifications
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {initializing
                  ? "Checking status..."
                  : permission === "unsupported"
                    ? "Not supported in this browser"
                    : loading
                      ? "Updating..."
                      : subscribed
                        ? "On for task reminders"
                        : "Get reminders for due tasks"}
              </p>
            </div>

            {/* Switch */}
            {permission !== "unsupported" && (
              <span
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-300 ${
                  subscribed ? "bg-primary" : "bg-muted-foreground/30"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-md transition-transform duration-300 ease-out ${
                    subscribed ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </span>
            )}
          </button>
        </div>

        <LogoutButton />
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
