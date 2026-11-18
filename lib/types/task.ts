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

import type { Database } from "@/types/database.types";

// ---- Row types (as stored in DB) ----
export type Task = Database["public"]["Tables"]["tasks"]["Row"];
export type Subtask = Database["public"]["Tables"]["subtasks"]["Row"];
export type Tag = Database["public"]["Tables"]["tags"]["Row"];
export type TaskTag = Database["public"]["Tables"]["task_tags"]["Row"];
export type PushSubscription =
  Database["public"]["Tables"]["push_subscriptions"]["Row"];

// ---- Insert types (for creating new rows) ----
export type TaskInsert = Database["public"]["Tables"]["tasks"]["Insert"];
export type SubtaskInsert = Database["public"]["Tables"]["subtasks"]["Insert"];
export type TagInsert = Database["public"]["Tables"]["tags"]["Insert"];

// ---- Update types (for editing existing rows) ----
export type TaskUpdate = Database["public"]["Tables"]["tasks"]["Update"];
export type SubtaskUpdate = Database["public"]["Tables"]["subtasks"]["Update"];

// ---- Derived / composite types used in the UI ----

export type Priority = "low" | "medium" | "high";
export type Recurrence = "daily" | "weekly" | "monthly";

/**
 * A task with its subtasks and tags joined in — this is the shape
 * returned by our main task-fetching query (see useTasks.ts), not
 * a raw DB row.
 */
export interface TaskWithRelations extends Task {
  subtasks: Subtask[];
  tags: Tag[];
}

/**
 * Shape used by the TaskForm component when creating/editing a task.
 * Kept separate from TaskInsert because the form works with tag names
 * (strings) before they're resolved to tag IDs.
 */
export interface TaskFormValues {
  title: string;
  description?: string;
  dueDate?: string | null;
  priority: Priority;
  isRecurring: boolean;
  recurrence?: Recurrence | null;
  tagNames: string[];
}

/**
 * Filter state used by TaskFilters component.
 */
export interface TaskFilters {
  status: "all" | "active" | "completed";
  priority: Priority | "all";
  tagId: string | "all";
  search: string;
}

export type TaskReminder = Database["public"]["Tables"]["task_reminders"]["Row"];
export type TaskReminderInsert = Database["public"]["Tables"]["task_reminders"]["Insert"];
