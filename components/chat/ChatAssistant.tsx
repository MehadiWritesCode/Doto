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

import { useEffect, useRef, useState } from "react";
import { Bot, Send, Trash2, X } from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string };

const GREETING =
  'Hi! Tell me what to do, for example: "Add a gym task tomorrow at 5 PM" or "Add Math class on Sun and Tue, 10:00-11:00 to my routine".';

// Keep localStorage small: only the most recent messages are stored
const MAX_STORED = 100;

const isMsg = (m: unknown): m is Msg =>
  typeof m === "object" &&
  m !== null &&
  ((m as Msg).role === "user" || (m as Msg).role === "assistant") &&
  typeof (m as Msg).content === "string";

export function ChatAssistant({ userId }: { userId: string }) {
  // Per-user key so two accounts on the same browser don't see each other's chat
  const storageKey = `doto-chat-${userId}`;

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load saved history once on the client (avoids SSR hydration mismatch)
  useEffect(() => {
    try {
      // Older builds stored every account's chat under one shared key. Its
      // owner is unknown, so delete it instead of showing it to anyone.
      localStorage.removeItem("doto-chat-guest");

      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setMessages(parsed.filter(isMsg));
      }
    } catch {
      // corrupted or blocked storage: start fresh
    }
    setHydrated(true);
  }, [storageKey]);

  // Save history whenever it changes (only after the initial load)
  useEffect(() => {
    if (!hydrated) return;
    try {
      if (messages.length === 0) {
        localStorage.removeItem(storageKey);
      } else {
        localStorage.setItem(
          storageKey,
          JSON.stringify(messages.slice(-MAX_STORED)),
        );
      }
    } catch {
      // storage full or unavailable: ignore
    }
  }, [messages, hydrated, storageKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open, loading]);

  const clearChat = () => {
    setMessages([]);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // The server only uses the last 12 messages
          messages: next,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });
      const data = await res.json();
      setMessages([
        ...next,
        {
          role: "assistant",
          content: data.reply ?? data.error ?? "Something went wrong.",
        },
      ]);
      // Tasks/routine pages update on their own via the realtime subscriptions
    } catch {
      setMessages([
        ...next,
        { role: "assistant", content: "Network error. Try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const bubble = (role: Msg["role"]) =>
    `max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
      role === "user"
        ? "ml-auto bg-primary text-primary-foreground"
        : "bg-muted text-foreground"
    }`;

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="AI assistant"
        className="fixed bottom-24 right-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition active:scale-90 md:bottom-6 md:right-6"
      >
        {open ? <X className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
      </button>

      {open && (
        <div className="fixed bottom-40 right-4 z-50 flex h-[28rem] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xl md:bottom-22 md:right-6">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <span className="text-sm font-semibold">Doto Assistant</span>
            {messages.length > 0 && (
              <button
                onClick={clearChat}
                disabled={loading}
                aria-label="Clear chat"
                title="Clear chat"
                className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {/* Greeting is always shown but never stored or sent to the AI */}
            <div className={bubble("assistant")}>{GREETING}</div>

            {messages.map((m, i) => (
              <div key={i} className={bubble(m.role)}>
                {m.content}
              </div>
            ))}

            {loading && (
              <div className="w-fit rounded-2xl bg-muted px-3 py-2 text-sm text-muted-foreground">
                ...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="flex gap-2 border-t border-border p-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Type a command..."
              className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none"
            />
            <button
              onClick={send}
              disabled={loading}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-50"
              aria-label="Send"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
