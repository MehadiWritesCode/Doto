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

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Mark, useEditor, EditorContent, type Editor } from "@tiptap/react";
import { Selection } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { TaskList, TaskItem } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import Highlight from "@tiptap/extension-highlight";
import {
  AlignJustify,
  Grid3x3,
  Square,
  ArrowLeft,
  Bold,
  Code,
  Columns3,
  Heading1,
  Heading2,
  Highlighter,
  Italic,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Pin,
  Sparkles,
  Quote,
  Rows3,
  Table,
  Trash2,
  Type,
  type LucideIcon,
} from "lucide-react";
import { NoteAI } from "@/components/notes/NoteAI";
import { NoteDialog } from "@/components/notes/NoteDialog";
import { ColorPicker, TablePicker, textOn } from "@/components/notes/NoteTools";
import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/types/database.types";
import type { NotePage, NotePageMeta, Paper } from "@/lib/types/note";

type Patch = Partial<
  Pick<NotePage, "title" | "content" | "content_text" | "pinned">
>;

// Unsaved edits and the save queue live outside the component, so switching
// pages (or a failed save) does not lose what was typed.
const drafts = new Map<string, Patch>();
const queue = new Map<string, Promise<boolean>>();

function save(id: string): Promise<boolean> {
  const next = (queue.get(id) ?? Promise.resolve(true)).then(async () => {
    const patch = drafts.get(id);
    if (!patch) return true;
    try {
      const { error } = await createClient()
        .from("note_pages")
        .update(patch)
        .eq("id", id)
        .select("id")
        .single();
      if (error && error.code !== "PGRST116") return false; // PGRST116: page was deleted
    } catch {
      return false;
    }
    if (drafts.get(id) === patch) drafts.delete(id);
    return true;
  });
  queue.set(id, next);
  return next;
}

// The open editor registers here, so a rename from the page list updates it too
const titleSetters = new Map<string, (title: string) => void>();

export function renamePage(id: string, title: string) {
  const open = titleSetters.get(id);
  if (open) return open(title);
  drafts.set(id, { ...drafts.get(id), title });
  void save(id);
}

const STYLES: [Paper, string, LucideIcon][] = [
  ["ruled", "Row", AlignJustify],
  ["grid", "Grid", Grid3x3],
  ["plain", "Plain", Square],
];

const SIZES = [12, 14, 16, 18, 20, 24, 28, 32, 40, 48];

// Text size for the selected words only (or for what is typed next)
const FontSize = Mark.create({
  name: "fontSize",
  addAttributes() {
    return {
      size: {
        default: 16,
        parseHTML: (el) => Number(el.getAttribute("data-size")) || 16,
        renderHTML: ({ size }) => ({
          "data-size": size,
          // row height (rem) the line needs, used by the ruled paper in globals.css
          "data-row":
            size > 40
              ? 5
              : size > 32
                ? 4
                : size > 28
                  ? 3.5
                  : size > 24
                    ? 3
                    : size > 20
                      ? 2.5
                      : 2,
          style: `font-size: ${size / 16}rem`,
        }),
      },
    };
  },
  parseHTML: () => [{ tag: "span[data-size]" }],
  renderHTML: ({ HTMLAttributes }) => ["span", HTMLAttributes, 0],
});

const COMMANDS: {
  label: string;
  icon: LucideIcon;
  run: (e: Editor) => void;
}[] = [
  {
    label: "Text",
    icon: Type,
    run: (e) => e.chain().focus().setParagraph().run(),
  },
  {
    label: "Heading 1",
    icon: Heading1,
    run: (e) => e.chain().focus().setHeading({ level: 1 }).run(),
  },
  {
    label: "Heading 2",
    icon: Heading2,
    run: (e) => e.chain().focus().setHeading({ level: 2 }).run(),
  },
  {
    label: "Bullet list",
    icon: List,
    run: (e) => e.chain().focus().toggleBulletList().run(),
  },
  {
    label: "Numbered list",
    icon: ListOrdered,
    run: (e) => e.chain().focus().toggleOrderedList().run(),
  },
  {
    label: "Checklist",
    icon: ListChecks,
    run: (e) => e.chain().focus().toggleTaskList().run(),
  },
  { label: "Table", icon: Table, run: () => {} }, // opens the size picker, see pick()
  {
    label: "Code block",
    icon: Code,
    run: (e) => e.chain().focus().toggleCodeBlock().run(),
  },
  {
    label: "Quote",
    icon: Quote,
    run: (e) => e.chain().focus().toggleBlockquote().run(),
  },
  {
    label: "Divider",
    icon: Minus,
    run: (e) => e.chain().focus().setHorizontalRule().run(),
  },
];

// Highlight that picks a readable text color for whatever background is chosen
const ColorHighlight = Highlight.extend({
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (el) => el.getAttribute("data-color"),
        renderHTML: ({ color }) =>
          color
            ? {
                "data-color": color,
                style: `background-color: ${color}${/^#[0-9a-f]{6}$/i.test(color) ? `; color: ${textOn(color)}` : ""}`,
              }
            : {},
      },
    };
  },
});

type Slash = {
  from: number;
  to: number;
  query: string;
  x: number;
  y: number;
  index: number;
};

function readSlash(editor: Editor): Slash | null {
  const { $from, empty } = editor.state.selection;
  if (!empty || $from.parent.type.name !== "paragraph") return null;
  const match = /(?:^|\s)\/([a-z0-9 ]{0,20})$/i.exec(
    $from.parent.textBetween(0, $from.parentOffset, undefined, " "),
  );
  if (!match) return null;
  const from = $from.pos - match[1].length - 1;
  const c = editor.view.coordsAtPos($from.pos);
  return {
    from,
    to: $from.pos,
    query: match[1].toLowerCase(),
    x: Math.min(c.left, window.innerWidth - 200),
    y:
      c.bottom + 270 > window.innerHeight
        ? Math.max(8, c.top - 270)
        : c.bottom + 4,
    index: 0,
  };
}

const filterCommands = (query: string) =>
  COMMANDS.filter((c) => c.label.toLowerCase().includes(query));

interface Props {
  pageId: string;
  paper: Paper;
  color: string;
  onMeta: (meta: NotePageMeta) => void;
  onDelete: () => void;
  onBack: () => void;
}

export function NoteEditor(props: Props) {
  const [page, setPage] = useState<NotePage | null>(null);
  const [failed, setFailed] = useState(false);
  const supabase = useMemo(() => createClient(), []);
  const { pageId } = props;

  useEffect(() => {
    let stale = false;
    (async () => {
      await queue.get(pageId); // let a pending save finish before reading
      const { data, error } = await supabase
        .from("note_pages")
        .select("*")
        .eq("id", pageId)
        .single();
      if (stale) return;
      if (error) setFailed(true);
      else setPage({ ...data, ...drafts.get(pageId) });
    })();
    return () => {
      stale = true;
    };
  }, [pageId, supabase]);

  if (!page)
    return (
      <div className="p-6 text-sm text-muted-foreground">
        <button onClick={props.onBack} className="mr-3 underline md:hidden">
          Back
        </button>
        {failed ? "Could not load this page." : "Loading..."}
      </div>
    );
  return <Loaded {...props} page={page} />;
}

function Loaded({
  page,
  paper,
  color,
  onMeta,
  onDelete,
  onBack,
}: Props & { page: NotePage }) {
  const [title, setTitle] = useState(page.title);
  const [text, setText] = useState(page.content_text);
  const [editedAt, setEditedAt] = useState(page.updated_at);
  const [pinned, setPinned] = useState(page.pinned);
  const [status, setStatus] = useState<"saved" | "saving" | "error">(
    drafts.has(page.id) ? "error" : "saved",
  );
  const [confirming, setConfirming] = useState(false);
  const [style, setStyle] = useState(page.paper as Paper | null);
  const [styleError, setStyleError] = useState(false);
  const current = style ?? paper; // a page without its own style follows the notebook

  const changeStyle = async (next: Paper) => {
    const before = style;
    setStyle(next);
    setStyleError(false);
    // saved on its own, so a failure here never blocks saving the text
    const { error } = await createClient()
      .from("note_pages")
      .update({ paper: next })
      .eq("id", page.id);
    if (error) {
      setStyle(before);
      setStyleError(true);
    }
  };

  const [panel, setPanel] = useState<"color" | "table" | "ai" | null>(null);
  const [slash, setSlash] = useState<Slash | null>(null);
  const slashRef = useRef<Slash | null>(null);
  const editorRef = useRef<Editor | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showSlash = (s: Slash | null) => {
    slashRef.current = s;
    setSlash(s);
  };

  const flush = async () => {
    clearTimeout(timer.current);
    const ok = await save(page.id);
    setStatus(!ok ? "error" : drafts.has(page.id) ? "saving" : "saved");
  };

  const change = (patch: Patch) => {
    drafts.set(page.id, { ...drafts.get(page.id), ...patch });
    setEditedAt(new Date().toISOString());
    if (patch.content_text !== undefined) setText(patch.content_text);
    setStatus("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 800);
  };

  useEffect(() => {
    titleSetters.set(page.id, (next) => {
      setTitle(next);
      change({ title: next });
      void flush();
    });
    return () => {
      titleSetters.delete(page.id);
    };
  });

  const pick = (label: string) => {
    const s = slashRef.current;
    const editor = editorRef.current;
    if (!s || !editor) return;
    showSlash(null);
    editor.chain().focus().deleteRange({ from: s.from, to: s.to }).run();
    if (label === "Table") setPanel("table");
    else COMMANDS.find((c) => c.label === label)?.run(editor);
  };

  // size picked with nothing selected: kept until something is typed with it
  const pen = useRef<number | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    autofocus: !page.title && !page.content_text ? "end" : false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit,
      TaskList,
      TaskItem.configure({ nested: true }),
      TableKit,
      ColorHighlight.configure({ multicolor: true }),
      FontSize,
    ],
    content: (page.content as object | null) ?? "",
    onUpdate: ({ editor }) => {
      if (editor.state.selection.$from.parent.content.size > 0)
        pen.current = null;
      change({
        content: editor.getJSON() as Json,
        content_text: editor.getText({ blockSeparator: "\n" }),
      });
      showSlash(readSlash(editor));
    },
    onSelectionUpdate: ({ editor }) => {
      const { $from, empty } = editor.state.selection;
      // clicked an empty row or the end of a line: carry the picked size there
      if (
        pen.current &&
        empty &&
        $from.parentOffset === $from.parent.content.size
      ) {
        editor.commands.setMark("fontSize", { size: pen.current });
      }
      if (slashRef.current && readSlash(editor)?.from !== slashRef.current.from)
        showSlash(null);
    },
    onBlur: () => showSlash(null),
    editorProps: {
      // Click anywhere below the text: add empty lines down to that spot
      handleDOMEvents: {
        mousedown: (view, event) => {
          const last = view.dom.lastElementChild;
          if (event.button !== 0 || !last) return false;
          const gap = event.clientY - last.getBoundingClientRect().bottom;
          if (gap <= 0) return false;
          const count = Math.ceil(
            gap / (parseFloat(getComputedStyle(view.dom).lineHeight) || 32),
          );
          const blank = Array.from({ length: count }, () =>
            view.state.schema.nodes.paragraph.create(),
          );
          const tr = view.state.tr.insert(view.state.doc.content.size, blank);
          view.dispatch(tr.setSelection(Selection.atEnd(tr.doc)));
          view.focus();
          event.preventDefault();
          return true;
        },
      },
      handleKeyDown: (_view, event) => {
        const s = slashRef.current;
        if (!s) return false;
        const list = filterCommands(s.query);
        if (event.key === "Escape") showSlash(null);
        else if (!list.length) return false;
        else if (event.key === "Enter") pick(list[s.index].label);
        else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          const step = event.key === "ArrowDown" ? 1 : -1;
          showSlash({
            ...s,
            index: (s.index + step + list.length) % list.length,
          });
        } else return false;
        return true;
      },
    },
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  // Save right away when the page is closed or the app goes to the background
  useEffect(() => {
    const now = () => void save(page.id);
    const warn = (e: BeforeUnloadEvent) => {
      if (drafts.size) e.preventDefault();
    };
    document.addEventListener("visibilitychange", now);
    window.addEventListener("beforeunload", warn);
    return () => {
      clearTimeout(timer.current);
      now();
      document.removeEventListener("visibilitychange", now);
      window.removeEventListener("beforeunload", warn);
    };
  }, [page.id]);

  useEffect(() => {
    onMeta({
      id: page.id,
      section_id: page.section_id,
      title,
      pinned,
      content_text: text,
      updated_at: editedAt,
    });
  }, [page.id, page.section_id, title, pinned, text, editedAt, onMeta]);

  const size: number = editor?.getAttributes("fontSize").size ?? 16;
  const resize = (step: number) => {
    const next =
      step > 0
        ? SIZES.find((x) => x > size)
        : [...SIZES].reverse().find((x) => x < size);
    if (!next) return;
    setSize(next);
    editor?.commands.focus();
  };

  const [sizeDraft, setSizeDraft] = useState<string | null>(null);
  const setSize = (size: number) => {
    if (!editor) return;
    pen.current = editor.state.selection.empty ? size : null;
    editor.chain().setMark("fontSize", { size }).run();
  };
  // any typed size, kept inside 8-48
  const applySize = (value: number) => {
    if (!value) return;
    const next = Math.min(48, Math.max(8, Math.round(value)));
    setSize(next);
    editor?.commands.focus();
  };

  type Tool = [LucideIcon, string, (e: Editor) => void, boolean, string?];
  const tools: Tool[] = editor
    ? [
        [
          Bold,
          "Bold",
          (e) => e.chain().focus().toggleBold().run(),
          editor.isActive("bold"),
        ],
        [
          Italic,
          "Italic",
          (e) => e.chain().focus().toggleItalic().run(),
          editor.isActive("italic"),
        ],
        [
          Highlighter,
          "Highlight color",
          () => setPanel((p) => (p === "color" ? null : "color")),
          panel === "color" || editor.isActive("highlight"),
        ],
        [
          Heading2,
          "Heading",
          (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
          editor.isActive("heading"),
        ],
        [
          List,
          "Bullet list",
          (e) => e.chain().focus().toggleBulletList().run(),
          editor.isActive("bulletList"),
        ],
        [
          ListChecks,
          "Checklist",
          (e) => e.chain().focus().toggleTaskList().run(),
          editor.isActive("taskList"),
        ],
        [
          Code,
          "Code block",
          (e) => e.chain().focus().toggleCodeBlock().run(),
          editor.isActive("codeBlock"),
        ],
        ...(editor.isActive("table")
          ? ([
              [
                Rows3,
                "Add row",
                (e) => e.chain().focus().addRowAfter().run(),
                false,
                "+",
              ],
              [
                Columns3,
                "Add column",
                (e) => e.chain().focus().addColumnAfter().run(),
                false,
                "+",
              ],
              [
                Rows3,
                "Delete row",
                (e) => e.chain().focus().deleteRow().run(),
                false,
                "−",
              ],
              [
                Columns3,
                "Delete column",
                (e) => e.chain().focus().deleteColumn().run(),
                false,
                "−",
              ],
              [
                Table,
                "Delete table",
                (e) => e.chain().focus().deleteTable().run(),
                false,
                "×",
              ],
            ] as Tool[])
          : ([
              [
                Table,
                "Insert table",
                () => setPanel((p) => (p === "table" ? null : "table")),
                panel === "table",
              ],
            ] as Tool[])),
      ]
    : [];

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-3 py-1">
        <button
          onClick={onBack}
          aria-label="Back to pages"
          className="md:hidden"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button
          onClick={() => setPanel((p) => (p === "ai" ? null : "ai"))}
          aria-pressed={panel === "ai"}
          className={`flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-500 px-4 py-1.5 text-sm font-semibold text-white shadow-md transition hover:brightness-110 active:scale-95 ${panel === "ai" ? "ring-2 ring-violet-300" : ""}`}
        >
          <Sparkles className="h-4 w-4" /> Ask AI
        </button>
        <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          <div
            className="mr-1 flex shrink-0 items-center rounded-lg border border-border"
            role="group"
            aria-label="Text size"
          >
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => resize(-1)}
              aria-label="Smaller text"
              className="rounded-l-lg px-2.5 py-1.5 text-xs hover:bg-accent"
            >
              A−
            </button>
            <input
              value={sizeDraft ?? size}
              inputMode="numeric"
              maxLength={2}
              aria-label="Font size"
              title="Type a size from 8 to 48"
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                const typed = e.target.value.replace(/\D/g, "");
                setSizeDraft(typed);
                // apply at once, without focus() so typing stays in this box
                const next = Number(typed);
                if (next >= 8 && next <= 48) setSize(next);
              }}
              // also apply when leaving the box, before a click moves the selection
              onBlur={() => {
                const next = Number(sizeDraft);
                if (next >= 8 && next <= 48) setSize(next);
                setSizeDraft(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") applySize(Number(sizeDraft ?? size));
                else if (e.key === "ArrowUp") applySize(size + 1);
                else if (e.key === "ArrowDown") applySize(size - 1);
                else if (e.key === "Escape") editor?.commands.focus();
                else return;
                e.preventDefault();
                setSizeDraft(null);
              }}
              className="w-9 rounded bg-transparent py-1 text-center text-xs tabular-nums outline-none focus:bg-background focus:ring-2 focus:ring-violet-500"
            />
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => resize(1)}
              aria-label="Bigger text"
              className="rounded-r-lg px-2.5 py-1.5 text-sm font-semibold hover:bg-accent"
            >
              A+
            </button>
          </div>
          {tools.map(([Icon, label, run, active, mark]) => (
            <Fragment key={label}>
              {["Heading", "Insert table", "Add row"].includes(label) && (
                <span className="mx-1 h-5 w-px shrink-0 self-center bg-border" />
              )}
              <button
                title={label}
                aria-label={label}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor && run(editor)}
                className={`flex shrink-0 items-center gap-0.5 rounded-lg p-2 text-xs transition active:scale-90 ${active ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}
              >
                {mark}
                <Icon className="h-4 w-4" />
              </button>
            </Fragment>
          ))}
        </div>
        {status === "error" ? (
          <button
            onClick={flush}
            className="text-xs text-destructive underline"
          >
            Not saved. Retry
          </button>
        ) : (
          <span className="text-xs text-muted-foreground">
            {status === "saving" ? "Saving..." : "Saved"}
          </span>
        )}
        <button
          onClick={() => {
            setPinned(!pinned);
            change({ pinned: !pinned });
          }}
          aria-label="Pin page"
          aria-pressed={pinned}
        >
          <Pin
            className={`h-4 w-4 ${pinned ? "fill-current" : "text-muted-foreground"}`}
          />
        </button>
        <button onClick={() => setConfirming(true)} aria-label="Delete page">
          <Trash2 className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>

      {panel && editor && (
        <div className="max-h-[45vh] shrink-0 overflow-y-auto border-b border-border">
          {panel === "ai" ? (
            <NoteAI editor={editor} title={title} />
          ) : panel === "color" ? (
            <ColorPicker
              onPick={(color) => {
                editor.chain().focus().setHighlight({ color }).run();
                setPanel(null);
              }}
              onClear={() => {
                editor.chain().focus().unsetHighlight().run();
                setPanel(null);
              }}
            />
          ) : (
            <TablePicker
              onInsert={(rows, cols) => {
                editor
                  .chain()
                  .focus()
                  .insertTable({ rows, cols, withHeaderRow: true })
                  .run();
                setPanel(null);
              }}
            />
          )}
        </div>
      )}

      {/* The page sits on a canvas like a sheet of paper */}
      <div className="flex-1 overflow-y-auto bg-muted/40 p-0 sm:p-3">
        <div className="mx-auto min-h-full max-w-6xl overflow-hidden border-border bg-card shadow-md sm:rounded-2xl sm:border">
          <div className="h-1.5" style={{ background: color }} />
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-2">
            <span className="text-xs text-muted-foreground">
              Edited{" "}
              {new Date(editedAt).toLocaleDateString(undefined, {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
            <div
              className="flex gap-1 rounded-full bg-muted p-1"
              role="group"
              aria-label="This page's style"
            >
              {STYLES.map(([id, label, Icon]) => (
                <button
                  key={id}
                  onClick={() => changeStyle(id)}
                  aria-pressed={current === id}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs transition ${current === id ? "bg-background font-medium shadow-sm" : "text-muted-foreground"}`}
                >
                  <Icon className="h-3.5 w-3.5" /> {label}
                </button>
              ))}
            </div>
          </div>
          {styleError && (
            <p
              role="alert"
              className="px-5 pt-1 text-right text-xs text-destructive"
            >
              Style not saved. Run the SQL file in Supabase.
            </p>
          )}
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              change({ title: e.target.value });
            }}
            placeholder="Untitled page"
            aria-label="Page title"
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
              e.preventDefault();
              editor?.commands.focus("start");
            }}
            className="w-full border-b border-border bg-transparent px-5 pt-1 pb-2 text-2xl font-bold tracking-tight outline-none"
          />
          <EditorContent
            editor={editor}
            className={`note-paper note-${current}`}
          />
        </div>
      </div>

      {slash && filterCommands(slash.query).length > 0 && (
        <div
          style={{ left: slash.x, top: slash.y }}
          className="fixed z-[60] max-h-64 w-48 overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-xl"
        >
          {filterCommands(slash.query).map((c, i) => (
            <button
              key={c.label}
              ref={(el) => {
                if (i === slash.index) el?.scrollIntoView({ block: "nearest" });
              }}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(c.label);
              }}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm ${i === slash.index ? "bg-accent" : ""}`}
            >
              <c.icon className="h-4 w-4 text-muted-foreground" />
              {c.label}
            </button>
          ))}
        </div>
      )}

      {confirming && (
        <NoteDialog
          onClose={() => setConfirming(false)}
          config={{
            title: "Delete this page?",
            message: "This cannot be undone.",
            confirmLabel: "Delete",
            danger: true,
            onConfirm: () => {
              clearTimeout(timer.current);
              drafts.delete(page.id);
              onDelete();
            },
          }}
        />
      )}
    </div>
  );
}
