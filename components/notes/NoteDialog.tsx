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

import { useEffect, useRef, useState } from "react";
import { Check, Pencil, Trash2 } from "lucide-react";

export const NOTE_COLORS = ["#6366f1", "#ef4444", "#22c55e", "#eab308", "#ec4899", "#06b6d4"];

export interface DialogConfig {
  title: string;
  message?: string;
  confirmLabel: string;
  danger?: boolean;
  /** Present: show a text field with this starting value */
  value?: string;
  /** Present: show the color picker with this color selected */
  color?: string;
  onConfirm: (value: string, color: string) => void;
}

export function NoteDialog({ config, onClose }: { config: DialogConfig; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(config.value ?? "");
  const [color, setColor] = useState(config.color ?? NOTE_COLORS[0]);
  const hasInput = config.value !== undefined;
  const Icon = config.danger ? Trash2 : Pencil;

  // showModal gives focus trapping and Escape to close
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    inputRef.current?.select();
  }, []);

  const submit = () => {
    if (hasInput && !value.trim()) return;
    config.onConfirm(value.trim(), color);
    onClose();
  };

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="space-y-4 p-5">
        <div className="flex items-center gap-3">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${config.danger ? "bg-destructive/15 text-red-500" : "bg-muted"}`}>
            <Icon className="h-4 w-4" />
          </span>
          <h2 className="font-semibold">{config.title}</h2>
        </div>
        {config.message && <p className="text-sm text-muted-foreground">{config.message}</p>}
        {hasInput && (
          <input
            ref={inputRef}
            value={value}
            maxLength={80}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              // isComposing: don't submit while a Bangla keyboard is mid-word
              if (e.key === "Enter" && !e.nativeEvent.isComposing) submit();
            }}
            placeholder="Name"
            aria-label="Name"
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        )}
        {config.color !== undefined && (
          <div className="flex gap-2" role="group" aria-label="Cover color">
            {NOTE_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                aria-label={`Color ${c}`}
                aria-pressed={c === color}
                style={{ background: c }}
                className="flex h-8 w-8 items-center justify-center rounded-full text-white transition active:scale-90"
              >
                {c === color && <Check className="h-4 w-4" />}
              </button>
            ))}
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="rounded-xl px-4 py-2 text-sm font-medium hover:bg-muted">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={hasInput && !value.trim()}
            className={`rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-40 ${config.danger ? "bg-red-600 text-white" : "bg-primary text-primary-foreground"}`}
          >
            {config.confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
