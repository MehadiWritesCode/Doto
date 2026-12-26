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

type Tables = Database["public"]["Tables"];

export type Notebook = Tables["notebooks"]["Row"];
export type NoteSection = Tables["note_sections"]["Row"];
export type NotePage = Tables["note_pages"]["Row"];
export type NotePageMeta = Pick<
  NotePage,
  "id" | "section_id" | "title" | "pinned" | "content_text" | "updated_at"
>;
export type Paper = "ruled" | "grid" | "plain";
