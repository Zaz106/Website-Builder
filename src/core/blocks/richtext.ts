/**
 * Bounded rich text for headings and body copy. Content stays a plain string with a few marks —
 * `**bold**`, `*italic*`, `==accent==` and `~~muted~~` — so AI, export and themes keep working
 * and no HTML or colour value is ever stored. Marks resolve to theme tokens when rendered.
 * Copied verbatim into exports; keep it dependency-free.
 */

export type RichMark = "bold" | "italic" | "accent" | "muted";

export type RichSegment = { text: string; marks: RichMark[] };

const MARKERS: [string, RichMark][] = [
  ["**", "bold"],
  ["==", "accent"],
  ["~~", "muted"],
  ["*", "italic"],
];

type Token = { text: string } | { marker: RichMark; raw: string };

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let text = "";
  for (let i = 0; i < input.length; ) {
    if (input[i] === "\\" && i + 1 < input.length && "*=~\\".includes(input[i + 1])) {
      text += input[i + 1];
      i += 2;
      continue;
    }
    const match = MARKERS.find(([m]) => input.startsWith(m, i));
    if (match) {
      if (text) tokens.push({ text });
      text = "";
      tokens.push({ marker: match[1], raw: match[0] });
      i += match[0].length;
    } else {
      text += input[i];
      i++;
    }
  }
  if (text) tokens.push({ text });
  return tokens;
}

/** Splits marked-up text into styled segments. An unmatched marker is shown literally. */
export function parseRichText(input: string): RichSegment[] {
  const tokens = tokenize(input);
  const remaining = new Map<RichMark, number>();
  for (const t of tokens) if ("marker" in t) remaining.set(t.marker, (remaining.get(t.marker) ?? 0) + 1);

  const active = new Set<RichMark>();
  const segments: RichSegment[] = [];
  const push = (text: string) => {
    const marks = [...active].sort();
    const last = segments[segments.length - 1];
    if (last && last.marks.join() === marks.join()) last.text += text;
    else segments.push({ text, marks });
  };

  for (const t of tokens) {
    if ("text" in t) {
      push(t.text);
      continue;
    }
    const left = remaining.get(t.marker) ?? 0;
    remaining.set(t.marker, left - 1);
    if (active.has(t.marker)) active.delete(t.marker);
    else if (left >= 2) active.add(t.marker);
    else push(t.raw);
  }
  return segments.filter((s) => s.text);
}

/** The text without marks, for layer names, alt text and search. */
export function plainText(input: string): string {
  return parseRichText(input)
    .map((s) => s.text)
    .join("");
}
