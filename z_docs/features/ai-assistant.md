# AI Assistant

A chat box where you type commands and the AI changes your tasks and class routine for you.

**Files**

- `components/chat/ChatAssistant.tsx` — the floating chat UI
- `app/api/ai/chat/route.ts` — server route with tool calling (Groq)
- Rendered in `app/(dashboard)/layout.tsx`, so it is on every dashboard page

## Using it

- Tap the round bot button at the bottom right. Tap again (it becomes an X) to close.
- The first bubble is a greeting with examples such as "Add a gym task tomorrow at 5 PM" and "Add Math class on Sun and Tue, 10:00-11:00 to my routine". The greeting is always shown but is never saved or sent to the AI.
- Type a command and press Enter or tap send. A "..." bubble shows while it thinks.
- **Clear** (top of the panel) deletes the whole conversation.
- You can write in English, Bangla or Banglish. The AI replies in the same language, briefly.
- The Tasks and Routine pages update by themselves through Realtime, so you see the change at once.

## What it can do (tools)

| Tool             | What it does                                                                                                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `add_task`       | Creates a task: title, optional description, due date (ISO 8601 with timezone offset), priority (default medium)                                                              |
| `list_tasks`     | Lists up to 50 tasks (all, active or completed), earliest due date first                                                                                                      |
| `delete_task`    | Finds tasks whose title contains the text. Deletes only if **exactly one** matches. If several match, nothing is deleted and the AI asks which one                            |
| `add_routine`    | Adds a class on one or more days (0 = Sunday to 6 = Saturday) with start and end time (24h `HH:MM`), optional teacher and room. One row per day, with a random color from six |
| `list_routine`   | Lists the weekly routine                                                                                                                                                      |
| `delete_routine` | Deletes routine rows whose subject contains the text, optionally only on one day. Reports how many were deleted                                                               |

Tools run with the **signed-in user's own session**, so Row Level Security still applies.

## The route

`POST /api/ai/chat` with `{ messages, timezone? }`.

- Requires a signed-in user (`401` otherwise). Empty `messages` gives `400`.
- Model: `openai/gpt-oss-120b`, temperature 0.2, up to 600 tokens per call.
- Only the **last 12 messages** are used.
- The system prompt tells the AI the current date and time in the user's timezone, so words like "tomorrow", "kal", "aj" and "next Monday" work. The browser sends its timezone. If missing, `Asia/Dhaka` is used.
- The AI only acts when clearly asked, never invents tasks, asks one short question when a detail is missing, and confirms exactly what it did.
- It can call tools up to **5 times** in one request (loop), then returns the final text. If the text is empty, the reply is "Done."
- `maxDuration` is 30 seconds on hosts that support it.
- Errors return a message in `error`. The chat shows it as the assistant's reply.

## Chat history

Saved in the browser's `localStorage` under `doto-chat-<userId>`, keeping the last 100 messages. Corrupted or blocked storage is ignored and the chat starts empty.

## Needs

`GROQ_API_KEY` in `.env.local`.
