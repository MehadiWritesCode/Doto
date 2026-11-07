# Natural-Language Dates

Type a date or time inside the task title and Doto finds it.

**Files**

- `lib/utils/parseNaturalDate.ts`
- Used in `components/tasks/TaskForm.tsx`

## How it works

`parseNaturalDate(input)` uses `chrono-node` (`chrono.casual`) with `forwardDate: true`, so a date without a year or with only a weekday means the next future one. It looks at the **first** date match in the text and returns:

| Field | Meaning |
| --- | --- |
| `cleanTitle` | The text with the date phrase removed, extra spaces and leading/trailing `,` and `-` cleaned |
| `date` | The detected `Date`, or `null` |
| `matchedText` | The exact phrase that was matched, or `null` |

If cleaning leaves nothing, the original text is used as the title.

## In the form

- Example placeholder: "Try: Call mom tomorrow 5pm".
- When a date is found, a blue note shows: **Detected: <date> — title will be saved as "<clean title>"**, and the Due date label shows "(auto-detected)".
- The due date field is filled automatically.
- If you pick a due date by hand, auto-fill stops for the rest of that form.
- On submit, the clean title is saved. The AI subtask request also uses the clean title.

## Notes

- Only English phrases that `chrono-node` understands work here. Bangla or Banglish dates in the title are not parsed. (The AI assistant is different, see [ai-assistant.md](./ai-assistant.md).)
