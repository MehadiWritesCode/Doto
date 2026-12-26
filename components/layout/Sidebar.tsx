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
import { useEffect, useState } from "react";
import {
  ListTodo,
  NotebookPen,
  BarChart3,
  Settings,
  CheckSquare,
  CalendarClock,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const navItems = [
  { href: "/tasks", label: "Tasks", icon: ListTodo },
  { href: "/notes", label: "Notes", icon: NotebookPen },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/routine", label: "Routine", icon: CalendarClock },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const [choice, setChoice] = useState<boolean | null>(null);
  // Notes needs the width, so the sidebar starts collapsed there
  const collapsed = choice ?? pathname === "/notes";

  useEffect(() => {
    const saved = localStorage.getItem("sidebar-collapsed");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setChoice(saved === "1");
  }, []);

  const toggle = () => {
    setChoice(!collapsed);
    localStorage.setItem("sidebar-collapsed", collapsed ? "0" : "1");
  };

  return (
    <aside
      className={`hidden ${collapsed ? "w-20" : "w-56"} shrink-0 flex-col border-r border-border bg-card/50 md:flex`}
    >
      {/* Brand */}
      <div className="flex h-16 items-center justify-center gap-2 border-b border-border px-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <CheckSquare className="h-4 w-4" />
        </div>
        {!collapsed && (
          <span className="flex-1 text-lg font-semibold tracking-tight">
            Doto
          </span>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-1 space-y-2 px-2 py-4">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center rounded-xl font-medium transition-colors ${
                collapsed
                  ? "flex-col gap-1 px-1 py-2.5 text-[11px]"
                  : "gap-3 px-3 py-2.5 text-sm"
              } ${
                isActive
                  ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      <button
        onClick={toggle}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className={`mx-2 mb-2 flex items-center rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground ${
          collapsed
            ? "flex-col gap-1 py-2.5 text-[11px]"
            : "gap-3 px-3 py-2.5 text-sm"
        }`}
      >
        {collapsed ? (
          <PanelLeftOpen className="h-5 w-5" />
        ) : (
          <PanelLeftClose className="h-5 w-5" />
        )}
        {collapsed ? "Expand" : "Collapse"}
      </button>

      {/* Bottom section — theme toggle */}
      {!collapsed && (
        <div className="border-t border-border p-4">
          <ThemeToggle />
        </div>
      )}
    </aside>
  );
}
