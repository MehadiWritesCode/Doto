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

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { format, subDays, startOfDay, isSameDay } from "date-fns";
import type { Task } from "@/lib/types/task";

interface DayCompletion {
  date: string; // "Mon", "Tue", etc.
  completed: number;
}

interface AnalyticsData {
  totalTasks: number;
  completedTasks: number;
  completionRate: number;
  currentStreak: number;
  priorityBreakdown: { low: number; medium: number; high: number };
  weeklyCompletions: DayCompletion[];
}

const EMPTY_ANALYTICS: AnalyticsData = {
  totalTasks: 0,
  completedTasks: 0,
  completionRate: 0,
  currentStreak: 0,
  priorityBreakdown: { low: 0, medium: 0, high: 0 },
  weeklyCompletions: [],
};

export function useAnalytics() {
  const [data, setData] = useState<AnalyticsData>(EMPTY_ANALYTICS);
  const [loading, setLoading] = useState(true);

  const supabase = createClient();

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setLoading(false);
      return;
    }

    const { data: tasks, error } = await supabase
      .from("tasks")
      .select("id, completed, completed_at, priority, created_at")
      .eq("user_id", user.id)
      .returns<
        Pick<
          Task,
          "id" | "completed" | "completed_at" | "priority" | "created_at"
        >[]
      >();

    if (error || !tasks) {
      console.error("useAnalytics fetch error:", error);
      setLoading(false);
      return;
    }

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.completed).length;
    const completionRate =
      totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    const priorityBreakdown = tasks.reduce(
      (acc, t) => {
        acc[t.priority as "low" | "medium" | "high"] =
          (acc[t.priority as "low" | "medium" | "high"] || 0) + 1;
        return acc;
      },
      { low: 0, medium: 0, high: 0 },
    );

    // Last 7 days completion counts
    const today = startOfDay(new Date());
    const weeklyCompletions: DayCompletion[] = Array.from({ length: 7 })
      .map((_, i) => subDays(today, 6 - i))
      .map((day) => {
        const count = tasks.filter(
          (t) => t.completed_at && isSameDay(new Date(t.completed_at), day),
        ).length;
        return { date: format(day, "EEE"), completed: count };
      });

    // Current streak: consecutive days (ending today) with at least 1 completed task
    let currentStreak = 0;
    for (let i = 0; i < 365; i++) {
      const day = subDays(today, i);
      const hasCompletion = tasks.some(
        (t) => t.completed_at && isSameDay(new Date(t.completed_at), day),
      );
      if (hasCompletion) {
        currentStreak++;
      } else if (i === 0) {
        // No completion today yet — don't break the streak, just don't count today
        continue;
      } else {
        break;
      }
    }

    setData({
      totalTasks,
      completedTasks,
      completionRate,
      currentStreak,
      priorityBreakdown,
      weeklyCompletions,
    });
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return { data, loading, refetch: fetchAnalytics };
}
