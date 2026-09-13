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
