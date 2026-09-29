import { registry } from "@/blocks/registry";
import { migrateProject, ProjectLoadError } from "@/core/project";
import { buildExport, type ExportTarget } from "@/export/buildExport";
import JSZip from "jszip";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

/** The editor sends only the assets the site uses; this matches its storage budget plus the document. */
const MAX_BODY_BYTES = 30 * 1024 * 1024;
const TARGETS: ExportTarget[] = ["next", "vite"];

export async function POST(req: NextRequest) {
  const raw = await req.text().catch(() => null);
  if (raw === null)
    return NextResponse.json({ error: "Could not read request body." }, { status: 400 });
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Project is too large to export." }, { status: 413 });
  }

  let body: { project?: unknown; target?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const target = body.target as ExportTarget;
  if (!TARGETS.includes(target)) {
    return NextResponse.json(
      { error: `Unknown export target "${String(body.target)}".` },
      { status: 400 },
    );
  }

  let project;
  try {
    project = migrateProject(body.project, registry).project;
  } catch (error) {
    const message = error instanceof ProjectLoadError ? error.message : "Invalid project.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const files = await buildExport(project, target, registry);
    const zip = new JSZip();
    for (const [name, content] of files) zip.file(name, content);
    const buffer = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
    return new NextResponse(buffer as BodyInit, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="site-${target}.zip"`,
      },
    });
  } catch (error) {
    console.error("[export] failed:", error);
    return NextResponse.json({ error: "Export failed. Check the server log." }, { status: 500 });
  }
}
