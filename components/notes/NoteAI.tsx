"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/react";
import {
  FileText,
  ListTodo,
  MessageCircleQuestion,
  Send,
  WandSparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Action = "summary" | "organize" | "tasks" | "ask";

const primary =
  "rounded-full bg-primary px-3 py-1 text-xs text-primary-foreground disabled:opacity-40";

const ACTIONS = [
  [
    "summary",
    "Summary",
    "Key points in a few lines",
    FileText,
    "bg-sky-500/15 text-sky-500",
  ],
  [
    "organize",
    "Organize",
    "Fix spelling and tidy up",
    WandSparkles,
    "bg-violet-500/15 text-violet-500",
  ],
  [
    "tasks",
    "Make tasks",
    "Turn to-dos into Tasks",
    ListTodo,
    "bg-emerald-500/15 text-emerald-500",
  ],
] as const;

const formatDue = (due: string) =>
  new Date(`${due}T00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export function NoteAI({ editor, title }: { editor: Editor; title: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [question, setQuestion] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [organized, setOrganized] = useState<{
    html: string;
    source: string;
  } | null>(null);
  const [tasks, setTasks] = useState<
    { title: string; due: string | null; on: boolean }[]
  >([]);

  const run = async (action: Action) => {
    const source = editor.getHTML();
    setBusy(true);
    setMessage("");
    setOrganized(null);
    setTasks([]);
    try {
      const res = await fetch("/api/ai/note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          question,
          note: editor.isEmpty
            ? ""
            : action === "organize"
              ? source
              : `Title: ${title || "Untitled"}\n${editor.getText({ blockSeparator: "\n" })}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) setMessage(data.error);
      else if (action === "organize")
        setOrganized({ html: data.result, source });
      else if (action === "tasks") {
        setTasks(
          data.tasks.map((t: { title: string; due?: unknown }) => ({
            title: t.title,
            due:
              typeof t.due === "string" &&
              !Number.isNaN(Date.parse(`${t.due}T23:59`))
                ? t.due
                : null,
            on: true,
          })),
        );
        if (!data.tasks.length) setMessage("No tasks found in this note.");
      } else setMessage(data.result);
    } catch {
      setMessage("AI request failed. Please try again.");
    }
    setBusy(false);
  };

  const replace = () => {
    if (!organized) return;
    // don't overwrite anything typed while the AI was working
    if (editor.getHTML() !== organized.source)
      setMessage("The note changed. Run it again.");
    else {
      editor.commands.setContent(organized.html, { emitUpdate: true });
      setMessage("Done. Press Ctrl+Z to undo.");
    }
    setOrganized(null);
  };

  const addTasks = async () => {
    setConfirm(false);
    setBusy(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const rows = tasks
      .filter((t) => t.on)
      .map((t) => ({
        title: t.title,
        due_date: t.due ? new Date(`${t.due}T23:59`).toISOString() : null,
        user_id: user?.id ?? "",
        priority: "medium",
      }));
    const { error } = await supabase.from("tasks").insert(rows);
    setMessage(
      error ? error.message : `${rows.length} task(s) added to Tasks.`,
    );
    if (!error) setTasks([]);
    setBusy(false);
  };

  // text only: AI HTML is never injected into the page directly
  const preview = organized
    ? Array.from(
        new DOMParser().parseFromString(organized.html, "text/html").body
          .children,
        (el) => el.textContent,
      ).join("\n")
    : "";

  return (
    <div className="space-y-2 p-3 text-sm">
      <div className="grid gap-2 sm:grid-cols-3">
        {ACTIONS.map(([action, label, hint, Icon, tone]) => (
          <button
            key={action}
            onClick={() => run(action)}
            disabled={busy}
            className="flex items-center gap-3 rounded-xl border border-border bg-card p-2.5 text-left transition hover:border-violet-500/60 hover:bg-accent active:scale-[0.98] disabled:opacity-40"
          >
            <span className={`rounded-lg p-2 ${tone}`}>
              <Icon className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{label}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {hint}
              </span>
            </span>
          </button>
        ))}
      </div>
      <div className="space-y-1">
        <div className="flex items-center gap-2 rounded-xl border-2 border-violet-500/60 bg-background p-1 pl-3 focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-500/20">
          <MessageCircleQuestion className="h-4 w-4 shrink-0 text-violet-500" />
          <input
            aria-label="Question about this note"
            autoFocus
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.nativeEvent.isComposing &&
                question.trim() &&
                !busy
              )
                void run("ask");
            }}
            placeholder="Type your question here..."
            className="min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none"
          />
          <button
            onClick={() => run("ask")}
            disabled={busy || !question.trim()}
            className="flex shrink-0 items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-500 disabled:opacity-40"
          >
            Ask <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      {busy && <p className="text-muted-foreground">Working...</p>}
      {message && (
        <p role="status" className="whitespace-pre-wrap">
          {message}
        </p>
      )}
      {organized && (
        <>
          <p className="whitespace-pre-wrap rounded-lg bg-muted p-3">
            {preview}
          </p>
          <button className={primary} onClick={replace}>
            Replace note
          </button>
        </>
      )}
      {tasks.length > 0 && (
        <>
          {tasks.map((t, i) => (
            <label key={i} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={t.on}
                onChange={() =>
                  setTasks(
                    tasks.map((x, j) => (j === i ? { ...x, on: !x.on } : x)),
                  )
                }
              />
              {t.title}
              {t.due && (
                <span className="text-xs text-muted-foreground">
                  ({formatDue(t.due)})
                </span>
              )}
            </label>
          ))}
          <button
            className={primary}
            disabled={busy || !tasks.some((t) => t.on)}
            onClick={() => setConfirm(true)}
          >
            Add to Tasks
          </button>
        </>
      )}
      {confirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm new tasks"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-sm space-y-3 rounded-2xl border border-border bg-card p-5 shadow-2xl">
            <h2 className="text-base font-semibold">
              Add {tasks.filter((t) => t.on).length} task(s) to Tasks?
            </h2>
            <ul className="max-h-60 list-disc space-y-1 overflow-y-auto pl-5">
              {tasks.map(
                (t, i) =>
                  t.on && (
                    <li key={i}>
                      {t.title}
                      {t.due && ` (${formatDue(t.due)})`}
                    </li>
                  ),
              )}
            </ul>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirm(false)}
                className="flex-1 rounded-xl border border-border py-2 hover:bg-accent"
              >
                Cancel
              </button>
              <button
                autoFocus
                onClick={addTasks}
                className="flex-1 rounded-xl bg-violet-600 py-2 font-semibold text-white hover:bg-violet-500"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
