"use client";

import { useState, useMemo } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useRoutine } from "@/lib/hooks/useRoutine";
import { RoutineForm } from "@/components/routine/RoutineForm";
import { DAY_NAMES } from "@/lib/types/routine";

function formatTime(time: string) {
  const [h, m] = time.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m.toString().padStart(2, "0")} ${period}`;
}

export default function RoutinePage() {
  const { slots, loading, addSlot, deleteSlot } = useRoutine();
  const [showForm, setShowForm] = useState(false);

  // Distinct time slots across all entries, sorted — these become the table rows
  const timeSlots = useMemo(() => {
    const unique = Array.from(
      new Set(slots.map((s) => `${s.start_time}-${s.end_time}`)),
    );
    return unique.sort();
  }, [slots]);

  const getSlotFor = (dayIndex: number, timeRange: string) => {
    return slots.find(
      (s) =>
        s.day_of_week === dayIndex &&
        `${s.start_time}-${s.end_time}` === timeRange,
    );
  };

  return (
    <div className="mx-auto max-w-5xl p-4 md:p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            Class Routine
          </h1>
          <p className="text-sm text-muted-foreground">
            Your weekly class schedule
          </p>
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
      ) : timeSlots.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-16 text-center">
          <p className="text-sm text-muted-foreground">
            No classes added yet. Tap &ldquo;Add Class&rdquo; to build your
            routine.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="sticky left-0 z-10 bg-muted/50 px-3 py-2.5 text-left font-medium text-muted-foreground">
                  Time
                </th>
                {DAY_NAMES.map((day) => (
                  <th
                    key={day}
                    className="px-3 py-2.5 text-center font-medium text-muted-foreground"
                  >
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {timeSlots.map((timeRange) => {
                const [start, end] = timeRange.split("-");
                return (
                  <tr
                    key={timeRange}
                    className="border-b border-border last:border-0"
                  >
                    <td className="sticky left-0 z-10 whitespace-nowrap bg-card px-3 py-2.5 text-xs text-muted-foreground">
                      {formatTime(start)}
                      <br />
                      {formatTime(end)}
                    </td>
                    {DAY_NAMES.map((_, dayIndex) => {
                      const slot = getSlotFor(dayIndex, timeRange);
                      return (
                        <td
                          key={dayIndex}
                          className="p-1.5 text-center align-top"
                        >
                          {slot ? (
                            <div
                              className="group relative rounded-lg p-2 text-left"
                              style={{
                                backgroundColor: `${slot.color}20`,
                                borderLeft: `3px solid ${slot.color}`,
                              }}
                            >
                              <p className="truncate text-xs font-medium text-foreground">
                                {slot.subject}
                              </p>
                              {slot.room && (
                                <p className="truncate text-[10px] text-muted-foreground">
                                  {slot.room}
                                </p>
                              )}
                              {slot.teacher && (
                                <p className="truncate text-[10px] text-muted-foreground">
                                  {slot.teacher}
                                </p>
                              )}
                              <button
                                onClick={() => deleteSlot(slot.id)}
                                className="absolute right-1 top-1 rounded-full p-0.5 text-muted-foreground opacity-0 transition group-hover:opacity-100 active:scale-95"
                                aria-label="Delete class"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          ) : (
                            <div className="h-full min-h-[3rem]" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <RoutineForm onSubmit={addSlot} onClose={() => setShowForm(false)} />
      )}
    </div>
  );
}
