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

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type {
  Task,
  TaskWithRelations,
  TaskFormValues,
  Subtask,
  Tag,
} from "@/lib/types/task";

// Shape of a single row as returned by the nested select in fetchTasks()
interface TaskRow extends Task {
  subtasks: Subtask[] | null;
  task_tags: { tags: Tag | null }[] | null;
}

export function useTasks() {
  const [tasks, setTasks] = useState<TaskWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pendingDeletesRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  const supabase = createClient();

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("tasks")
      .select(
        `
        *,
        subtasks (*),
        task_tags ( tags (*) )
      `,
      )
      .order("position", { ascending: true })
      .order("created_at", { ascending: false })
      .returns<TaskRow[]>();

    if (error) {
      console.error("fetchTasks error:", error);
      setError(error.message);
      setLoading(false);
      return;
    }

    const normalized: TaskWithRelations[] = (data ?? []).map((row) => ({
      ...row,
      subtasks: row.subtasks ?? [],
      tags: (row.task_tags ?? [])
        .map((tt) => tt.tags)
        .filter((tag): tag is Tag => tag !== null),
    }));

    setTasks(normalized);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    let isMounted = true;

    const loadInitialTasks = async () => {
      if (isMounted) {
        await fetchTasks();
      }
    };

    loadInitialTasks();

    // Realtime sync — refetch when tasks or subtasks change from any device
    const channel = supabase
      .channel("tasks-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks" },
        () => {
          if (isMounted) fetchTasks();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "subtasks" },
        () => {
          if (isMounted) fetchTasks();
        },
      )
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addTask = useCallback(
    async (values: TaskFormValues) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("You must be signed in to add a task.");
        return null;
      }

      const { data: newTask, error: insertError } = await supabase
        .from("tasks")
        .insert({
          user_id: user.id,
          title: values.title,
          description: values.description || null,
          due_date: values.dueDate || null,
          priority: values.priority,
          is_recurring: values.isRecurring,
          recurrence: values.recurrence || null,
        })
        .select()
        .single();

      if (insertError) {
        console.error("addTask error:", insertError);
        setError(insertError.message);
        return null;
      }

      if (values.tagNames.length > 0 && newTask) {
        for (const name of values.tagNames) {
          const trimmed = name.trim();
          if (!trimmed) continue;

          const { data: existingTag } = await supabase
            .from("tags")
            .select("id")
            .eq("user_id", user.id)
            .eq("name", trimmed)
            .maybeSingle();

          let tagId = existingTag?.id;

          if (!tagId) {
            const { data: createdTag, error: tagError } = await supabase
              .from("tags")
              .insert({ user_id: user.id, name: trimmed })
              .select("id")
              .single();

            if (tagError) {
              console.error("tag create error:", tagError);
              continue;
            }
            tagId = createdTag.id;
          }

          await supabase
            .from("task_tags")
            .insert({ task_id: newTask.id, tag_id: tagId });
        }
      }

      await fetchTasks();
      return newTask;
    },
    [supabase, fetchTasks],
  );

  const updateTask = useCallback(
    async (taskId: string, updates: Partial<Task>) => {
      const { error: updateError } = await supabase
        .from("tasks")
        .update(updates)
        .eq("id", taskId);

      if (updateError) {
        console.error("updateTask error:", updateError);
        setError(updateError.message);
        return false;
      }

      await fetchTasks();
      return true;
    },
    [supabase, fetchTasks],
  );

  const toggleComplete = useCallback(
    async (task: Task) => {
      const nextCompleted = !task.completed;
      return updateTask(task.id, {
        completed: nextCompleted,
        completed_at: nextCompleted ? new Date().toISOString() : null,
      });
    },
    [updateTask],
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      const { error: deleteError } = await supabase
        .from("tasks")
        .delete()
        .eq("id", taskId);

      if (deleteError) {
        console.error("deleteTask error:", deleteError);
        setError(deleteError.message);
        return false;
      }

      await fetchTasks();
      return true;
    },
    [supabase, fetchTasks],
  );

  /**
   * Soft delete: removes the task from local UI immediately, but delays
   * the actual DB delete by `delayMs` so the user has time to undo.
   * Returns a function that cancels the pending delete (call it if the
   * user clicks "Undo").
   */
  const softDeleteTask = useCallback(
    (taskId: string, delayMs = 5000) => {
      // Optimistically hide it from the UI right away
      setTasks((prev) => prev.filter((t) => t.id !== taskId));

      const timeoutId = setTimeout(async () => {
        pendingDeletesRef.current.delete(taskId);
        await deleteTask(taskId);
      }, delayMs);

      pendingDeletesRef.current.set(taskId, timeoutId);

      const cancel = () => {
        const pending = pendingDeletesRef.current.get(taskId);
        if (pending) {
          clearTimeout(pending);
          pendingDeletesRef.current.delete(taskId);
        }
        // Task was never actually deleted from DB — just refetch to restore it in the UI
        fetchTasks();
      };

      return cancel;
    },
    [deleteTask, fetchTasks],
  );

  const addSubtask = useCallback(
    async (taskId: string, title: string) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return null;

      const { error: insertError } = await supabase.from("subtasks").insert({
        task_id: taskId,
        user_id: user.id,
        title,
      });

      if (insertError) {
        console.error("addSubtask error:", insertError);
        setError(insertError.message);
        return null;
      }

      await fetchTasks();
      return true;
    },
    [supabase, fetchTasks],
  );

  const toggleSubtask = useCallback(
    async (subtask: Subtask) => {
      const { error: updateError } = await supabase
        .from("subtasks")
        .update({ completed: !subtask.completed })
        .eq("id", subtask.id);

      if (updateError) {
        console.error("toggleSubtask error:", updateError);
        setError(updateError.message);
        return false;
      }

      await fetchTasks();
      return true;
    },
    [supabase, fetchTasks],
  );

  const deleteSubtask = useCallback(
    async (subtaskId: string) => {
      const { error: deleteError } = await supabase
        .from("subtasks")
        .delete()
        .eq("id", subtaskId);

      if (deleteError) {
        console.error("deleteSubtask error:", deleteError);
        setError(deleteError.message);
        return false;
      }

      await fetchTasks();
      return true;
    },
    [supabase, fetchTasks],
  );

  const reorderTasks = useCallback(
    async (reorderedTasks: TaskWithRelations[]) => {
      // Optimistic UI update first — feels instant while DB catches up
      setTasks(reorderedTasks);

      const updates = reorderedTasks.map((task, index) =>
        supabase.from("tasks").update({ position: index }).eq("id", task.id),
      );

      const results = await Promise.allSettled(updates);
      const failed = results.some((r) => r.status === "rejected");

      if (failed) {
        console.error("Some reorder updates failed");
        setError("Failed to save new order. Refreshing...");
        await fetchTasks();
      }
    },
    [supabase, fetchTasks],
  );

  const bulkComplete = useCallback(
    async (taskIds: string[], completed: boolean) => {
      const { error: updateError } = await supabase
        .from("tasks")
        .update({
          completed,
          completed_at: completed ? new Date().toISOString() : null,
        })
        .in("id", taskIds);

      if (updateError) {
        console.error("bulkComplete error:", updateError);
        setError(updateError.message);
        return false;
      }

      await fetchTasks();
      return true;
    },
    [supabase, fetchTasks],
  );

  const bulkDelete = useCallback(
    async (taskIds: string[]) => {
      const { error: deleteError } = await supabase
        .from("tasks")
        .delete()
        .in("id", taskIds);

      if (deleteError) {
        console.error("bulkDelete error:", deleteError);
        setError(deleteError.message);
        return false;
      }

      await fetchTasks();
      return true;
    },
    [supabase, fetchTasks],
  );

    const addReminders = useCallback(
    async (taskId: string, remindAtList: string[]) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || remindAtList.length === 0) return false;

      const rows = remindAtList.map((remindAt) => ({
        task_id: taskId,
        user_id: user.id,
        remind_at: remindAt,
      }));

      const { error: insertError } = await supabase
        .from("task_reminders")
        .insert(rows);

      if (insertError) {
        console.error("addReminders error:", insertError);
        return false;
      }

      return true;
    },
    [supabase]
  );

  return {
    tasks,
    loading,
    error,
    fetchTasks,
    addTask,
    updateTask,
    toggleComplete,
    deleteTask,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    reorderTasks,
    bulkComplete,
    bulkDelete,
    softDeleteTask,
    addReminders,
  };
}
