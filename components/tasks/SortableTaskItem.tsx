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

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { TaskItem } from "@/components/tasks/TaskItem";
import type { TaskWithRelations } from "@/lib/types/task";

interface SortableTaskItemProps {
  task: TaskWithRelations;
  selected: boolean;
  selectionMode: boolean;
  onToggleSelect: (taskId: string) => void;
  onToggleComplete: (task: TaskWithRelations) => void;
  onDelete: (taskId: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (subtask: TaskWithRelations["subtasks"][number]) => void;
}

export function SortableTaskItem({
  task,
  selected,
  selectionMode,
  onToggleSelect,
  ...itemProps
}: SortableTaskItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-start gap-0.5 md:gap-1"
    >
      {selectionMode ? (
        <button
          type="button"
          onClick={() => onToggleSelect(task.id)}
          className={`mr-1.5 mt-4 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-colors active:scale-90 ${
            selected
              ? "border-primary bg-primary active:bg-primary/80"
              : "border-muted-foreground/40 active:border-primary active:bg-primary/10"
          }`}
          aria-label={selected ? "Deselect task" : "Select task"}
        >
          {selected && (
            <svg
              className="h-3 w-3 text-primary-foreground"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
            >
              <path d="M5 13l4 4L19 7" />
            </svg>
          )}
        </button>
      ) : (
        <button
          {...attributes}
          {...listeners}
          type="button"
          className="mt-2 shrink-0 cursor-grab touch-none rounded px-0.5 py-3 md:mt-3 text-muted-foreground/40 transition hover:text-muted-foreground active:scale-90 active:cursor-grabbing active:text-primary active:bg-accent"
          aria-label="Drag to reorder"
        >
          <GripVertical className="h-4 w-4" />
        </button>
      )}

      <div className="min-w-0 flex-1">
        <TaskItem task={task} {...itemProps} />
      </div>
    </div>
  );
}
