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

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { title, description } = await request.json();

    if (!title || typeof title !== "string") {
      return NextResponse.json(
        { error: "Task title is required" },
        { status: 400 }
      );
    }

    const prompt = `You are a task-planning assistant. Break down the following task into 3-6 small, concrete, actionable subtasks.

Task: "${title}"
${description ? `Additional context: "${description}"` : ""}

Rules:
- Each subtask should be a short, specific action (max 8 words)
- Order them in a logical sequence
- Do not include the original task itself as a subtask
- Respond ONLY with a valid JSON array of strings, nothing else. Example: ["Book venue", "Send invitations", "Order cake"]`;

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      max_tokens: 300,
    });

    const raw = completion.choices[0]?.message?.content?.trim() || "[]";

    // Groq sometimes wraps JSON in markdown code fences — strip them defensively
    const cleaned = raw.replace(/```json|```/g, "").trim();

    let subtasks: string[];
    try {
      subtasks = JSON.parse(cleaned);
    } catch (parseErr) {
      console.error("Failed to parse AI response as JSON:", raw);
      return NextResponse.json(
        { error: "AI returned an unexpected format. Please try again." },
        { status: 502 }
      );
    }

    if (!Array.isArray(subtasks) || subtasks.some((s) => typeof s !== "string")) {
      return NextResponse.json(
        { error: "AI returned invalid subtask data." },
        { status: 502 }
      );
    }

    return NextResponse.json({ subtasks: subtasks.slice(0, 6) });
  } catch (err) {
    console.error("AI breakdown error:", err);
    return NextResponse.json(
      { error: "Failed to generate subtasks. Please try again." },
      { status: 500 }
    );
  }
}
