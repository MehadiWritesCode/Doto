"use client";

import { usePushNotification } from "@/lib/hooks/usePushNotification";
import { useToast } from "@/lib/hooks/useToast";
import { ToastContainer } from "@/components/notifications/Toast";
import { Bell, Send } from "lucide-react";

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

  const handleTestNotification = async () => {
    try {
      const res = await fetch("/api/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Test Notification 🔔",
          body: "Push notifications are working!",
          url: "/tasks",
        }),
      });

      if (!res.ok) throw new Error();
      showToast("success", "Test notification sent — check your device.");
    } catch {
      showToast("error", "Failed to send test notification.");
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-foreground">Settings</h1>

      <div className="mt-6 max-w-md rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                subscribed
                  ? "bg-primary/10 text-primary"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">
                Push Notifications
              </p>
              <p className="text-xs text-muted-foreground">
                {initializing
                  ? "Checking status..."
                  : permission === "unsupported"
                    ? "Not supported in this browser"
                    : subscribed
                      ? "Enabled on this device"
                      : "Get reminders for due tasks"}
              </p>
            </div>
          </div>

          {/* Toggle Switch */}
          {initializing ? (
            <div className="h-6 w-11 animate-pulse rounded-full bg-muted" />
          ) : permission !== "unsupported" ? (
            <button
              role="switch"
              aria-checked={subscribed}
              aria-label="Toggle push notifications"
              onClick={handleToggle}
              disabled={loading}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
                subscribed ? "bg-primary" : "bg-muted"
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                  subscribed ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </button>
          ) : null}
        </div>

        {!initializing && subscribed && (
          <button
            onClick={handleTestNotification}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border py-2 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"
          >
            <Send className="h-3.5 w-3.5" />
            Send test notification
          </button>
        )}
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
