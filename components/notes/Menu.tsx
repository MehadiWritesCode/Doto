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

import { useEffect, useRef, useState, type ReactNode } from "react";

interface Props {
  label: string;
  trigger: ReactNode;
  className?: string;
  width?: number;
  children: (close: () => void) => ReactNode;
}

/** A small dropdown. Fixed position, so a scrolling list never clips it. */
export function Menu({ label, trigger, className, width = 176, children }: Props) {
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pos) return;
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setPos(null);
    };
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setPos(null);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("wheel", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("wheel", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [pos]);

  return (
    <div ref={root} className="contents">
      <button
        aria-label={label}
        aria-expanded={pos !== null}
        className={className}
        onClick={(e) => {
          if (pos) return setPos(null);
          const box = e.currentTarget.getBoundingClientRect();
          const left = Math.max(8, Math.min(box.left, window.innerWidth - width - 8));
          // open upwards when the button is in the lower half of the screen
          setPos(
            box.top > window.innerHeight / 2
              ? { left, bottom: window.innerHeight - box.top + 4 }
              : { left, top: box.bottom + 4 },
          );
        }}
      >
        {trigger}
      </button>
      {pos && (
        <div
          style={{ ...pos, width }}
          className="fixed z-[60] max-h-[70vh] overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-xl"
        >
          {children(() => setPos(null))}
        </div>
      )}
    </div>
  );
}

export const menuItem =
  "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-accent";
