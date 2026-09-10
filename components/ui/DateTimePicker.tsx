"use client";

import { useState, useRef, useEffect } from "react";
import { DayPicker } from "react-day-picker";
import { Calendar, Clock, X } from "lucide-react";
import { format } from "date-fns";
import "react-day-picker/style.css";

interface DateTimePickerProps {
  value: string; // "yyyy-MM-dd'T'HH:mm" or ""
  onChange: (value: string) => void;
  placeholder?: string;
}

export function DateTimePicker({
  value,
  onChange,
  placeholder = "Pick a date & time",
}: DateTimePickerProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedDate = value ? new Date(value) : undefined;
  const [timeInput, setTimeInput] = useState(
    selectedDate ? format(selectedDate, "HH:mm") : "09:00",
  );

  // Close popover on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Keep local time input in sync if value changes externally (e.g. smart date parsing)
  useEffect(() => {
    if (selectedDate) {
      setTimeInput(format(selectedDate, "HH:mm"));
    }
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const commitDate = (date: Date, time: string) => {
    const [hours, minutes] = time.split(":").map(Number);
    const combined = new Date(date);
    combined.setHours(hours || 0, minutes || 0, 0, 0);
    const iso = format(combined, "yyyy-MM-dd'T'HH:mm");
    onChange(iso);
  };

  const handleDaySelect = (date: Date | undefined) => {
    if (!date) return;
    commitDate(date, timeInput);
  };

  const handleTimeChange = (newTime: string) => {
    setTimeInput(newTime);
    if (selectedDate) {
      commitDate(selectedDate, newTime);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("");
    setOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 text-left text-sm outline-none ring-ring transition focus:ring-2"
      >
        <Calendar className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span
          className={
            selectedDate
              ? "flex-1 text-foreground"
              : "flex-1 text-muted-foreground"
          }
        >
          {selectedDate
            ? format(selectedDate, "MMM d, yyyy 'at' h:mm a")
            : placeholder}
        </span>
        {selectedDate && (
          <span
            role="button"
            onClick={handleClear}
            className="shrink-0 rounded-full p-0.5 text-muted-foreground transition hover:bg-accent hover:text-foreground"
            aria-label="Clear date"
          >
            <X className="h-3.5 w-3.5" />
          </span>
        )}
      </button>

      {open && (
        <div className="absolute z-50 mt-2 w-[300px] rounded-xl border border-border bg-popover p-3 shadow-lg">
          <DayPicker
            mode="single"
            selected={selectedDate}
            onSelect={handleDaySelect}
            autoFocus
            classNames={{
              months: "flex flex-col",
              month: "space-y-3",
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
                "text-muted-foreground w-9 font-normal text-[0.75rem] text-center",
              week: "flex w-full mt-1",
              day: "h-9 w-9 text-center text-sm p-0 relative",
              day_button:
                "h-9 w-9 rounded-md font-normal text-foreground hover:bg-accent transition flex items-center justify-center",
              selected:
                "[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary [&>button]:hover:opacity-90",
              today: "[&>button]:border [&>button]:border-primary/50",
              outside: "text-muted-foreground opacity-40",
              disabled: "text-muted-foreground opacity-30",
            }}
          />

          <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
            <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              type="time"
              value={timeInput}
              onChange={(e) => handleTimeChange(e.target.value)}
              className="flex-1 rounded-md border border-input bg-background px-2 py-1.5 text-sm outline-none ring-ring focus:ring-2"
            />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition hover:opacity-90"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
