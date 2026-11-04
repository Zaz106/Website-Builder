/** Personal workspace metadata, deliberately separate from the exported project document. */
export type PersonalNote = { id: string; text: string; createdAt: string };
export const MAX_NOTES = 100;
export const MAX_NOTE_LENGTH = 2000;
export const notesKey = (projectId: string) => `builder:notes:${projectId}`;

export function parseNotes(raw: string | null): PersonalNote[] {
  if (!raw) return [];
  const value: unknown = JSON.parse(raw);
  if (!Array.isArray(value)) throw new Error("Invalid notes");
  return value
    .filter(
      (note): note is PersonalNote =>
        !!note &&
        typeof note === "object" &&
        typeof note.id === "string" &&
        typeof note.text === "string" &&
        note.text.length <= MAX_NOTE_LENGTH &&
        typeof note.createdAt === "string" &&
        Number.isFinite(Date.parse(note.createdAt)),
    )
    .slice(0, MAX_NOTES);
}
