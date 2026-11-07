# AI Subtask Suggestions

One click turns a task title into a short checklist.

**Files**

- `app/api/ai/breakdown/route.ts` — server route (Groq)
- `components/tasks/TaskForm.tsx` — the button and the list

## In the form

1. Type a title (the button stays disabled until there is one).
2. Tap **Suggest subtasks with AI**. It shows "Breaking down task..." while it works.
3. The suggestions appear, all selected. Tap one to include or exclude it.
4. When you tap **Add Task**, the selected suggestions are saved as subtasks of the new task.

If the title contains a detected date, the clean title (without the date words) is sent. The description is sent as extra context.

## The route

`POST /api/ai/breakdown` with `{ title, description? }`.

- Requires a signed-in user. Otherwise `401 Unauthorized`.
- A missing or non-string title gives `400`.
- Calls Groq with model `llama-3.3-70b-versatile`, temperature 0.4, max 300 tokens.
- The prompt asks for 3 to 6 short actions (8 words max each), in logical order, not repeating the task itself, as a plain JSON array of strings.
- Markdown code fences are removed before parsing.
- Returns `{ subtasks: [...] }` with at most 6 items.
- If the reply is not valid JSON or not an array of strings: `502` with a message to try again. Any other failure: `500`.

## Needs

`GROQ_API_KEY` in `.env.local`.
