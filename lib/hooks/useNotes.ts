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

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Notebook, NoteSection, NotePageMeta, Paper } from "@/lib/types/note";

const META = "id,section_id,title,pinned,content_text,updated_at";

export function useNotes() {
  const supabase = useMemo(() => createClient(), []);
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [sections, setSections] = useState<NoteSection[]>([]);
  const [pageList, setPageList] = useState<NotePageMeta[]>([]);
  const [notebookId, setNotebookId] = useState<string | null>(null);
  const [sectionId, setSectionId] = useState<string | null>(null);
  const [pageId, setPageId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [n, s] = await Promise.all([
        supabase.from("notebooks").select("*").order("created_at"),
        supabase.from("note_sections").select("*").order("created_at"),
      ]);
      if (n.error || s.error) setError((n.error ?? s.error)!.message);
      else {
        setNotebooks(n.data);
        setSections(s.data);
        const first = n.data[0]?.id ?? null;
        setNotebookId(first);
        setSectionId(s.data.find((x) => x.notebook_id === first)?.id ?? null);
      }
      setLoading(false);
    })();
  }, [supabase]);

  useEffect(() => {
    if (!sectionId) return;
    let stale = false;
    (async () => {
      const { data, error } = await supabase
        .from("note_pages")
        .select(META)
        .eq("section_id", sectionId)
        .order("created_at");
      if (stale) return;
      if (error) setError(error.message);
      else setPageList(data);
    })();
    return () => {
      stale = true;
    };
  }, [sectionId, supabase]);

  // Pinned pages first; also hides the previous section's pages while loading
  const pages = pageList
    .filter((p) => p.section_id === sectionId)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  const selectNotebook = (id: string) => {
    setNotebookId(id);
    setSectionId(sections.find((s) => s.notebook_id === id)?.id ?? null);
    setPageId(null);
  };

  const selectSection = (id: string) => {
    setSectionId(id);
    setPageId(null);
  };

  const openPage = (p: NotePageMeta) => {
    const s = sections.find((x) => x.id === p.section_id);
    if (!s) return;
    setNotebookId(s.notebook_id);
    setSectionId(s.id);
    setPageId(p.id);
  };

  const addNotebook = async (title: string, color: string) => {
    setError(null);
    const n = await supabase.from("notebooks").insert({ title, color }).select().single();
    if (n.error) return setError(n.error.message);
    setNotebooks((l) => [...l, n.data]);
    setNotebookId(n.data.id);
    setSectionId(null);
    setPageId(null);
    await addSection("General", n.data.id);
  };

  const addSection = async (title: string, parent = notebookId) => {
    if (!parent) return;
    const { data, error } = await supabase
      .from("note_sections")
      .insert({ title, notebook_id: parent })
      .select()
      .single();
    if (error) return setError(error.message);
    setSections((l) => [...l, data]);
    selectSection(data.id);
  };

  const addPage = async () => {
    if (!sectionId) return;
    const { data, error } = await supabase
      .from("note_pages")
      .insert({ section_id: sectionId })
      .select(META)
      .single();
    if (error) return setError(error.message);
    setPageList((l) => [...l, data]);
    setPageId(data.id);
  };

  const rename = async (kind: "notebooks" | "note_sections", id: string, title: string) => {
    const { error } = await supabase.from(kind).update({ title }).eq("id", id);
    if (error) return setError(error.message);
    const apply = <T extends { id: string; title: string }>(l: T[]) =>
      l.map((x) => (x.id === id ? { ...x, title } : x));
    if (kind === "notebooks") setNotebooks(apply);
    else setSections(apply);
  };

  const setColor = async (id: string, color: string) => {
    const { error } = await supabase.from("notebooks").update({ color }).eq("id", id);
    if (error) return setError(error.message);
    setNotebooks((l) => l.map((n) => (n.id === id ? { ...n, color } : n)));
  };

  const setPaper = async (paper: Paper) => {
    if (!notebookId) return;
    const { error } = await supabase.from("notebooks").update({ paper }).eq("id", notebookId);
    if (error) return setError(error.message);
    setNotebooks((l) => l.map((n) => (n.id === notebookId ? { ...n, paper } : n)));
  };

  // Children are removed by "on delete cascade" in the database
  const remove = async (kind: "notebooks" | "note_sections" | "note_pages", id: string) => {
    const { error } = await supabase.from(kind).delete().eq("id", id);
    if (error) return setError(error.message);
    if (kind === "notebooks") {
      const rest = notebooks.filter((n) => n.id !== id);
      setNotebooks(rest);
      setSections((l) => l.filter((s) => s.notebook_id !== id));
      const next = rest[0]?.id ?? null;
      setNotebookId(next);
      setSectionId(sections.find((s) => s.notebook_id === next)?.id ?? null);
      setPageId(null);
    } else if (kind === "note_sections") {
      setSections((l) => l.filter((s) => s.id !== id));
      selectSection(sections.find((s) => s.notebook_id === notebookId && s.id !== id)?.id ?? "");
    } else {
      setPageList((l) => l.filter((p) => p.id !== id));
      setPageId((open) => (open === id ? null : open));
    }
  };

  const updateMeta = useCallback((meta: NotePageMeta) => {
    setPageList((l) => l.map((p) => (p.id === meta.id ? meta : p)));
  }, []);

  const search = useCallback(
    async (term: string) => {
      const safe = term.replace(/[\\%_]/g, "\\$&");
      const { data, error } = await supabase
        .from("note_pages")
        .select(META)
        .ilike("search_text", `%${safe}%`)
        .order("updated_at", { ascending: false })
        .limit(30);
      if (error) setError(error.message);
      return data ?? [];
    },
    [supabase],
  );

  return {
    notebooks, sections, pages, notebookId, sectionId, pageId, loading, error,
    selectNotebook, selectSection, setPageId, openPage,
    addNotebook, addSection, addPage, rename, remove, setPaper, setColor, updateMeta, search,
  };
}
