import { expect, it } from "vitest";
import { registry } from "@/blocks/registry";
import { applyCommand, CommandError } from "@/core/commands";
import { createProject, migrateProject } from "@/core/project";
import { buildExport } from "./buildExport";

it.each(["next", "vite"] as const)(
  "%s packages download files and resolves YouTube links without exporting unused records",
  async (target) => {
    const project = createProject(registry);
    const run = (command: Parameters<typeof applyCommand>[1]) =>
      applyCommand(project, command, { registry });
    run({
      type: "asset.add",
      asset: {
        id: "file_brief",
        type: "file",
        filename: "brief.txt",
        mimeType: "application/octet-stream",
        src: "SGVsbG8=",
        bytes: 5,
      },
    });
    run({
      type: "asset.add",
      asset: {
        id: "video_demo",
        type: "video",
        filename: "Demo",
        provider: "youtube",
        videoId: "dQw4w9WgXcQ",
        src: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      },
    });
    const hero = project.pages[0].sections.find((section) => section.variant === "hero-media")!;
    expect(migrateProject(project, registry).project.assets.file_brief.type).toBe("file");
    run({
      type: "section.updateProps",
      sectionId: hero.id,
      props: {
        primary: { label: "Download", href: "asset:file_brief" },
        secondary: { label: "Watch", href: "asset:video_demo" },
      },
    });
    expect(() => run({ type: "asset.remove", assetId: "file_brief" })).toThrow(CommandError);
    const files = await buildExport(project, target, registry);
    expect(files.get("public/assets/file_brief-brief.txt")?.toString()).toBe("Hello");
    const json = JSON.parse(String(files.get("src/project.json")));
    const content = json.pages[0].sections.find(
      (section: { id: string }) => section.id === hero.id,
    ).props;
    expect(content.primary).toEqual({
      label: "Download",
      href: "/assets/file_brief-brief.txt",
      download: "brief.txt",
    });
    expect(content.secondary.href).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  },
);

it("reports unknown visible blocks instead of silently exporting partial pages", async () => {
  const project = createProject(registry);
  project.pages[0].sections[1].variant = "unknown-block";
  await expect(buildExport(project, "vite", registry)).rejects.toThrow(/unknown-block/);
});
