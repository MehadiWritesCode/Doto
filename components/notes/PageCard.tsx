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

import { format, isToday } from "date-fns";
import type { NotePageMeta } from "@/lib/types/note";

export function edited(iso?: string) {
  if (!iso) return "";
  const date = new Date(iso);
  return format(date, isToday(date) ? "h:mm a" : "d MMM");
}

/** Title, two lines of preview and the last edit time */
export function PageSummary({ page, extra }: { page: NotePageMeta; extra?: string }) {
  return (
    <span className="block min-w-0 flex-1">
      <span className="block truncate text-sm font-medium">{page.title || "Untitled page"}</span>
      <span className="line-clamp-2 min-h-8 text-xs text-muted-foreground">{page.content_text?.trim() || "Empty page"}</span>
      <span className="mt-1 block truncate text-[11px] text-muted-foreground">
        {[edited(page.updated_at), extra].filter(Boolean).join(", ")}
      </span>
    </span>
  );
}
