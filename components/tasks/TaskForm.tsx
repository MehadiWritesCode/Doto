"use client";

import { useState, useEffect, useMemo } from "react";
import { X, Sparkles } from "lucide-react";
import { format } from "date-fns";
import type { TaskFormValues, Priority, Recurrence } from "@/lib/types/task";
import { parseNaturalDate } from "@/lib/utils/parseNaturalDate";
import { DateTimePicker } from "@/components/ui/DateTimePicker";

interface TaskFormProps {
  onSubmit: (values: TaskFormValues) => Promise<unknown>;
  onClose: () => void;
}

export function TaskForm({ onSubmit, onClose }: TaskFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrence, setRecurrence] = useState<Recurrence>("daily");
  const [tagInput, setTagInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [dueDateTouchedManually, setDueDateTouchedManually] = useState(false);

  const parsed = useMemo(() => parseNaturalDate(title), [title]);

  useEffect(() => {
    if (parsed.date && !dueDateTouchedManually) {
      const localIso = format(parsed.date, "yyyy-MM-dd'T'HH:mm");
      setDueDate(localIso);
    }
  }, [parsed.date, dueDateTouchedManually]);

  // Lock body scroll while the form is open — prevents the page behind
  // the modal from scrolling on mobile while the keyboard is up.
  useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = parsed.matchedText ? parsed.cleanTitle : title.trim();
    if (!finalTitle) return;

    setSubmitting(true);

    const tagNames = tagInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    await onSubmit({
      title: finalTitle,
      description: description.trim() || undefined,
      dueDate: dueDate ? new Date(dueDate).toISOString() : null,
      priority,
      isRecurring,
      recurrence: isRecurring ? recurrence : null,
      tagNames,
    });

    setSubmitting(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm md:items-center"
      style={{ height: "100dvh" }}
    >
      <div className="flex max-h-[88dvh] w-full max-w-md flex-col rounded-t-2xl border border-border bg-card shadow-lg md:max-h-[85vh] md:rounded-2xl">
        {/* Header — stays fixed while form scrolls */}
        <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-semibold">New Task</h2>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-muted-foreground transition hover:bg-accent hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable form body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto px-6 py-4"
        >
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
              className="w-full rounded-lg border border-input bg-background px-3.5 py-3 text-base outline-none ring-ring focus:ring-2"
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

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional details..."
              rows={2}
              className="w-full resize-none rounded-lg border border-input bg-background px-3.5 py-3 text-base outline-none ring-ring focus:ring-2"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Due date
              {parsed.date && (
                <span className="ml-1 font-normal text-primary">
                  (auto-detected)
                </span>
              )}
            </label>
            <DateTimePicker
              value={dueDate}
              onChange={(newValue) => {
                setDueDate(newValue);
                setDueDateTouchedManually(true);
              }}
              placeholder="Pick date & time"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="w-full rounded-lg border border-input bg-background px-3.5 py-3 text-base outline-none ring-ring focus:ring-2"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="work, personal, urgent"
              className="w-full rounded-lg border border-input bg-background px-3.5 py-3 text-base outline-none ring-ring focus:ring-2"
            />
          </div>

          <div className="flex items-center gap-2 py-1">
            <input
              type="checkbox"
              id="recurring"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="h-5 w-5 shrink-0 rounded border-input"
            />
            <label htmlFor="recurring" className="text-sm text-foreground">
              Repeat this task
            </label>

            {isRecurring && (
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as Recurrence)}
                className="ml-auto rounded-lg border border-input bg-background px-2 py-1.5 text-sm outline-none"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            )}
          </div>
        </form>

        {/* Footer — stays fixed above the keyboard, always reachable */}
        <div className="shrink-0 border-t border-border px-6 py-4">
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={submitting || !title.trim()}
            className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Adding..." : "Add Task"}
          </button>
        </div>
      </div>
    </div>
  );
}
