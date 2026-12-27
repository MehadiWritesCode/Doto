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

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ListTodo,
  NotebookPen,
  BarChart3,
  Settings,
  CalendarClock,
} from "lucide-react";

const navItems = [
  { href: "/tasks", label: "Tasks", icon: ListTodo },
  { href: "/notes", label: "Notes", icon: NotebookPen },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/routine", label: "Routine", icon: CalendarClock },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 flex border-t border-border bg-card/95 backdrop-blur-sm md:hidden">
      {navItems.map(({ href, label, icon: Icon }) => {
        // exact match OR nested route যেমন /tasks/123
        const isActive = pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            className={`group relative flex flex-1 touch-manipulation select-none flex-col items-center gap-1 py-2.5 text-xs font-medium transition [-webkit-tap-highlight-color:transparent] active:bg-primary/10 active:text-primary ${
              isActive ? "text-primary" : "text-muted-foreground"
            }`}
          >
            {/* active tab এর উপরে ছোট bar */}
            {isActive && (
              <span className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />
            )}
            <Icon
              className={`h-5 w-5 transition-transform duration-150 group-active:scale-75 ${
                isActive ? "scale-110" : ""
              }`}
              strokeWidth={isActive ? 2.5 : 2}
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
