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

export type RoutineSlot = Database["public"]["Tables"]["class_routine"]["Row"];
export type RoutineSlotInsert =
  Database["public"]["Tables"]["class_routine"]["Insert"];

export const DAY_NAMES = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

export const DAY_NAMES_FULL = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export interface RoutineFormValues {
  dayIndexes: number[]; // multiple days can share the same class entry
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  subject: string;
  teacher?: string;
  room?: string;
  color: string;
}
