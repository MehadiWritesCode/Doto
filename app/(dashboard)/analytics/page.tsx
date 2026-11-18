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

import { useAnalytics } from "@/lib/hooks/useAnalytics";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Flame, CheckCircle2, ListTodo, TrendingUp } from "lucide-react";

export default function AnalyticsPage() {
  const { data, loading } = useAnalytics();

  if (loading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-semibold text-foreground">Analytics</h1>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
        <div className="mt-4 h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  const summaryCards = [
    {
      label: "Total Tasks",
      value: data.totalTasks,
      icon: ListTodo,
      color: "text-blue-500 bg-blue-500/10",
    },
    {
      label: "Completed",
      value: data.completedTasks,
      icon: CheckCircle2,
      color: "text-green-500 bg-green-500/10",
    },
    {
      label: "Completion Rate",
      value: `${data.completionRate}%`,
      icon: TrendingUp,
      color: "text-purple-500 bg-purple-500/10",
    },
    {
      label: "Current Streak",
      value: `${data.currentStreak} day${data.currentStreak === 1 ? "" : "s"}`,
      icon: Flame,
      color: "text-orange-500 bg-orange-500/10",
    },
  ];

  const hasAnyTasks = data.totalTasks > 0;
  const priorityTotal =
    data.priorityBreakdown.low +
    data.priorityBreakdown.medium +
    data.priorityBreakdown.high;

  return (
    <div className="p-4 md:p-6">
      <h1 className="text-2xl font-semibold text-foreground">Analytics</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Your productivity at a glance
      </p>

      {/* Summary cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {summaryCards.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-xl border border-border bg-card p-4"
          >
            <div
              className={`mb-2 flex h-9 w-9 items-center justify-center rounded-full ${color}`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <p className="text-xl font-semibold text-foreground">{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      {!hasAnyTasks ? (
        <div className="mt-6 rounded-xl border border-dashed border-border py-16 text-center">
          <p className="text-sm text-muted-foreground">
            No tasks yet — add some tasks to see your analytics here.
          </p>
        </div>
      ) : (
        <>
          {/* Weekly completion chart */}
          <div className="mt-6 rounded-xl border border-border bg-card p-4 md:p-5">
            <h2 className="mb-4 text-sm font-medium text-foreground">
              Tasks completed — last 7 days
            </h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.weeklyCompletions}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="hsl(var(--border))"
                />
                <XAxis
                  dataKey="date"
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  axisLine={{ stroke: "hsl(var(--border))" }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={24}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                  labelStyle={{ color: "hsl(var(--popover-foreground))" }}
                  cursor={{ fill: "hsl(var(--accent))" }}
                />
                <Bar
                  dataKey="completed"
                  fill="hsl(var(--primary))"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Priority breakdown */}
          <div className="mt-4 rounded-xl border border-border bg-card p-4 md:p-5">
            <h2 className="mb-4 text-sm font-medium text-foreground">
              Priority breakdown
            </h2>
            <div className="space-y-3">
              {(
                [
                  { key: "high", label: "High", color: "bg-destructive" },
                  { key: "medium", label: "Medium", color: "bg-yellow-500" },
                  {
                    key: "low",
                    label: "Low",
                    color: "bg-secondary-foreground/40",
                  },
                ] as const
              ).map(({ key, label, color }) => {
                const count = data.priorityBreakdown[key];
                const percent =
                  priorityTotal === 0
                    ? 0
                    : Math.round((count / priorityTotal) * 100);
                return (
                  <div key={key}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-foreground">{label}</span>
                      <span className="text-muted-foreground">
                        {count} task{count === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full ${color} transition-all`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
