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
  Plus,
  Trash2,
  CheckCheck,
  X,
  ListChecks,
  List,
  CalendarDays,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { useTasks } from "@/lib/hooks/useTasks";
import { SortableTaskItem } from "@/components/tasks/SortableTaskItem";
import { TaskForm } from "@/components/tasks/TaskForm";
import { CalendarView } from "@/components/tasks/CalendarView";

export function TaskList() {
  const {
    tasks,
    loading,
    error,
    addTask,
    toggleComplete,
    deleteTask,
    addSubtask,
    toggleSubtask,
    reorderTasks,
    bulkComplete,
    bulkDelete,
    addReminders,
  } = useTasks();

  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [view, setView] = useState<"list" | "calendar">("list");

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 }, // avoid accidental drags on tap
    }),
  );

  const filteredTasks = tasks.filter((task) => {
    if (filter === "active") return !task.completed;
    if (filter === "completed") return task.completed;
    return true;
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = filteredTasks.findIndex((t) => t.id === active.id);
    const newIndex = filteredTasks.findIndex((t) => t.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(filteredTasks, oldIndex, newIndex);

    // If a filter is active, the reordered list is only a subset of all
    // tasks — merge it back into the full task list before persisting.
    if (filter === "all") {
      reorderTasks(reordered);
    } else {
      const reorderedIds = new Set(reordered.map((t) => t.id));
      const untouched = tasks.filter((t) => !reorderedIds.has(t.id));
      const merged = [...reordered, ...untouched];
      reorderTasks(merged);
    }
  };

  const toggleSelect = (taskId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  };

  const exitSelectionMode = () => {
    setSelectionMode(false);
    setSelectedIds(new Set());
  };

  const handleBulkComplete = async () => {
    await bulkComplete(Array.from(selectedIds), true);
    exitSelectionMode();
  };

  const handleBulkDelete = async () => {
    if (!confirm(`Delete ${selectedIds.size} task(s)? This can't be undone.`))
      return;
    await bulkDelete(Array.from(selectedIds));
    exitSelectionMode();
  };

  return (
    <div className="mx-auto max-w-2xl px-3 pb-24 pt-4 sm:px-4 md:p-6">
      <div className="mb-4 flex items-center justify-between gap-3 md:mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Tasks</h1>
          <p className="text-sm text-muted-foreground">
            {tasks.filter((t) => !t.completed).length} remaining
          </p>
        </div>

        {selectionMode ? (
          <button
            onClick={exitSelectionMode}
            className="flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm md:h-10 font-medium text-foreground transition hover:bg-accent"
          >
            <X className="h-4 w-4" />
            Cancel
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectionMode(true)}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-border text-sm active:scale-95 md:h-10 md:w-10 font-medium text-foreground transition hover:bg-accent"
              aria-label="Select tasks"
            >
              <ListChecks className="h-4 w-4" />
            </button>
            <button
              onClick={() => setShowForm(true)}
              className="flex h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-primary px-4 text-sm active:scale-95 md:h-10 font-medium text-primary-foreground transition hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Add Task
            </button>
          </div>
        )}
      </div>

      {/* View toggle + Filter tabs */}
      {!selectionMode && (
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex flex-1 gap-1 rounded-full border border-border bg-muted/50 p-1 sm:flex-none">
            {(["all", "active", "completed"] as const).map((value) => (
              <button
                key={value}
                onClick={() => setFilter(value)}
                aria-pressed={filter === value}
                className={`h-9 flex-1 rounded-full px-2 text-xs font-medium capitalize transition active:scale-95 sm:flex-none sm:px-4 md:h-8 ${
                  filter === value
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {value}
              </button>
            ))}
          </div>

          <div className="inline-flex gap-1 rounded-full border border-border bg-muted/50 p-1">
            <button
              onClick={() => setView("list")}
              aria-label="List view"
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors md:h-8 md:w-8 ${
                view === "list"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              onClick={() => setView("calendar")}
              aria-label="Calendar view"
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors md:h-8 md:w-8 ${
                view === "calendar"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <CalendarDays className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {view === "calendar" ? (
        <CalendarView
          tasks={tasks}
          onToggleComplete={toggleComplete}
          onDelete={deleteTask}
          onAddSubtask={addSubtask}
          onToggleSubtask={toggleSubtask}
        />
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-12 text-center">
          <p className="text-sm text-muted-foreground">
            {filter === "completed"
              ? "No completed tasks yet."
              : "No tasks here. Add one to get started!"}
          </p>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={filteredTasks.map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-3">
              {filteredTasks.map((task) => (
                <SortableTaskItem
                  key={task.id}
                  task={task}
                  selected={selectedIds.has(task.id)}
                  selectionMode={selectionMode}
                  onToggleSelect={toggleSelect}
                  onToggleComplete={toggleComplete}
                  onDelete={deleteTask}
                  onAddSubtask={addSubtask}
                  onToggleSubtask={toggleSubtask}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {showForm && (
        <TaskForm
          onSubmit={addTask}
          onAddSubtask={addSubtask}
          onAddReminders={addReminders}
          onClose={() => setShowForm(false)}
        />
      )}

      {/* Bulk action bar — appears when in selection mode with items selected */}
      {selectionMode && selectedIds.size > 0 && (
        <div className="fixed inset-x-0 bottom-[4.5rem] z-[60] flex justify-center px-3 md:bottom-6">
          <div className="flex w-full max-w-md items-center justify-between gap-1 rounded-2xl border border-border bg-card px-3 py-2 shadow-lg md:w-auto md:justify-start md:gap-2">
            <span className="whitespace-nowrap text-sm font-medium text-foreground">
              {selectedIds.size} selected
            </span>
            <div className="mx-1 h-4 w-px bg-border" />
            <button
              onClick={handleBulkComplete}
              className="flex items-center gap-1.5 h-10 rounded-full px-3 text-sm text-foreground transition hover:bg-accent"
            >
              <CheckCheck className="h-4 w-4" />
              Complete
            </button>
            <button
              onClick={handleBulkDelete}
              className="flex items-center gap-1.5 h-10 rounded-full px-3 text-sm text-destructive transition hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
