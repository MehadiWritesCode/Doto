"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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

  // Guards against race conditions between subscribe()/unsubscribe() and
  // any in-flight checkSubscriptionStatus() call (e.g. one triggered by
  // visibilitychange while the permission prompt is open). Every call to
  // checkSubscriptionStatus captures the current id; if subscribe/unsubscribe
  // bump the counter while it's running, its result is discarded as stale.
  const requestIdRef = useRef(0);
  const loadingRef = useRef(false);

  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  const checkSubscriptionStatus = useCallback(async () => {
    const myRequestId = ++requestIdRef.current;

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
      if (myRequestId === requestIdRef.current) {
        setSubscribed(false);
        setInitializing(false);
      }
      return;
    }

    try {
      // Make sure a SW is actually registered — `ready` never resolves
      // if nothing has called register() yet.
      let registration = await navigator.serviceWorker.getRegistration();
      if (!registration) {
        registration = await navigator.serviceWorker.register("/sw.js");
      }

      // Safety net: don't let this hang the UI forever if `ready`
      // never resolves for some other reason.
      const readyOrTimeout = Promise.race([
        navigator.serviceWorker.ready,
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("SW ready timed out")), 5000),
        ),
      ]);

      const readyRegistration = await readyOrTimeout;
      const existingSub = await readyRegistration.pushManager.getSubscription();

      // Discard if a newer request (or a subscribe/unsubscribe call)
      // has started since we began.
      if (myRequestId !== requestIdRef.current) return;

      setSubscribed(!!existingSub);
    } catch (err) {
      console.error("Failed to check push subscription:", err);
      if (myRequestId === requestIdRef.current) {
        setSubscribed(false);
      }
    } finally {
      if (myRequestId === requestIdRef.current) {
        setInitializing(false);
      }
    }
  }, []);

  useEffect(() => {
    checkSubscriptionStatus();

    // Re-check when tab regains focus — catches cases where permission
    // was changed in browser settings while the app was in the background.
    // Skipped while a subscribe/unsubscribe is in flight (e.g. the native
    // permission prompt itself can trigger a visibilitychange event) so we
    // don't race and overwrite the toggle's own state update.
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && !loadingRef.current) {
        checkSubscriptionStatus();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, [checkSubscriptionStatus]);

  const subscribe = useCallback(async () => {
    // Invalidate any in-flight checkSubscriptionStatus so its result
    // can't land after ours and overwrite the toggle back to off.
    requestIdRef.current++;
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

      let registration = await navigator.serviceWorker.getRegistration();
      if (!registration) {
        registration = await navigator.serviceWorker.register("/sw.js");
      }
      registration = await navigator.serviceWorker.ready;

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

      // Bump again in case a visibilitychange-triggered check slipped in
      // while we were awaiting the DB call above.
      requestIdRef.current++;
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
    // Invalidate any in-flight checkSubscriptionStatus for the same reason
    // as in subscribe().
    requestIdRef.current++;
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

      requestIdRef.current++;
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
