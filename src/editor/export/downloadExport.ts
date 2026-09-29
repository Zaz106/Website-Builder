import type { ProjectDocument } from "@/core/project";
import { projectAssetRefs, slugify } from "@/core/project";

export type ExportTarget = "next" | "vite";

/** Only images the site uses go over the wire (a replaced upload lingers until reload). */
function exportPayload(project: ProjectDocument): ProjectDocument {
  const used = projectAssetRefs(project);
  const assets = Object.fromEntries(Object.entries(project.assets).filter(([id]) => used.has(id)));
  return { ...project, assets };
}

export async function downloadExport(project: ProjectDocument, target: ExportTarget) {
  const res = await fetch("/api/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ project: exportPayload(project), target }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? `Export failed (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slugify(project.name) || "site"}-${target}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
