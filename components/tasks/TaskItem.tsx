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
import {
  Check,
  Trash2,
  ChevronDown,
  ChevronUp,
  Plus,
  Circle,
} from "lucide-react";
import type { TaskWithRelations } from "@/lib/types/task";
import { format, isPast } from "date-fns";

interface TaskItemProps {
  task: TaskWithRelations;
  onToggleComplete: (task: TaskWithRelations) => void;
  onDelete: (taskId: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (subtask: TaskWithRelations["subtasks"][number]) => void;
}

const priorityStyles: Record<string, string> = {
  low: "bg-secondary text-secondary-foreground",
  medium: "bg-yellow-500/15 text-yellow-600 dark:text-yellow-400",
  high: "bg-destructive/15 text-destructive",
};

export function TaskItem({
  task,
  onToggleComplete,
  onDelete,
  onAddSubtask,
  onToggleSubtask,
}: TaskItemProps) {
  const [expanded, setExpanded] = useState(false);
  const [subtaskInput, setSubtaskInput] = useState("");
  const [showFull, setShowFull] = useState(false);

  const overdue =
    task.due_date && !task.completed && isPast(new Date(task.due_date));

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subtaskInput.trim()) return;
    onAddSubtask(task.id, subtaskInput.trim());
    setSubtaskInput("");
  };

  return (
    <div className="rounded-xl border border-border bg-card p-3 md:p-4 transition-shadow hover:shadow-sm">
      <div className="flex items-start gap-2.5 md:gap-3">
        <button
          onClick={() => onToggleComplete(task)}
          aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
          className={`relative mt-0.5 flex h-6 w-6 shrink-0 after:absolute after:-inset-2 md:h-5 md:w-5 items-center justify-center rounded-full border-2 transition-colors active:scale-90 ${
            task.completed
              ? "border-primary bg-primary text-primary-foreground active:bg-primary/80"
              : "border-muted-foreground/40 hover:border-primary active:border-primary active:bg-primary/10"
          }`}
        >
          {task.completed && <Check className="h-3 w-3" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p
              className={`min-w-0 break-words text-sm font-medium leading-6 ${
                task.completed
                  ? "text-muted-foreground line-through"
                  : "text-foreground"
              }`}
            >
              {task.title}
            </p>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium capitalize ${priorityStyles[task.priority]}`}
            >
              {task.priority}
            </span>
          </div>

          {/* Tap to read the whole description; the arrow opens it too */}
          {task.description && (
            <p
              role="button"
              tabIndex={0}
              aria-expanded={showFull || expanded}
              onClick={() => setShowFull((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                e.stopPropagation();
                setShowFull((prev) => !prev);
              }}
              className={`mt-1 cursor-pointer whitespace-pre-wrap break-words text-xs text-muted-foreground ${showFull || expanded ? "" : "line-clamp-2"}`}
            >
              {task.description}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2">
            {task.due_date && (
              <span
                className={`text-xs ${overdue ? "font-medium text-destructive" : "text-muted-foreground"}`}
              >
                {format(new Date(task.due_date), "MMM d, h:mm a")}
              </span>
            )}
            {task.tags.map((tag) => (
              <span
                key={tag.id}
                className="rounded-full bg-accent px-2 py-0.5 text-[10px] text-accent-foreground"
              >
                {tag.name}
              </span>
            ))}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={() => setExpanded((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground active:scale-90 active:bg-accent active:text-foreground"
            aria-label="Toggle subtasks"
            aria-expanded={expanded}
          >
            {expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>
          <button
            onClick={() => onDelete(task.id)}
            className="hidden h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition md:flex hover:bg-destructive/10 hover:text-destructive active:scale-90 active:bg-destructive/10 active:text-destructive"
            aria-label="Delete task"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 space-y-2 md:ml-8 border-t border-border pt-3">
          {task.subtasks.map((subtask) => (
            <button
              key={subtask.id}
              onClick={() => onToggleSubtask(subtask)}
              className="flex w-full items-center gap-2 rounded-lg px-1.5 py-2 text-left md:py-1 text-sm transition active:scale-[0.98] active:bg-accent"
            >
              {subtask.completed ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
              ) : (
                <Circle className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              )}
              <span
                className={
                  subtask.completed
                    ? "text-muted-foreground line-through"
                    : "text-foreground"
                }
              >
                {subtask.title}
              </span>
            </button>
          ))}

          <form onSubmit={handleAddSubtask} className="flex items-center gap-2">
            <Plus className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={subtaskInput}
              onChange={(e) => setSubtaskInput(e.target.value)}
              placeholder="Add subtask..."
              className="min-w-0 flex-1 border-none bg-transparent py-2 text-base md:py-1 md:text-sm outline-none placeholder:text-muted-foreground"
            />
          </form>

          {/* On phones delete lives here, away from accidental taps */}
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-destructive/10 text-sm font-medium text-destructive active:scale-[0.98] md:hidden"
          >
            <Trash2 className="h-4 w-4" />
            Delete task
          </button>
        </div>
      )}
    </div>
  );
}
