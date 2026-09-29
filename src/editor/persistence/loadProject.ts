import { registry } from "@/blocks/registry";
import {
  createProject,
  CURRENT_SCHEMA_VERSION,
  migrateProject,
  type ProjectDocument,
} from "@/core/project";
import { LEGACY_KEY, repository, type ProjectRepository } from "./repository";

export type LoadedProject = { project: ProjectDocument; warnings: string[] };

let inflight: Promise<LoadedProject> | null = null;

/**
 * Opens the current project, converting the original builder's saved state on first run.
 * Anything unreadable is backed up rather than silently discarded. Concurrent callers share one
 * load so a double-mounted effect can't create two projects.
 */
export function loadCurrentProject(repo: ProjectRepository = repository): Promise<LoadedProject> {
  inflight ??= load(repo).finally(() => {
    inflight = null;
  });
  return inflight;
}

async function load(repo: ProjectRepository): Promise<LoadedProject> {
  const warnings: string[] = [];
  const currentId = await repo.getCurrentId();

  if (currentId) {
    const raw = await repo.load(currentId);
    if (raw) {
      try {
        const result = migrateProject(raw, registry);
        if (schemaVersionOf(raw) < CURRENT_SCHEMA_VERSION) backup(`project-${currentId}-v${schemaVersionOf(raw)}`, raw);
        return result;
      } catch (error) {
        backup(`project-${currentId}`, raw);
        warnings.push(
          `Couldn't open the saved project (${(error as Error).message}). A backup was kept.`,
        );
      }
    }
  }

  const legacyRaw = localStorage.getItem(LEGACY_KEY);
  if (legacyRaw) {
    try {
      const result = migrateProject(JSON.parse(legacyRaw), registry);
      await repo.save(result.project);
      await repo.setCurrentId(result.project.id);
      localStorage.removeItem(LEGACY_KEY);
      backup("legacy-state", legacyRaw);
      return { project: result.project, warnings: [...warnings, ...result.warnings] };
    } catch (error) {
      backup("legacy-state", legacyRaw);
      localStorage.removeItem(LEGACY_KEY);
      warnings.push(`Couldn't convert the old builder's project (${(error as Error).message}).`);
    }
  }

  const project = createProject(registry);
  await repo.save(project);
  await repo.setCurrentId(project.id);
  return { project, warnings };
}

const schemaVersionOf = (raw: unknown) =>
  typeof raw === "object" && raw && typeof (raw as { schemaVersion?: unknown }).schemaVersion === "number"
    ? (raw as { schemaVersion: number }).schemaVersion
    : 0;

function backup(label: string, raw: unknown) {
  try {
    localStorage.setItem(
      `luxe:backup:${label}:${Date.now()}`,
      typeof raw === "string" ? raw : JSON.stringify(raw),
    );
  } catch {
    // Storage full; nothing more we can do without losing something else.
  }
}
