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

import { useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  FileText,
  MoreHorizontal,
  NotebookPen,
  PanelLeft,
  Pencil,
  Pin,
  Plus,
  Trash2,
} from "lucide-react";
import { useNotes } from "@/lib/hooks/useNotes";
import { NoteEditor, renamePage } from "@/components/notes/NoteEditor";
import { Library } from "@/components/notes/Library";
import { PageSummary } from "@/components/notes/PageCard";
import { Menu, menuItem } from "@/components/notes/Menu";
import {
  NoteDialog,
  NOTE_COLORS,
  type DialogConfig,
} from "@/components/notes/NoteDialog";
import type { Notebook, NotePageMeta, Paper } from "@/lib/types/note";

const PAPERS: { id: Paper; label: string }[] = [
  { id: "ruled", label: "Ruled" },
  { id: "grid", label: "Grid" },
  { id: "plain", label: "Plain" },
];

export default function NotesPage() {
  const n = useNotes();
  const [inBook, setInBook] = useState(false);
  const [showList, setShowList] = useState(true);
  const [editing, setEditing] = useState<{ id: string; title: string } | null>(
    null,
  );
  const cancelled = useRef(false);

  const finishRename = (p: NotePageMeta) => {
    if (!editing) return;
    const title = editing.title.trim();
    setEditing(null);
    if (cancelled.current || title === p.title) return;
    renamePage(p.id, title);
    n.updateMeta({ ...p, title });
  };

  const [dialog, setDialog] = useState<DialogConfig | null>(null);

  const notebook = n.notebooks.find((x) => x.id === n.notebookId);
  const sections = n.sections.filter((s) => s.notebook_id === n.notebookId);
  const section = sections.find((s) => s.id === n.sectionId);

  const newNotebook = () =>
    setDialog({
      title: "New notebook",
      confirmLabel: "Create",
      value: "",
      color: NOTE_COLORS[n.notebooks.length % NOTE_COLORS.length],
      onConfirm: (title, color) => {
        n.addNotebook(title, color);
        setInBook(true);
      },
    });

  const newSection = () =>
    setDialog({
      title: "New section",
      confirmLabel: "Create",
      value: "",
      onConfirm: (t) => n.addSection(t),
    });

  const editNotebook = (book: Notebook) =>
    setDialog({
      title: "Edit notebook",
      confirmLabel: "Save",
      value: book.title,
      color: book.color,
      onConfirm: (title, color) => {
        n.rename("notebooks", book.id, title);
        n.setColor(book.id, color);
      },
    });

  const renameSection = (id: string, title: string) =>
    setDialog({
      title: "Rename section",
      confirmLabel: "Save",
      value: title,
      onConfirm: (t) => n.rename("note_sections", id, t),
    });

  const confirmDelete = (
    name: string,
    message: string,
    onConfirm: () => void,
  ) =>
    setDialog({
      title: `Delete "${name}"?`,
      message,
      confirmLabel: "Delete",
      danger: true,
      onConfirm,
    });

  const deleteNotebook = (book: Notebook) =>
    confirmDelete(
      book.title,
      "All its sections and pages will be deleted. This cannot be undone.",
      () => {
        n.remove("notebooks", book.id);
        setInBook(false);
      },
    );

  const startRename = (p: NotePageMeta) => {
    cancelled.current = false;
    setEditing({ id: p.id, title: p.title });
  };

  const error = n.error && (
    <p role="alert" className="text-sm text-destructive">
      {n.error}
    </p>
  );
  const icon = "rounded-full p-1.5 text-muted-foreground hover:bg-accent";

  if (n.loading)
    return <p className="p-6 text-sm text-muted-foreground">Loading...</p>;

  return (
    <>
      {!inBook || !notebook ? (
        <Library
          notebooks={n.notebooks}
          sections={n.sections}
          search={n.search}
          error={error}
          onOpen={(id) => {
            n.selectNotebook(id);
            setInBook(true);
          }}
          onOpenPage={(p) => {
            n.openPage(p);
            setInBook(true);
          }}
          onNew={newNotebook}
          onEdit={editNotebook}
          onDelete={deleteNotebook}
        />
      ) : (
        <div className="flex h-full flex-col">
          <header className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-2 md:h-12 md:py-0 md:pr-16">
            <button
              onClick={() => {
                n.setPageId(null);
                setInBook(false);
              }}
              className="flex items-center gap-1 rounded-full py-1.5 pr-3 pl-1 text-sm text-muted-foreground hover:bg-accent"
            >
              <ChevronLeft className="h-4 w-4" /> Library
            </button>
            <button
              onClick={() => setShowList(!showList)}
              aria-label={showList ? "Hide page list" : "Show page list"}
              title={showList ? "Hide page list" : "Show page list"}
              aria-pressed={!showList}
              className={`hidden md:block ${icon}`}
            >
              <PanelLeft className="h-4 w-4" />
            </button>
            <span
              className="h-5 w-4 shrink-0 rounded-sm"
              style={{ background: notebook.color }}
            />
            <h1 className="min-w-0 truncate font-semibold">{notebook.title}</h1>
            <Menu
              label="Notebook options"
              className={icon}
              trigger={<MoreHorizontal className="h-4 w-4" />}
            >
              {(close) => (
                <>
                  <div
                    className="flex gap-1 rounded-lg bg-muted p-1"
                    role="group"
                    aria-label="Default style for pages"
                  >
                    {PAPERS.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => n.setPaper(p.id)}
                        aria-pressed={notebook.paper === p.id}
                        className={`flex-1 rounded-md py-1 text-xs ${notebook.paper === p.id ? "bg-background font-medium shadow-sm" : "text-muted-foreground"}`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <button
                    className={menuItem}
                    onClick={() => {
                      close();
                      editNotebook(notebook);
                    }}
                  >
                    <Pencil className="h-4 w-4" /> Edit notebook
                  </button>
                  <button
                    className={`${menuItem} text-red-500`}
                    onClick={() => {
                      close();
                      deleteNotebook(notebook);
                    }}
                  >
                    <Trash2 className="h-4 w-4" /> Delete notebook
                  </button>
                </>
              )}
            </Menu>
            <div className="ml-auto">{error}</div>
          </header>

          <div className="flex min-h-0 flex-1">
            {/* Section picker and its pages. Can be hidden on desktop for more writing room */}
            <div
              className={`${n.pageId ? "hidden" : "flex"} ${showList ? "md:flex" : "md:hidden"} min-h-0 w-full shrink-0 flex-col md:w-64 md:border-r md:border-border bg-card/50`}
            >
              <div className="flex items-center gap-1 px-3 pt-3">
                <Menu
                  label="Choose section"
                  width={232}
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-border bg-background px-3 py-2.5 text-left text-sm font-semibold hover:bg-accent"
                  trigger={
                    <>
                      <span
                        className="h-4 w-1 shrink-0 rounded-full"
                        style={{ background: notebook.color }}
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {section?.title ?? "No section"}
                      </span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </>
                  }
                >
                  {(close) => (
                    <>
                      {sections.map((s) => (
                        <button
                          key={s.id}
                          className={menuItem}
                          onClick={() => {
                            close();
                            n.selectSection(s.id);
                          }}
                        >
                          <span className="flex-1 truncate">{s.title}</span>
                          {s.id === n.sectionId && (
                            <Check className="h-4 w-4" />
                          )}
                        </button>
                      ))}
                      <div className="my-1 border-t border-border" />
                      <button
                        className={menuItem}
                        onClick={() => {
                          close();
                          newSection();
                        }}
                      >
                        <Plus className="h-4 w-4" /> New section
                      </button>
                    </>
                  )}
                </Menu>
                {section && (
                  <Menu
                    label="Section options"
                    className={icon}
                    trigger={<MoreHorizontal className="h-4 w-4" />}
                  >
                    {(close) => (
                      <>
                        <button
                          className={menuItem}
                          onClick={() => {
                            close();
                            renameSection(section.id, section.title);
                          }}
                        >
                          <Pencil className="h-4 w-4" /> Rename section
                        </button>
                        <button
                          className={`${menuItem} text-red-500`}
                          onClick={() => {
                            close();
                            confirmDelete(
                              section.title,
                              "All pages inside it will be deleted. This cannot be undone.",
                              () => n.remove("note_sections", section.id),
                            );
                          }}
                        >
                          <Trash2 className="h-4 w-4" /> Delete section
                        </button>
                      </>
                    )}
                  </Menu>
                )}
              </div>

              <div className="flex min-h-0 flex-1 flex-col">
                <div className="p-3 pb-2">
                  <button
                    onClick={n.addPage}
                    disabled={!section}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 active:scale-[0.98] disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" /> New page
                  </button>
                </div>
                {n.pages.length > 0 && (
                  <p className="flex justify-between px-4 py-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Pages <span>{n.pages.length}</span>
                  </p>
                )}
                <div className="min-h-0 flex-1 overflow-y-auto pb-24 md:pb-2">
                  {section && !n.pages.length && (
                    <p className="p-4 text-center text-sm text-muted-foreground">
                      No pages in this section.
                    </p>
                  )}
                  {n.pages.map((p) =>
                    editing?.id === p.id ? (
                      <input
                        key={p.id}
                        autoFocus
                        value={editing.title}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) =>
                          setEditing({ id: p.id, title: e.target.value })
                        }
                        onBlur={() => finishRename(p)}
                        onKeyDown={(e) => {
                          if (e.nativeEvent.isComposing) return;
                          if (e.key === "Escape") cancelled.current = true;
                          if (e.key === "Enter" || e.key === "Escape")
                            e.currentTarget.blur();
                        }}
                        placeholder="Untitled page"
                        aria-label="Page name"
                        className="m-2 w-[calc(100%-1rem)] rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                      />
                    ) : (
                      <div
                        key={p.id}
                        className={`group relative mx-3 mb-2 flex rounded-xl border transition-colors ${p.id === n.pageId ? "border-indigo-500/50 bg-indigo-500/15" : "border-border bg-background hover:bg-accent/60"}`}
                      >
                        <button
                          onClick={() => n.setPageId(p.id)}
                          onDoubleClick={() => startRename(p)}
                          title="Double-click to rename"
                          className="flex min-w-0 flex-1 items-start gap-2.5 px-3 py-2.5 text-left"
                        >
                          <FileText
                            className={`mt-0.5 h-4 w-4 shrink-0 ${p.id === n.pageId ? "text-indigo-500" : "text-muted-foreground"}`}
                          />
                          <PageSummary page={p} />
                        </button>
                        {p.pinned && (
                          <Pin className="absolute right-3 bottom-3 h-3 w-3 fill-current text-muted-foreground" />
                        )}
                        <Menu
                          label={`Options for ${p.title || "Untitled page"}`}
                          className="absolute top-2 right-2 rounded-full bg-background p-1 text-muted-foreground shadow-sm focus:opacity-100 md:opacity-0 md:group-hover:opacity-100"
                          trigger={<MoreHorizontal className="h-4 w-4" />}
                        >
                          {(close) => (
                            <>
                              <button
                                className={menuItem}
                                onClick={() => {
                                  close();
                                  startRename(p);
                                }}
                              >
                                <Pencil className="h-4 w-4" /> Rename
                              </button>
                              <button
                                className={`${menuItem} text-red-500`}
                                onClick={() => {
                                  close();
                                  confirmDelete(
                                    p.title || "Untitled page",
                                    "This cannot be undone.",
                                    () => n.remove("note_pages", p.id),
                                  );
                                }}
                              >
                                <Trash2 className="h-4 w-4" /> Delete
                              </button>
                            </>
                          )}
                        </Menu>
                      </div>
                    ),
                  )}
                </div>
              </div>
            </div>

            <section
              className={`${n.pageId ? "block" : "hidden md:block"} min-w-0 flex-1`}
            >
              {n.pageId ? (
                <NoteEditor
                  key={n.pageId}
                  pageId={n.pageId}
                  color={notebook.color}
                  paper={(notebook.paper ?? "ruled") as Paper}
                  onMeta={n.updateMeta}
                  onDelete={() => n.remove("note_pages", n.pageId!)}
                  onBack={() => n.setPageId(null)}
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 bg-muted/40 p-8 text-center">
                  <NotebookPen className="h-10 w-10 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Select a page, or create a new one.
                  </p>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {dialog && <NoteDialog config={dialog} onClose={() => setDialog(null)} />}
    </>
  );
}
