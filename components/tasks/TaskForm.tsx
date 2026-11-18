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

import { useState, useEffect, useMemo } from "react";
import { X, Sparkles, Wand2, Loader2, Check } from "lucide-react";
import { format } from "date-fns";
import type { TaskFormValues, Priority, Recurrence } from "@/lib/types/task";
import { parseNaturalDate } from "@/lib/utils/parseNaturalDate";
import { DateTimePicker } from "@/components/ui/DateTimePicker";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Bell, Plus, Trash2 } from "lucide-react";

interface TaskFormProps {
  onSubmit: (values: TaskFormValues) => Promise<{ id: string } | null>;
  onAddSubtask?: (taskId: string, title: string) => Promise<unknown>;
  onClose: () => void;
  onAddReminders?: (taskId: string, remindAtList: string[]) => Promise<unknown>;
}

const priorityOptions = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const recurrenceOptions = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export function TaskForm({
  onSubmit,
  onAddSubtask,
  onClose,
  onAddReminders,
}: TaskFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrence, setRecurrence] = useState<Recurrence>("daily");
  const [tagInput, setTagInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [dueDateTouchedManually, setDueDateTouchedManually] = useState(false);

  const [aiSubtasks, setAiSubtasks] = useState<string[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [selectedAiSubtasks, setSelectedAiSubtasks] = useState<Set<number>>(
    new Set(),
  );
  const [reminders, setReminders] = useState<string[]>([]);

  const parsed = useMemo(() => parseNaturalDate(title), [title]);

  useEffect(() => {
    if (parsed.date && !dueDateTouchedManually) {
      const localIso = format(parsed.date, "yyyy-MM-dd'T'HH:mm");
      setDueDate(localIso);
    }
  }, [parsed.date, dueDateTouchedManually]);

  useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, []);

  const handleAiBreakdown = async () => {
    if (!title.trim()) return;

    setAiLoading(true);
    setAiError(null);
    setAiSubtasks([]);

    try {
      const res = await fetch("/api/ai/breakdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: parsed.matchedText ? parsed.cleanTitle : title,
          description,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate subtasks");
      }

      setAiSubtasks(data.subtasks);
      setSelectedAiSubtasks(
        new Set(data.subtasks.map((_: string, i: number) => i)),
      );
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setAiLoading(false);
    }
  };

  const toggleAiSubtask = (index: number) => {
    setSelectedAiSubtasks((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = parsed.matchedText ? parsed.cleanTitle : title.trim();
    if (!finalTitle) return;

    setSubmitting(true);

    const tagNames = tagInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const newTask = await onSubmit({
      title: finalTitle,
      description: description.trim() || undefined,
      dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      priority,
      isRecurring,
      recurrence: isRecurring ? recurrence : null,
      tagNames,
    });

    if (newTask && onAddSubtask && selectedAiSubtasks.size > 0) {
      const chosenSubtasks = aiSubtasks.filter((_, i) =>
        selectedAiSubtasks.has(i),
      );
      for (const subtaskTitle of chosenSubtasks) {
        await onAddSubtask(newTask.id, subtaskTitle);
      }
    }
    if (newTask && onAddReminders) {
      const validReminders = reminders.filter((r) => r !== "");
      if (validReminders.length > 0) {
        await onAddReminders(
          newTask.id,
          validReminders.map((r) => new Date(r).toISOString()),
        );
      }
    }

    setSubmitting(false);
    onClose();
  };

  const addReminderSlot = () => {
    setReminders((prev) => [...prev, ""]);
  };

  const updateReminder = (index: number, value: string) => {
    setReminders((prev) => prev.map((r, i) => (i === index ? value : r)));
  };

  const removeReminder = (index: number) => {
    setReminders((prev) => prev.filter((_, i) => i !== index));
  };

  // Quick presets — only usable when a due date is set
  const addPresetReminder = (offsetMinutes: number) => {
    if (!dueDate) return;
    const due = new Date(dueDate);
    const remindTime = new Date(due.getTime() - offsetMinutes * 60000);
    const iso = format(remindTime, "yyyy-MM-dd'T'HH:mm");
    setReminders((prev) => [...prev, iso]);
  };

  const fieldClass =
    "w-full rounded-xl border border-input bg-background px-4 py-3.5 text-base text-foreground outline-none ring-ring transition focus:ring-2";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 backdrop-blur-sm md:items-center md:p-4"
      style={{ height: "100dvh" }}
    >
      <div className="flex h-[92dvh] w-full flex-col rounded-t-3xl bg-card shadow-2xl md:h-auto md:max-h-[85vh] md:max-w-lg md:rounded-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-lg font-semibold text-foreground">New Task</h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground active:scale-90 active:bg-accent"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <form
          id="task-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
        >
          {/* Title */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Try: Call mom tomorrow 5pm"
              required
              autoFocus
              className={fieldClass}
            />

            {parsed.date && parsed.matchedText && (
              <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-primary/10 px-3 py-2 text-xs text-primary">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  Detected:{" "}
                  <strong>
                    {format(parsed.date, "MMM d, yyyy 'at' h:mm a")}
                  </strong>
                  {" — title will be saved as "}
                  <strong>&ldquo;{parsed.cleanTitle}&rdquo;</strong>
                </span>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional details..."
              rows={2}
              className={`${fieldClass} resize-none`}
            />
          </div>

          {/* Due date */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Due date
              {parsed.date && (
                <span className="ml-1 font-normal text-primary">
                  (auto-detected)
                </span>
              )}
            </label>
            <div className={`${fieldClass} py-2`}>
              <DateTimePicker
                value={dueDate}
                onChange={(newValue) => {
                  setDueDate(newValue);
                  setDueDateTouchedManually(true);
                }}
                placeholder="Pick date & time"
                align="left"
              />
            </div>
          </div>

          {/* Custom Reminders */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">
                Reminders
              </label>
              <button
                type="button"
                onClick={addReminderSlot}
                className="flex items-center gap-1 text-xs font-medium text-primary transition active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            {dueDate && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => addPresetReminder(60)}
                  className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground transition active:scale-95 active:bg-accent"
                >
                  1 hr before
                </button>
                <button
                  type="button"
                  onClick={() => addPresetReminder(24 * 60)}
                  className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground transition active:scale-95 active:bg-accent"
                >
                  1 day before
                </button>
                <button
                  type="button"
                  onClick={() => addPresetReminder(2 * 24 * 60)}
                  className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground transition active:scale-95 active:bg-accent"
                >
                  2 days before
                </button>
              </div>
            )}

            {reminders.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No reminders set. Tap &ldquo;Add&rdquo; for a custom time, or
                use a preset above.
              </p>
            ) : (
              <div className="space-y-2">
                {reminders.map((reminder, index) => (
                  <div
                    key={index}
                    className={`${fieldClass} flex items-center gap-2 py-2`}
                  >
                    <Bell className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="flex-1">
                      <DateTimePicker
                        value={reminder}
                        onChange={(v) => updateReminder(index, v)}
                        placeholder="Pick reminder time"
                        align="left"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeReminder(index)}
                      className="shrink-0 rounded-full p-1 text-muted-foreground transition active:scale-95 active:bg-destructive/10 active:text-destructive"
                      aria-label="Remove reminder"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Priority + Repeat side by side */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">
                Priority
              </label>
              <div
                className={`${fieldClass} flex items-center justify-between py-2`}
              >
                <CustomSelect
                  value={priority}
                  onChange={(v) => setPriority(v as Priority)}
                  options={priorityOptions}
                  fullWidth
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">
                Repeat
              </label>
              <div
                className={`${fieldClass} flex items-center justify-between py-2`}
              >
                {isRecurring ? (
                  <CustomSelect
                    value={recurrence}
                    onChange={(v) => setRecurrence(v as Recurrence)}
                    options={recurrenceOptions}
                    fullWidth
                  />
                ) : (
                  <span className="text-sm text-muted-foreground">Off</span>
                )}
                <button
                  type="button"
                  role="switch"
                  aria-checked={isRecurring}
                  onClick={() => setIsRecurring((prev) => !prev)}
                  className={`relative h-5 w-9 shrink-0 rounded-full transition-colors active:scale-95 ${
                    isRecurring ? "bg-primary" : "bg-muted-foreground/25"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                      isRecurring ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="work, personal, urgent"
              className={fieldClass}
            />
          </div>

          {/* AI Task Breakdown */}
          <div className="rounded-xl border border-dashed border-border p-3">
            <button
              type="button"
              onClick={handleAiBreakdown}
              disabled={aiLoading || !title.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-3 text-sm font-medium text-accent-foreground transition hover:opacity-90 active:scale-[0.98] active:opacity-80 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Breaking down task...
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" />
                  Suggest subtasks with AI
                </>
              )}
            </button>

            {aiError && (
              <p className="mt-2 text-xs text-destructive">{aiError}</p>
            )}

            {aiSubtasks.length > 0 && (
              <div className="mt-3 space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  Tap to include in your task:
                </p>
                {aiSubtasks.map((subtask, index) => {
                  const isSelected = selectedAiSubtasks.has(index);
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => toggleAiSubtask(index)}
                      className={`flex w-full items-center gap-2 rounded-lg border px-3.5 py-2.5 text-left text-sm transition active:scale-[0.98] ${
                        isSelected
                          ? "border-primary/30 bg-primary/10 text-foreground active:bg-primary/20"
                          : "border-border bg-background text-muted-foreground active:bg-accent"
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-muted-foreground/40"
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </span>
                      {subtask}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </form>

        {/* Footer */}
        <div
          className="shrink-0 border-t border-border bg-card px-5 pt-3"
          style={{
            paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 0.75rem)",
          }}
        >
          <button
            type="submit"
            form="task-form"
            disabled={submitting || !title.trim()}
            className="w-full rounded-xl bg-primary px-4 py-3.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 active:scale-[0.98] active:opacity-80 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100"
          >
            {submitting ? "Adding..." : "Add Task"}
          </button>
        </div>
      </div>
    </div>
  );
}
