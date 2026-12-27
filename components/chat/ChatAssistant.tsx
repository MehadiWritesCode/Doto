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
import { Send, Sparkles, Trash2, X } from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string };

const GREETING = "Hi! Tell me what to add to your tasks or routine.";

// Tapping one only fills the input, so it can be edited before sending
const SUGGESTIONS = [
  "Add a gym task tomorrow at 5 PM",
  "Add Math class on Sun and Tue, 10:00-11:00 to my routine",
];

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
  // Phones only: the screen area left visible above the keyboard
  const [viewport, setViewport] = useState<{
    top: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!open || !vv) return;
    const phone = window.matchMedia("(max-width: 767px)");
    const update = () =>
      setViewport(
        phone.matches ? { top: vv.offsetTop, height: vv.height } : null,
      );
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [open]);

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
  }, [messages, open, loading, viewport?.height]);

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
    `w-fit max-w-[85%] whitespace-pre-wrap break-words px-3.5 py-2.5 text-sm leading-relaxed ${
      role === "user"
        ? "ml-auto rounded-2xl rounded-br-md bg-gradient-to-br from-indigo-500 to-violet-500 text-white"
        : "rounded-2xl rounded-bl-md bg-muted text-foreground"
    }`;

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="AI assistant"
        className={`fixed bottom-24 right-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 via-violet-500 to-pink-500 text-white shadow-lg shadow-violet-500/40 ring-1 ring-inset ring-white/25 transition duration-200 hover:scale-105 hover:shadow-xl hover:shadow-violet-500/50 active:scale-90 motion-reduce:transform-none md:bottom-6 md:right-6 ${open ? "max-md:hidden" : ""}`}
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <Sparkles className="h-5 w-5 fill-white/30" />
        )}
      </button>

      {open && (
        <div
          style={viewport ?? undefined}
          className="fixed inset-x-0 top-0 z-[60] flex h-dvh flex-col overflow-hidden bg-card md:inset-x-auto md:top-auto md:bottom-22 md:right-6 md:h-[min(32rem,calc(100dvh-11rem))] md:w-full md:max-w-sm md:rounded-3xl md:border md:border-border md:shadow-2xl md:shadow-black/30"
        >
          <div className="flex items-center gap-3 border-b border-border bg-gradient-to-r from-violet-500/15 to-transparent px-4 py-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-192x192.png"
              alt=""
              className="h-9 w-9 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">
                Doto Assistant
              </p>
              <p className="text-xs text-muted-foreground">
                {loading ? "Working on it..." : "Tasks and routine"}
              </p>
            </div>
            {messages.length > 0 && (
              <button
                onClick={clearChat}
                disabled={loading}
                aria-label="Clear chat"
                title="Clear chat"
                className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground active:scale-90 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground active:scale-90 md:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
            {/* Greeting is always shown but never stored or sent to the AI */}
            <div className={bubble("assistant")}>{GREETING}</div>

            {messages.length === 0 && (
              <div className="space-y-2">
                {SUGGESTIONS.map((text) => (
                  <button
                    key={text}
                    type="button"
                    onClick={() => setInput(text)}
                    className="block w-full rounded-xl border border-border px-3 py-2.5 text-left text-xs text-muted-foreground transition hover:border-violet-500/50 hover:text-foreground active:scale-[0.98] active:bg-accent"
                  >
                    {text}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={bubble(m.role)}>
                {m.content}
              </div>
            ))}

            {loading && (
              <div
                role="status"
                aria-label="Assistant is typing"
                className="flex w-fit gap-1 rounded-2xl rounded-bl-md bg-muted px-4 py-3.5"
              >
                {[0, 150, 300].map((delay) => (
                  <span
                    key={delay}
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground motion-reduce:animate-none"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-4 pr-1 transition focus-within:border-violet-500/60 focus-within:ring-2 focus-within:ring-violet-500/20">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="Type a command..."
                aria-label="Message"
                className="min-w-0 flex-1 bg-transparent py-1.5 text-base outline-none placeholder:text-muted-foreground md:text-sm"
              />
              <button
                onClick={send}
                disabled={loading || !input.trim()}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white transition active:scale-90 disabled:opacity-40"
                aria-label="Send"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
