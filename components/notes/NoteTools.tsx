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

import { useState, type PointerEvent } from "react";
import { Ban, Pipette } from "lucide-react";

const PRESETS = [
  "#fde68a",
  "#bbf7d0",
  "#bfdbfe",
  "#fbcfe8",
  "#ddd6fe",
  "#fed7aa",
];
const WHEEL = "conic-gradient(#f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)";

/** hue 0-360, saturation and brightness 0-1 */
function toHex(h: number, s: number, v: number) {
  const channel = (n: number) => {
    const k = (n + h / 60) % 6;
    const x = v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(x * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
}

/** Dark text on light colors, white text on dark ones */
export function textOn(background: string) {
  const [r, g, b] = [1, 3, 5].map((i) =>
    parseInt(background.slice(i, i + 2), 16),
  );
  return r * 0.299 + g * 0.587 + b * 0.114 > 140 ? "#111111" : "#ffffff";
}

export function ColorPicker({
  onPick,
  onClear,
}: {
  onPick: (color: string) => void;
  onClear: () => void;
}) {
  const [custom, setCustom] = useState(false);
  const [hsv, setHsv] = useState({ h: 48, s: 0.5, v: 1 });
  const [typed, setTyped] = useState<string | null>(null);
  const hex = toHex(hsv.h, hsv.s, hsv.v);
  const chosen = typed && /^#[0-9a-f]{6}$/i.test(typed) ? typed : hex;
  const angle = (hsv.h * Math.PI) / 180;

  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left - box.width / 2;
    const y = e.clientY - box.top - box.height / 2;
    const h = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
    const s = Math.min(1, Math.hypot(x, y) / (box.width / 2));
    setHsv((c) => ({ ...c, h, s }));
    setTyped(null);
  };

  return (
    <div
      className="space-y-3 px-4 py-2"
      role="group"
      aria-label="Highlight color"
    >
      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((c) => (
          <button
            key={c}
            aria-label={`Highlight ${c}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(c)}
            style={{ background: c }}
            className="h-7 w-7 rounded-full active:scale-90"
          />
        ))}
        <button
          aria-label="Custom color"
          aria-expanded={custom}
          onClick={() => setCustom(!custom)}
          title="Custom color"
          className={`flex h-7 w-7 items-center justify-center rounded-full border transition hover:bg-accent active:scale-90 ${custom ? "border-violet-500 bg-violet-500/15 text-violet-500" : "border-dashed border-muted-foreground text-muted-foreground"}`}
        >
          <Pipette className="h-3.5 w-3.5" />
        </button>
        <button
          aria-label="Remove highlight"
          onClick={onClear}
          className="rounded-full p-1 text-muted-foreground hover:bg-accent"
        >
          <Ban className="h-5 w-5" />
        </button>
      </div>

      {custom && (
        <div className="flex flex-wrap items-center gap-4">
          <div
            aria-label="Color wheel"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              fromPointer(e);
            }}
            onPointerMove={(e) => e.buttons === 1 && fromPointer(e)}
            style={{
              background: `radial-gradient(circle closest-side, #fff, transparent), ${WHEEL}`,
            }}
            className="relative h-36 w-36 shrink-0 cursor-crosshair touch-none rounded-full"
          >
            <div
              className="absolute inset-0 rounded-full bg-black"
              style={{ opacity: 1 - hsv.v }}
            />
            <span
              className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md"
              style={{
                left: `${50 + 50 * hsv.s * Math.sin(angle)}%`,
                top: `${50 - 50 * hsv.s * Math.cos(angle)}%`,
                background: hex,
              }}
            />
          </div>
          <div className="w-44 space-y-3">
            <label className="block text-xs text-muted-foreground">
              Brightness
              <input
                type="range"
                min={20}
                max={100}
                value={Math.round(hsv.v * 100)}
                onChange={(e) => {
                  setHsv({ ...hsv, v: Number(e.target.value) / 100 });
                  setTyped(null);
                }}
                className="w-full"
              />
            </label>
            <input
              value={typed ?? hex}
              onChange={(e) => setTyped(e.target.value)}
              maxLength={7}
              aria-label="Hex color code"
              className="w-full rounded-lg border border-border bg-background px-2 py-1.5 font-mono text-sm outline-none"
            />
            <button
              onClick={() => onPick(chosen.toLowerCase())}
              style={{ background: chosen, color: textOn(chosen) }}
              className="w-full rounded-lg border border-border py-1.5 text-sm font-medium active:scale-95"
            >
              Apply color
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const SIZE = 10;

export function TablePicker({
  onInsert,
}: {
  onInsert: (rows: number, cols: number) => void;
}) {
  const [hover, setHover] = useState({ rows: 3, cols: 3 });
  const [rows, setRows] = useState("3");
  const [cols, setCols] = useState("3");
  const clamp = (value: string, max: number) =>
    Math.min(max, Math.max(1, Math.floor(Number(value)) || 1));

  const numberBox = (
    label: string,
    value: string,
    set: (v: string) => void,
    max: number,
  ) => (
    <label className="flex items-center gap-2 text-xs text-muted-foreground">
      {label}
      <input
        type="number"
        min={1}
        max={max}
        value={value}
        onChange={(e) => set(e.target.value)}
        className="w-16 rounded-lg border border-border bg-background px-2 py-1 text-sm text-foreground"
      />
    </label>
  );

  return (
    <div className="flex flex-wrap items-start gap-4 px-4 py-3">
      <div>
        <div
          className="grid w-fit gap-1"
          style={{ gridTemplateColumns: `repeat(${SIZE}, 1rem)` }}
        >
          {Array.from({ length: SIZE * SIZE }, (_, i) => {
            const r = Math.floor(i / SIZE) + 1;
            const c = (i % SIZE) + 1;
            const on = r <= hover.rows && c <= hover.cols;
            return (
              <button
                key={i}
                aria-label={`${r} rows, ${c} columns`}
                onPointerEnter={() => setHover({ rows: r, cols: c })}
                onFocus={() => setHover({ rows: r, cols: c })}
                onClick={() => onInsert(r, c)}
                className={`h-4 w-4 rounded-sm border ${on ? "border-blue-500 bg-blue-500/30" : "border-border"}`}
              />
            );
          })}
        </div>
        <p className="mt-1 text-center text-xs text-muted-foreground">
          {hover.rows} × {hover.cols}
        </p>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-medium">Bigger table</p>
        {numberBox("Rows", rows, setRows, 50)}
        {numberBox("Cols", cols, setCols, 20)}
        <button
          onClick={() => onInsert(clamp(rows, 50), clamp(cols, 20))}
          className="w-full rounded-lg bg-primary py-1.5 text-sm font-medium text-primary-foreground"
        >
          Insert
        </button>
      </div>
    </div>
  );
}
