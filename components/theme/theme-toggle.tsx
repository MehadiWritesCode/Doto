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

import * as React from "react";
import { Check, Moon, Sun, Monitor } from "lucide-react";
import { useTheme } from "next-themes";

const OPTIONS = [
  { value: "light", icon: Sun, label: "Light" },
  { value: "dark", icon: Moon, label: "Dark" },
  { value: "system", icon: Monitor, label: "System" },
] as const;

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  // Which way the menu opens, so it stays on screen wherever the button sits.
  const [place, setPlace] = React.useState("right-0 top-full mt-2");
  const root = React.useRef<HTMLDivElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!mounted) {
    return <div className="h-9 w-9 animate-pulse rounded-full bg-muted" />;
  }

  const Current = OPTIONS.find((o) => o.value === theme)?.icon ?? Monitor;

  const toggle = () => {
    const rect = button.current!.getBoundingClientRect();
    const up = window.innerHeight - rect.bottom < 160;
    const fromLeft = rect.right < 160;
    setPlace(
      `${fromLeft ? "left-0" : "right-0"} ${up ? "bottom-full mb-2" : "top-full mt-2"}`,
    );
    setOpen((o) => !o);
  };

  return (
    <div ref={root} className="relative inline-block">
      <button
        ref={button}
        type="button"
        onClick={toggle}
        aria-label="Change theme"
        aria-expanded={open}
        className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-muted/50 text-foreground transition hover:scale-110 hover:bg-accent active:scale-90 active:bg-accent motion-reduce:transform-none"
      >
        <Current className="h-4 w-4" />
      </button>

      {open && (
        <div
          className={`absolute z-50 w-36 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg ${place}`}
        >
          {OPTIONS.map(({ value, icon: Icon, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={theme === value}
              onClick={() => {
                setTheme(value);
                setOpen(false);
                button.current?.focus();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition hover:bg-accent active:scale-95 active:bg-accent"
            >
              <Icon className="h-4 w-4" />
              {label}
              {theme === value && <Check className="ml-auto h-4 w-4" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
