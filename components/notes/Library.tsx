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

import { useEffect, useState, type ReactNode } from "react";
import { MoreHorizontal, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Menu, menuItem } from "@/components/notes/Menu";
import { PageSummary } from "@/components/notes/PageCard";
import type { Notebook, NoteSection, NotePageMeta } from "@/lib/types/note";

interface Props {
  notebooks: Notebook[];
  sections: NoteSection[];
  search: (term: string) => Promise<NotePageMeta[]>;
  onOpen: (id: string) => void;
  onOpenPage: (page: NotePageMeta) => void;
  onNew: () => void;
  onEdit: (book: Notebook) => void;
  onDelete: (book: Notebook) => void;
  error: ReactNode;
}

export function Library(props: Props) {
  const { search, notebooks, sections } = props;
  const [term, setTerm] = useState("");
  const [found, setFound] = useState<{ term: string; pages: NotePageMeta[] } | null>(null);
  const query = term.trim();

  // With no search term this returns the most recently edited pages
  useEffect(() => {
    let stale = false;
    const t = setTimeout(async () => {
      const pages = await search(query);
      if (!stale) setFound({ term: query, pages });
    }, 300);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [query, search]);

  const pages = found?.term === query ? found.pages.slice(0, query ? 30 : 4) : null;
  const where = (page: NotePageMeta) => {
    const s = sections.find((x) => x.id === page.section_id);
    return notebooks.find((b) => b.id === s?.notebook_id)?.title;
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl space-y-8 p-4 pb-28 md:p-8 md:pt-14">
        {props.error}
        <header className="flex flex-wrap items-center gap-3">
          <h1 className="mr-auto text-2xl font-semibold tracking-tight">Notes</h1>
          <label className="order-last flex w-full items-center gap-2 rounded-full bg-muted px-4 py-2.5 focus-within:ring-2 focus-within:ring-ring sm:order-none sm:w-72">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search all notes"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          <button onClick={props.onNew} className="flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground active:scale-95">
            <Plus className="h-4 w-4" /> New notebook
          </button>
        </header>

        {!query && (
          <section>
            <h2 className="mb-3 text-sm font-medium text-muted-foreground">Notebooks</h2>
            {!notebooks.length && (
              <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                No notebooks yet. Make one for a subject or a project.
              </p>
            )}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {notebooks.map((b) => (
                <div key={b.id} className="group relative">
                  <button onClick={() => props.onOpen(b.id)} className="block w-full text-left">
                    <span
                      className="relative block aspect-[3/4] overflow-hidden rounded-l-md rounded-r-2xl shadow-md transition group-hover:-translate-y-1 group-hover:shadow-xl"
                      style={{ background: b.color }}
                    >
                      <span className="absolute inset-y-0 left-0 w-3 bg-black/20" />
                      <span className="absolute inset-x-6 top-6 line-clamp-3 rounded-md bg-white/90 px-2 py-2 text-center text-sm font-semibold text-neutral-900">
                        {b.title}
                      </span>
                    </span>
                    <span className="mt-2 block text-xs text-muted-foreground">
                      {sections.filter((s) => s.notebook_id === b.id).length} section(s)
                    </span>
                  </button>
                  <Menu
                    label={`Options for ${b.title}`}
                    className="absolute right-2 bottom-8 rounded-full bg-black/30 p-1.5 text-white focus:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                    trigger={<MoreHorizontal className="h-4 w-4" />}
                  >
                    {(close) => (
                      <>
                        <button className={menuItem} onClick={() => { close(); props.onEdit(b); }}>
                          <Pencil className="h-4 w-4" /> Edit
                        </button>
                        <button className={`${menuItem} text-red-500`} onClick={() => { close(); props.onDelete(b); }}>
                          <Trash2 className="h-4 w-4" /> Delete
                        </button>
                      </>
                    )}
                  </Menu>
                </div>
              ))}
            </div>
          </section>
        )}

        {(query || !!pages?.length) && (
          <section>
            <h2 className="mb-3 text-sm font-medium text-muted-foreground">{query ? "Search results" : "Recent pages"}</h2>
            {!pages ? (
              <p className="text-sm text-muted-foreground">Searching...</p>
            ) : !pages.length ? (
              <p className="text-sm text-muted-foreground">No pages found.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {pages.map((p) => (
                  <button key={p.id} onClick={() => props.onOpenPage(p)} className="rounded-2xl border border-border bg-card p-4 text-left transition hover:border-muted-foreground">
                    <PageSummary page={p} extra={where(p)} />
                  </button>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
