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

import { useState } from "react";
import { X } from "lucide-react";
import { DAY_NAMES, type RoutineFormValues } from "@/lib/types/routine";

interface RoutineFormProps {
  onSubmit: (values: RoutineFormValues) => Promise<boolean>;
  onClose: () => void;
}

const colorOptions = [
  "#6366f1",
  "#ef4444",
  "#22c55e",
  "#eab308",
  "#ec4899",
  "#06b6d4",
];

export function RoutineForm({ onSubmit, onClose }: RoutineFormProps) {
  const [selectedDays, setSelectedDays] = useState<Set<number>>(new Set());
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [subject, setSubject] = useState("");
  const [teacher, setTeacher] = useState("");
  const [room, setRoom] = useState("");
  const [color, setColor] = useState(colorOptions[0]);
  const [submitting, setSubmitting] = useState(false);

  const toggleDay = (index: number) => {
    setSelectedDays((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || selectedDays.size === 0) return;

    setSubmitting(true);

    await onSubmit({
      dayIndexes: Array.from(selectedDays),
      startTime,
      endTime,
      subject: subject.trim(),
      teacher: teacher.trim() || undefined,
      room: room.trim() || undefined,
      color,
    });

    setSubmitting(false);
    onClose();
  };

  const fieldClass =
    "w-full rounded-xl border border-input bg-background px-4 py-3 text-base text-foreground outline-none ring-ring transition focus:ring-2";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 backdrop-blur-sm md:items-center md:p-4"
      style={{ height: "100dvh" }}
    >
      <div className="flex h-[92dvh] w-full flex-col rounded-t-3xl bg-card shadow-2xl md:h-auto md:max-h-[85vh] md:max-w-lg md:rounded-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-lg font-semibold text-foreground">Add Class</h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition active:scale-95 active:bg-accent"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          id="routine-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
        >
          {/* Days */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Days
            </label>
            <div className="flex flex-wrap gap-2">
              {DAY_NAMES.map((day, index) => {
                const isSelected = selectedDays.has(index);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(index)}
                    className={`h-10 w-12 rounded-lg border text-sm font-medium transition active:scale-95 ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Subject */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Physics"
              required
              autoFocus
              className={fieldClass}
            />
          </div>

          {/* Time range */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">
                Start time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={fieldClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">
                End time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className={fieldClass}
              />
            </div>
          </div>

          {/* Teacher + Room */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">
                Teacher
              </label>
              <input
                type="text"
                value={teacher}
                onChange={(e) => setTeacher(e.target.value)}
                placeholder="Optional"
                className={fieldClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">
                Room
              </label>
              <input
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="Optional"
                className={fieldClass}
              />
            </div>
          </div>

          {/* Color */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Color
            </label>
            <div className="flex gap-2">
              {colorOptions.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-8 w-8 rounded-full transition active:scale-95 ${
                    color === c ? "ring-2 ring-offset-2 ring-offset-card" : ""
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>
        </form>

        <div
          className="shrink-0 border-t border-border bg-card px-5 pt-3"
          style={{
            paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 0.75rem)",
          }}
        >
          <button
            type="submit"
            form="routine-form"
            disabled={submitting || !subject.trim() || selectedDays.size === 0}
            className="w-full rounded-xl bg-primary px-4 py-3.5 text-sm font-semibold text-primary-foreground transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Adding..." : "Add Class"}
          </button>
        </div>
      </div>
    </div>
  );
}
