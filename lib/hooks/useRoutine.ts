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

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { RoutineSlot, RoutineFormValues } from "@/lib/types/routine";

export function useRoutine() {
  const [slots, setSlots] = useState<RoutineSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = createClient();

  const fetchSlots = useCallback(async () => {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("class_routine")
      .select("*")
      .order("start_time", { ascending: true });

    if (error) {
      console.error("fetchSlots error:", error);
      setError(error.message);
      setLoading(false);
      return;
    }

    setSlots(data ?? []);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchSlots();

    const channel = supabase
      .channel("routine-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "class_routine" },
        () => fetchSlots()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addSlot = useCallback(
    async (values: RoutineFormValues) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("You must be signed in to add a class.");
        return false;
      }

      // One row per selected day — lets the same class repeat across days
      const rows = values.dayIndexes.map((dayIndex) => ({
        user_id: user.id,
        day_of_week: dayIndex,
        start_time: values.startTime,
        end_time: values.endTime,
        subject: values.subject,
        teacher: values.teacher || null,
        room: values.room || null,
        color: values.color,
      }));

      const { error: insertError } = await supabase
        .from("class_routine")
        .insert(rows);

      if (insertError) {
        console.error("addSlot error:", insertError);
        setError(insertError.message);
        return false;
      }

      await fetchSlots();
      return true;
    },
    [supabase, fetchSlots]
  );

  const deleteSlot = useCallback(
    async (slotId: string) => {
      const { error: deleteError } = await supabase
        .from("class_routine")
        .delete()
        .eq("id", slotId);

      if (deleteError) {
        console.error("deleteSlot error:", deleteError);
        setError(deleteError.message);
        return false;
      }

      await fetchSlots();
      return true;
    },
    [supabase, fetchSlots]
  );

  return { slots, loading, error, fetchSlots, addSlot, deleteSlot };
}
