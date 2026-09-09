"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function usePushNotification() {
  const [permission, setPermission] = useState<
    NotificationPermission | "unsupported"
  >("default");
  const [subscribed, setSubscribed] = useState(false);
  const [initializing, setInitializing] = useState(true); // true until we've confirmed real state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  const checkSubscriptionStatus = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPermission("unsupported");
      setInitializing(false);
      return;
    }

    setPermission(Notification.permission);

    if (
      Notification.permission !== "granted" ||
      !("serviceWorker" in navigator)
    ) {
      setSubscribed(false);
      setInitializing(false);
      return;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const existingSub = await registration.pushManager.getSubscription();
      setSubscribed(!!existingSub);
    } catch (err) {
      console.error("Failed to check push subscription:", err);
      setSubscribed(false);
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    checkSubscriptionStatus();

    // Re-check when tab regains focus — catches cases where permission
    // was changed in browser settings while the app was in the background
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        checkSubscriptionStatus();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, [checkSubscriptionStatus]);

  const subscribe = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        throw new Error(
          "Push notifications are not supported in this browser.",
        );
      }

      const permissionResult = await Notification.requestPermission();
      setPermission(permissionResult);

      if (permissionResult !== "granted") {
        throw new Error("Notification permission was not granted.");
      }

      const registration = await navigator.serviceWorker.ready;

      const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidPublicKey) {
        throw new Error("VAPID public key is not configured.");
      }

      // Reuse existing subscription if one already exists for this device
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(
            vapidPublicKey,
          ) as BufferSource,
        });
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error("You must be signed in to enable notifications.");
      }

      const subJson = subscription.toJSON();

      const { error: dbError } = await supabase
        .from("push_subscriptions")
        .upsert(
          {
            user_id: user.id,
            endpoint: subJson.endpoint!,
            p256dh: subJson.keys!.p256dh,
            auth: subJson.keys!.auth,
          },
          { onConflict: "endpoint" },
        );

      if (dbError) throw dbError;

      setSubscribed(true);
      return true;
    } catch (err) {
      console.error("Push subscribe error:", err);
      setError(err instanceof Error ? err.message : "Failed to subscribe.");
      return false;
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  const unsubscribe = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        const endpoint = subscription.endpoint;
        await subscription.unsubscribe();
        await supabase
          .from("push_subscriptions")
          .delete()
          .eq("endpoint", endpoint);
      }

      setSubscribed(false);
      return true;
    } catch (err) {
      console.error("Push unsubscribe error:", err);
      setError(err instanceof Error ? err.message : "Failed to unsubscribe.");
      return false;
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  return {
    permission,
    subscribed,
    initializing,
    loading,
    error,
    subscribe,
    unsubscribe,
  };
}
