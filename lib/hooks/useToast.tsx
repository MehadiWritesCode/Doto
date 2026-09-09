"use client";

import { useCallback, useState } from "react";
import type { ToastMessage } from "@/components/notifications/Toast";

let idCounter = 0;

export function useToast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (type: "success" | "error", message: string) => {
      const id = ++idCounter;
      setToasts((prev) => [...prev, { id, type, message }]);
    },
    [],
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, showToast, dismissToast };
}
