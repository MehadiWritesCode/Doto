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
import { Plus, Trash2 } from "lucide-react";
import { useRoutine } from "@/lib/hooks/useRoutine";
import { RoutineForm } from "@/components/routine/RoutineForm";
import { DAY_NAMES, type RoutineSlot } from "@/lib/types/routine";

function formatTime(time: string) {
  const [h, m] = time.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m.toString().padStart(2, "0")} ${period}`;
}

// All sessions of one course (same subject + teacher) shown together
interface CourseGroup {
  key: string;
  subject: string;
  teacher: string | null;
  color: string | null;
  sessions: RoutineSlot[];
}

const byDayThenTime = (a: RoutineSlot, b: RoutineSlot) =>
  a.day_of_week - b.day_of_week || a.start_time.localeCompare(b.start_time);

export default function RoutinePage() {
  const { slots, loading, addSlot, deleteSlot } = useRoutine();
  const [showForm, setShowForm] = useState(false);

  const groups = useMemo(() => {
    const map = new Map<string, CourseGroup>();

    for (const slot of slots) {
      const key = `${slot.subject.trim().toLowerCase()}|${(slot.teacher ?? "")
        .trim()
        .toLowerCase()}`;
      const existing = map.get(key);
      if (existing) {
        existing.sessions.push(slot);
      } else {
        map.set(key, {
          key,
          subject: slot.subject,
          teacher: slot.teacher,
          color: slot.color,
          sessions: [slot],
        });
      }
    }

    const list = Array.from(map.values());
    list.forEach((g) => g.sessions.sort(byDayThenTime));
    // Courses ordered by their first session in the week
    return list.sort((a, b) => byDayThenTime(a.sessions[0], b.sessions[0]));
  }, [slots]);

  const subtitle =
    slots.length > 0
      ? `${groups.length} ${groups.length === 1 ? "course" : "courses"}, ${slots.length} weekly ${slots.length === 1 ? "session" : "sessions"}`
      : "Your weekly class schedule";

  return (
    <div className="mx-auto max-w-5xl p-4 md:p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            Class Routine
          </h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Add Class
        </button>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      ) : groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-16 text-center">
          <p className="text-sm text-muted-foreground">
            No classes added yet. Tap &ldquo;Add Class&rdquo; to build your
            routine.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[560px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left text-xs text-muted-foreground">
                <th className="px-5 py-3 font-medium">Course</th>
                <th className="px-3 py-3 font-medium">Day</th>
                <th className="px-3 py-3 font-medium">Room</th>
                <th className="px-3 py-3 font-medium">Time</th>
                <th className="w-12 px-3 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>

            {/* One <tbody> per course: strong line between courses, soft line between its sessions */}
            {groups.map((group) => (
              <tbody
                key={group.key}
                className="border-t border-border first-of-type:border-t-0"
              >
                {group.sessions.map((session, index) => (
                  <tr
                    key={session.id}
                    className={index > 0 ? "border-t border-border/50" : ""}
                  >
                    {index === 0 && (
                      <td
                        rowSpan={group.sessions.length}
                        className="px-5 py-3.5 align-middle"
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                            style={{
                              backgroundColor: group.color ?? "currentColor",
                            }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground">
                              {group.subject}
                            </p>
                            {group.teacher && (
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {group.teacher}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                    )}

                    <td className="px-3 py-3.5">
                      <span className="inline-block min-w-12 rounded-full bg-secondary px-2.5 py-1 text-center text-xs font-semibold text-secondary-foreground">
                        {DAY_NAMES[session.day_of_week]}
                      </span>
                    </td>

                    <td className="px-3 py-3.5 font-medium text-foreground">
                      {session.room || (
                        <span className="text-muted-foreground">&mdash;</span>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3.5 tabular-nums text-foreground">
                      {formatTime(session.start_time)} &ndash;{" "}
                      {formatTime(session.end_time)}
                    </td>

                    <td className="px-3 py-3.5 text-right">
                      <button
                        onClick={() => deleteSlot(session.id)}
                        className="rounded-md p-1.5 text-muted-foreground transition hover:bg-muted hover:text-destructive active:scale-95"
                        aria-label={`Delete ${group.subject} on ${DAY_NAMES[session.day_of_week]}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      )}

      {showForm && (
        <RoutineForm onSubmit={addSlot} onClose={() => setShowForm(false)} />
      )}
    </div>
  );
}
