"use client";

import { usePushNotification } from "@/lib/hooks/usePushNotification";
import { Bell, BellOff } from "lucide-react";

export default function SettingsPage() {
  const { permission, subscribed, loading, error, subscribe, unsubscribe } =
    usePushNotification();

  const handleTestNotification = async () => {
    await fetch("/api/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Test Notification 🔔",
        body: "Push notifications are working!",
        url: "/tasks",
      }),
    });
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-foreground">Settings</h1>

      <div className="mt-6 max-w-md rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {subscribed ? (
              <Bell className="h-5 w-5 text-primary" />
            ) : (
              <BellOff className="h-5 w-5 text-muted-foreground" />
            )}
            <div>
              <p className="text-sm font-medium text-foreground">
                Push Notifications
              </p>
              <p className="text-xs text-muted-foreground">
                {permission === "unsupported"
                  ? "Not supported in this browser"
                  : subscribed
                    ? "Enabled on this device"
                    : "Get reminders for due tasks"}
              </p>
            </div>
          </div>

          {permission !== "unsupported" && (
            <button
              onClick={subscribed ? unsubscribe : subscribe}
              disabled={loading}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${
                subscribed
                  ? "border border-border text-foreground hover:bg-accent"
                  : "bg-primary text-primary-foreground hover:opacity-90"
              }`}
            >
              {loading ? "..." : subscribed ? "Disable" : "Enable"}
            </button>
          )}
        </div>

        {error && <p className="mt-3 text-xs text-destructive">{error}</p>}

        {subscribed && (
          <button
            onClick={handleTestNotification}
            className="mt-4 w-full rounded-lg border border-dashed border-border py-2 text-sm text-muted-foreground transition hover:bg-accent"
          >
            Send test notification
          </button>
        )}
      </div>
    </div>
  );
}
