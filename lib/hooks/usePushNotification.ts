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

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Last known "subscribed" state. Lets the Settings toggle render instantly
// on load while the real check runs in the background.
const CACHE_KEY = "doto-push-subscribed";

function readCache(): boolean | null {
  try {
    const v = localStorage.getItem(CACHE_KEY);
    return v === null ? null : v === "1";
  } catch {
    return null;
  }
}

function writeCache(value: boolean) {
  try {
    localStorage.setItem(CACHE_KEY, value ? "1" : "0");
  } catch {
    // storage unavailable: ignore
  }
}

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

/**
 * Returns an ACTIVE service worker registration. Skips waiting on `ready`
 * when the worker is already active, and times out instead of hanging
 * forever if the worker fails to install.
 */
async function getReadyRegistration(
  timeoutMs = 8000,
): Promise<ServiceWorkerRegistration> {
  let registration = await navigator.serviceWorker.getRegistration();
  if (!registration) {
    registration = await navigator.serviceWorker.register("/sw.js");
  }
  if (registration.active) return registration;

  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) =>
      setTimeout(
        () =>
          reject(
            new Error(
              "The service worker took too long to start. Reload the page and try again.",
            ),
          ),
        timeoutMs,
      ),
    ),
  ]);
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
        writeCache(false);
        setInitializing(false);
      }
      return;
    }

    try {
      // getRegistration() resolves immediately. We don't need to wait for
      // the worker to be "ready" just to ask whether a subscription exists,
      // and if there is no registration there can't be a subscription.
      const registration = await navigator.serviceWorker.getRegistration();
      const existingSub = registration
        ? await registration.pushManager.getSubscription()
        : null;

      // Discard if a newer request (or a subscribe/unsubscribe call)
      // has started since we began.
      if (myRequestId !== requestIdRef.current) return;

      setSubscribed(!!existingSub);
      writeCache(!!existingSub);
    } catch (err) {
      // Keep the last known state instead of flipping the toggle off.
      console.error("Failed to check push subscription:", err);
    } finally {
      if (myRequestId === requestIdRef.current) {
        setInitializing(false);
      }
    }
  }, []);

  useEffect(() => {
    // Show the last known state immediately (no disabled spinner on load);
    // the real check below corrects it if it changed.
    const cached = readCache();
    if (cached !== null) {
      setSubscribed(cached);
      setInitializing(false);
    }

    checkSubscriptionStatus();

    // Re-check when tab regains focus — catches cases where permission
    // was changed in browser settings while the app was in the background.
    // Skipped while a subscribe/unsubscribe is in flight.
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

      // Fail fast, before showing the permission prompt
      const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidPublicKey) {
        throw new Error("VAPID public key is not configured.");
      }

      const permissionResult = await Notification.requestPermission();
      setPermission(permissionResult);

      if (permissionResult !== "granted") {
        throw new Error("Notification permission was not granted.");
      }

      // getSession() reads the local cookie (no network round trip), unlike
      // getUser(). Start it now so it runs alongside the push-service call.
      // RLS still enforces auth.uid() on the insert, so this is safe.
      const sessionPromise = supabase.auth.getSession();

      const registration = await getReadyRegistration();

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
        data: { session },
      } = await sessionPromise;
      const user = session?.user;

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
      writeCache(true);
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
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = registration
        ? await registration.pushManager.getSubscription()
        : null;

      if (subscription) {
        const endpoint = subscription.endpoint;

        // The browser-side unsubscribe and the DB delete don't depend on
        // each other, so run them together instead of one after the other.
        const [, dbResult] = await Promise.all([
          subscription.unsubscribe(),
          supabase.from("push_subscriptions").delete().eq("endpoint", endpoint),
        ]);

        if (dbResult.error) {
          console.error("Failed to delete push subscription row:", dbResult.error);
        }
      }

      requestIdRef.current++;
      setSubscribed(false);
      writeCache(false);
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
