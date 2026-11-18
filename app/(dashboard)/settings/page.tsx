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
