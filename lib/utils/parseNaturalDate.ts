import * as chrono from "chrono-node";

export interface ParsedTaskInput {
  cleanTitle: string;
  date: Date | null;
  matchedText: string | null;
}

export function parseNaturalDate(input: string): ParsedTaskInput {
  const results = chrono.casual.parse(input, new Date(), {
    forwardDate: true,
  });

  if (results.length === 0) {
    return { cleanTitle: input.trim(), date: null, matchedText: null };
  }

  // Use the first (usually only) date match found in the string
  const result = results[0];
  const matchedText = result.text;
  const date = result.start.date();

  // Remove the matched date phrase from the title, collapse extra spaces
  const cleanTitle = input
    .replace(matchedText, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s,-]+|[\s,-]+$/g, "")
    .trim();

  return {
    cleanTitle: cleanTitle || input.trim(),
    date,
    matchedText,
  };
}
