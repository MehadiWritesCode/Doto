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

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import Groq from "groq-sdk";
import type {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from "groq-sdk/resources/chat/completions";

// The assistant can make several Groq calls in a row (tool calling), so allow
// more than the default serverless timeout on hosts that support it (Vercel).
export const maxDuration = 30;

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = "llama-3.3-70b-versatile";
const MAX_STEPS = 5;

const COLORS = ["#6366f1", "#ef4444", "#22c55e", "#eab308", "#ec4899", "#06b6d4"];

// ---------- Tool definitions (functions the model is allowed to call) ----------
const tools: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "add_task",
      description: "Create a new task for the user.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          due_date: {
            type: "string",
            description:
              "ISO 8601 datetime WITH timezone offset, e.g. 2026-11-08T18:00:00+06:00. Omit if no time given.",
          },
          priority: { type: "string", enum: ["low", "medium", "high"] },
        },
        required: ["title"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_tasks",
      description: "List the user's tasks (to find or review them).",
      parameters: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["all", "active", "completed"] },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_task",
      description:
        "Delete a task by (part of) its title. If several match, nothing is deleted and the matches are returned so you can ask the user which one.",
      parameters: {
        type: "object",
        properties: { title_query: { type: "string" } },
        required: ["title_query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "add_routine",
      description:
        "Add a weekly class/routine slot. One row is created per day listed.",
      parameters: {
        type: "object",
        properties: {
          subject: { type: "string" },
          days: {
            type: "array",
            items: { type: "integer", minimum: 0, maximum: 6 },
            description: "0=Sunday, 1=Monday ... 6=Saturday",
          },
          start_time: { type: "string", description: "24h HH:MM" },
          end_time: { type: "string", description: "24h HH:MM" },
          teacher: { type: "string" },
          room: { type: "string" },
        },
        required: ["subject", "days", "start_time", "end_time"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_routine",
      description: "List the user's weekly routine.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "delete_routine",
      description:
        "Delete routine slots by subject name, optionally only on one day.",
      parameters: {
        type: "object",
        properties: {
          subject_query: { type: "string" },
          day: { type: "integer", minimum: 0, maximum: 6 },
        },
        required: ["subject_query"],
      },
    },
  },
];

type Supabase = Awaited<ReturnType<typeof createClient>>;

// Arguments the model may pass to our tools (all optional: the model can omit
// or get things wrong, so every tool validates what it needs)
type ToolArgs = {
  title?: string;
  description?: string;
  due_date?: string;
  priority?: "low" | "medium" | "high";
  status?: "all" | "active" | "completed";
  title_query?: string;
  subject?: string;
  days?: number[];
  start_time?: string;
  end_time?: string;
  teacher?: string;
  room?: string;
  subject_query?: string;
  day?: number;
};

// ---------- Tool execution (the real DB work, using the user's own session) ----------
async function runTool(
  name: string,
  args: ToolArgs,
  supabase: Supabase,
  userId: string
): Promise<unknown> {
  switch (name) {
    case "add_task": {
      if (!args.title) return { error: "A task title is required." };
      const { data, error } = await supabase
        .from("tasks")
        .insert({
          user_id: userId,
          title: String(args.title),
          description: args.description || null,
          due_date: args.due_date || null,
          priority: args.priority || "medium",
        })
        .select("id,title,due_date,priority")
        .single();
      if (error) return { error: error.message };
      return { ok: true, task: data };
    }

    case "list_tasks": {
      let q = supabase
        .from("tasks")
        .select("id,title,due_date,priority,completed")
        .order("due_date", { ascending: true, nullsFirst: false })
        .limit(50);
      if (args.status === "active") q = q.eq("completed", false);
      if (args.status === "completed") q = q.eq("completed", true);
      const { data, error } = await q;
      if (error) return { error: error.message };
      return { tasks: data };
    }

    case "delete_task": {
      if (!args.title_query) return { error: "A task title is required." };
      const { data: matches, error } = await supabase
        .from("tasks")
        .select("id,title,due_date")
        .ilike("title", `%${args.title_query}%`)
        .limit(10);
      if (error) return { error: error.message };
      if (!matches || matches.length === 0) return { error: "No matching task found." };
      if (matches.length > 1)
        return { ambiguous: true, matches, note: "Ask the user which one." };
      const { error: delErr } = await supabase
        .from("tasks")
        .delete()
        .eq("id", matches[0].id);
      if (delErr) return { error: delErr.message };
      return { ok: true, deleted: matches[0].title };
    }

    case "add_routine": {
      const { subject, start_time, end_time } = args;
      if (!subject || !start_time || !end_time)
        return { error: "subject, start_time and end_time are required." };

      const days = Array.isArray(args.days) ? args.days : [];
      if (days.length === 0) return { error: "No days given." };

      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const rows = days.map((d) => ({
        user_id: userId,
        day_of_week: d,
        start_time,
        end_time,
        subject,
        teacher: args.teacher || null,
        room: args.room || null,
        color,
      }));
      const { error } = await supabase.from("class_routine").insert(rows);
      if (error) return { error: error.message };
      return { ok: true, added: rows.length, subject };
    }

    case "list_routine": {
      const { data, error } = await supabase
        .from("class_routine")
        .select("subject,day_of_week,start_time,end_time,room,teacher")
        .order("day_of_week")
        .order("start_time");
      if (error) return { error: error.message };
      return { routine: data };
    }

    case "delete_routine": {
      if (!args.subject_query) return { error: "A subject is required." };
      let q = supabase
        .from("class_routine")
        .delete()
        .ilike("subject", `%${args.subject_query}%`);
      if (typeof args.day === "number") q = q.eq("day_of_week", args.day);
      const { data, error } = await q.select("id");
      if (error) return { error: error.message };
      return { ok: true, deleted_count: data?.length ?? 0 };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}

// ---------- Route ----------
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { messages, timezone } = (await request.json()) as {
      messages: { role: "user" | "assistant"; content: string }[];
      timezone?: string;
    };
    if (!Array.isArray(messages) || messages.length === 0)
      return NextResponse.json({ error: "messages required" }, { status: 400 });

    const tz = timezone || "Asia/Dhaka";
    const now = new Date().toLocaleString("en-GB", {
      timeZone: tz,
      dateStyle: "full",
      timeStyle: "short",
    });

    const system = `You are Doto's assistant. You manage the user's tasks and weekly class routine using the provided tools.
Current date/time: ${now} (timezone ${tz}). Use this to resolve "tomorrow", "kal", "aj", "next Monday" etc. Dates you send must be ISO 8601 with the correct UTC offset for ${tz}.
The user may write in English, Bangla, or Banglish (Bangla in English letters). Reply in the language they use, briefly.
Rules:
- Only act when the user clearly asks. Never invent tasks.
- If a needed detail is missing (e.g. routine time or days), ask one short question instead of guessing.
- To delete, call delete_task / delete_routine. If it reports ambiguity, ask which one.
- After tools run, confirm exactly what was done.
Day numbers: 0=Sunday ... 6=Saturday.`;

    const convo: ChatCompletionMessageParam[] = [
      { role: "system", content: system },
      ...messages.slice(-12),
    ];

    let reply = "";
    for (let step = 0; step < MAX_STEPS; step++) {
      const completion = await groq.chat.completions.create({
        model: MODEL,
        messages: convo,
        tools,
        tool_choice: "auto",
        temperature: 0.2,
        max_tokens: 600,
      });

      const msg = completion.choices[0].message;
      if (!msg.tool_calls || msg.tool_calls.length === 0) {
        reply = msg.content ?? "";
        break;
      }

      convo.push({
        role: "assistant",
        content: msg.content ?? "",
        tool_calls: msg.tool_calls,
      });

      for (const call of msg.tool_calls) {
        let result: unknown;
        try {
          const args = JSON.parse(call.function.arguments || "{}") as ToolArgs;
          result = await runTool(call.function.name, args, supabase, user.id);
        } catch {
          result = { error: "Bad tool arguments." };
        }
        convo.push({
          role: "tool",
          tool_call_id: call.id,
          content: JSON.stringify(result),
        });
      }
    }

    return NextResponse.json({ reply: reply || "Done." });
  } catch (err) {
    console.error("AI chat error:", err);
    return NextResponse.json({ error: "Assistant failed. Try again." }, { status: 500 });
  }
}
