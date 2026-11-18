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

import { useState, useMemo } from "react";
import { DayPicker } from "react-day-picker";
import { format, isSameDay, startOfDay } from "date-fns";
import { CalendarDays } from "lucide-react";
import type { TaskWithRelations } from "@/lib/types/task";
import { TaskItem } from "@/components/tasks/TaskItem";
import "react-day-picker/style.css";

interface CalendarViewProps {
  tasks: TaskWithRelations[];
  onToggleComplete: (task: TaskWithRelations) => void;
  onDelete: (taskId: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (subtask: TaskWithRelations["subtasks"][number]) => void;
}

export function CalendarView({
  tasks,
  onToggleComplete,
  onDelete,
  onAddSubtask,
  onToggleSubtask,
}: CalendarViewProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(
    startOfDay(new Date()),
  );

  // Only tasks that actually have a due_date can appear on the calendar
  const tasksWithDueDate = useMemo(
    () => tasks.filter((t) => t.due_date !== null),
    [tasks],
  );

  // Dates that have at least one task — used to render dot markers
  const datesWithTasks = useMemo(
    () => tasksWithDueDate.map((t) => new Date(t.due_date!)),
    [tasksWithDueDate],
  );

  const tasksForSelectedDay = useMemo(
    () =>
      tasksWithDueDate.filter((t) =>
        isSameDay(new Date(t.due_date!), selectedDate),
      ),
    [tasksWithDueDate, selectedDate],
  );

  const handleSelect = (date: Date | undefined) => {
    if (date) setSelectedDate(startOfDay(date));
  };

  return (
    <div>
      <div className="rounded-xl border border-border bg-card p-3 md:p-4">
        <DayPicker
          mode="single"
          selected={selectedDate}
          onSelect={handleSelect}
          modifiers={{ hasTasks: datesWithTasks }}
          modifiersClassNames={{ hasTasks: "has-tasks-dot" }}
          classNames={{
            months: "flex flex-col",
            month: "space-y-3 w-full",
            month_caption:
              "flex justify-center pt-1 relative items-center text-sm font-medium text-foreground",
            nav: "flex items-center justify-between absolute inset-x-0 top-0",
            button_previous:
              "h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition",
            button_next:
              "h-7 w-7 flex items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition",
            month_grid: "w-full border-collapse",
            weekdays: "flex",
            weekday:
              "text-muted-foreground flex-1 font-normal text-[0.75rem] text-center",
            week: "flex w-full mt-1",
            day: "flex-1 text-center text-sm p-0 relative aspect-square",
            day_button:
              "h-full w-full rounded-md font-normal text-foreground hover:bg-accent transition flex items-center justify-center relative",
            selected:
              "[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary [&>button]:hover:opacity-90",
            today: "[&>button]:border [&>button]:border-primary/50",
            outside: "text-muted-foreground opacity-40",
            disabled: "text-muted-foreground opacity-30",
          }}
        />

        {/* Dot marker styling for days with tasks — injected globally for this component */}
        <style jsx global>{`
          .has-tasks-dot > button::after {
            content: "";
            position: absolute;
            bottom: 4px;
            left: 50%;
            transform: translateX(-50%);
            width: 4px;
            height: 4px;
            border-radius: 9999px;
            background-color: hsl(var(--primary));
          }
          .has-tasks-dot[data-selected="true"] > button::after {
            background-color: hsl(var(--primary-foreground));
          }
        `}</style>
      </div>

      {/* Tasks for the selected day */}
      <div className="mt-4">
        <div className="mb-3 flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-medium text-foreground">
            {isSameDay(selectedDate, new Date())
              ? "Today"
              : format(selectedDate, "EEEE, MMM d")}
          </h2>
          <span className="text-xs text-muted-foreground">
            ({tasksForSelectedDay.length})
          </span>
        </div>

        {tasksForSelectedDay.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border py-10 text-center">
            <p className="text-sm text-muted-foreground">
              No tasks due on this day.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {tasksForSelectedDay.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggleComplete={onToggleComplete}
                onDelete={onDelete}
                onAddSubtask={onAddSubtask}
                onToggleSubtask={onToggleSubtask}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
