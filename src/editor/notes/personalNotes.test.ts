import { expect, it } from "vitest";
import { MAX_NOTES, notesKey, parseNotes } from "./personalNotes";

it("keeps notes scoped to a project and rejects malformed storage", () => {
  expect(notesKey("one")).not.toBe(notesKey("two"));
  expect(parseNotes(null)).toEqual([]);
  expect(() => parseNotes("broken JSON")).toThrow();
  expect(() => parseNotes("{} ")).toThrow();
  const note = { id: "note", text: "Revisit the hero", createdAt: "2026-10-04T12:00:00Z" };
  expect(
    parseNotes(JSON.stringify([note, { text: "bad" }, { ...note, createdAt: "invalid" }])),
  ).toEqual([note]);
  expect(parseNotes(JSON.stringify(Array(MAX_NOTES + 2).fill(note)))).toHaveLength(MAX_NOTES);
});
