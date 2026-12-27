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
import { Bell, BellOff, Loader2 } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

const THEMES = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Auto" },
];

// A tiny picture of the app in one theme. Colours are fixed on purpose, so each
// preview looks the same whichever theme is active.
function Preview({ dark }: { dark: boolean }) {
  return (
    <span
      className={`flex h-full w-full ${dark ? "bg-[#2c323a]" : "bg-[#f4f4f7]"}`}
    >
      <span className={`w-1/4 ${dark ? "bg-[#353d48]" : "bg-white"}`} />
      <span className="flex flex-1 flex-col justify-center gap-1.5 px-2">
        {["#ff2e7e", "#ffd60a", "#10e060"].map((color) => (
          <span
            key={color}
            className={`flex items-center gap-1 rounded-md p-1 ${dark ? "bg-[#3b4450]" : "bg-white shadow-sm"}`}
          >
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: color }}
            />
            <span
              className={`h-1 flex-1 rounded-full ${dark ? "bg-white/30" : "bg-black/15"}`}
            />
          </span>
        ))}
      </span>
    </span>
  );
}

// Native radio buttons underneath, so arrow keys and screen readers work.
function ThemePicker() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <fieldset className="mb-4 rounded-2xl border border-border bg-card p-4">
      <legend className="sr-only">Theme</legend>
      <p
        aria-hidden="true"
        className="mb-3 text-sm font-medium text-foreground"
      >
        Theme
      </p>
      <div className="grid grid-cols-3 gap-3">
        {THEMES.map(({ value, label }) => {
          const active = mounted && theme === value;
          return (
            <label key={value} className="group cursor-pointer text-center">
              <input
                type="radio"
                name="theme"
                value={value}
                checked={active}
                onChange={() => setTheme(value)}
                className="peer sr-only"
              />
              <span
                className={`relative block h-20 overflow-hidden rounded-xl ring-2 ring-offset-2 ring-offset-card transition duration-200 group-hover:-translate-y-0.5 group-active:scale-95 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring motion-reduce:transform-none ${active ? "ring-[#ff2e7e]" : "ring-transparent group-hover:ring-border"}`}
              >
                <Preview dark={value === "dark"} />
                {/* Auto shows both: the dark half is laid over the light one */}
                {value === "system" && (
                  <span className="absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]">
                    <Preview dark />
                  </span>
                )}
              </span>
              <span
                className={`mt-2 block text-xs ${active ? "font-semibold text-foreground" : "text-muted-foreground"}`}
              >
                {label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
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
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-foreground">Settings</h1>

      <div className="mt-6 max-w-md">
        <ThemePicker />

        <button
          type="button"
          role="switch"
          aria-checked={subscribed}
          aria-label="Toggle push notifications"
          onClick={handleToggle}
          disabled={loading || initializing || permission === "unsupported"}
          className={`group relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 ${
            subscribed
              ? "border-primary/30 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent active:from-primary/15 active:via-primary/10"
              : "border-border bg-card hover:border-primary/20 hover:bg-accent/40 active:border-primary/20 active:bg-accent/40"
          }`}
        >
          {/* Icon */}
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
              subscribed
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {loading || initializing ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : subscribed ? (
              <Bell className="h-5 w-5" />
            ) : (
              <BellOff className="h-5 w-5" />
            )}
          </div>

          {/* Text */}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground">
              Push Notifications
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {initializing
                ? "Checking status..."
                : permission === "unsupported"
                  ? "Not supported in this browser"
                  : loading
                    ? "Updating..."
                    : subscribed
                      ? "Enabled — you'll get task reminders"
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

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
