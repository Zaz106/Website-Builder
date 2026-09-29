import { registry } from "@/blocks/registry";
import { applyCommand, CommandError, commandSchema, type Command } from "@/core/commands";
import type { ProjectDocument } from "@/core/project";
import { produce } from "immer";

/**
 * Commands from outside the editor, re-validated here and tried in order on a scratch copy.
 * Only those that apply cleanly are returned, so one bad suggestion doesn't sink the rest and
 * the survivors can be dispatched as a single undo step.
 */
export function applicableCommands(
  project: ProjectDocument,
  raw: unknown,
): { commands: Command[]; rejected: number } {
  const list = Array.isArray(raw) ? raw : [];
  const commands: Command[] = [];
  let rejected = 0;
  let doc = project;
  for (const item of list) {
    const parsed = commandSchema.safeParse(item);
    if (!parsed.success) {
      rejected++;
      continue;
    }
    try {
      doc = produce(doc, (draft) => applyCommand(draft, parsed.data, { registry }));
      commands.push(parsed.data);
    } catch (error) {
      if (!(error instanceof CommandError)) throw error;
      rejected++;
    }
  }
  return { commands, rejected };
}
