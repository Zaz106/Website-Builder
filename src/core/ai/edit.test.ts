import { registry } from "@/blocks/registry";
import { applyCommand } from "@/core/commands";
import { createProject } from "@/core/project";
import { describe, expect, it } from "vitest";
import { buildEditContext, buildEditPrompt, editContextSchema, parseEditResponse } from "./edit";

function setup() {
  const project = createProject(registry);
  applyCommand(project, { type: "page.add", name: "Contact", pageId: "contact" }, { registry });
  const page = project.pages[0];
  const hero = page.sections.find((s) => s.variant === "hero-media")!;
  const context = buildEditContext(project, page.id, registry);
  let n = 0;
  const parse = (reply: unknown) =>
    parseEditResponse(JSON.stringify(reply), context, registry, () => `new_${++n}`);
  return { project, page, hero, context, parse };
}

describe("AI edit context", () => {
  it("is valid, compact and describes the page", () => {
    const { context, hero } = setup();
    expect(editContextSchema.safeParse(context).success).toBe(true);
    const section = context.sections.find((s) => s.id === hero.id)!;
    expect(section.props).toHaveProperty("heading");
    expect(section.props).not.toHaveProperty("image");
    const prompt = buildEditPrompt("Make it punchier", context, registry);
    expect(prompt).toContain(hero.id);
    expect(prompt).toContain('"contact" Contact');
    expect(prompt).toContain("Make it punchier");
  });
});

describe("AI edit response", () => {
  it("turns allowed actions into commands that apply", () => {
    const { project, hero, parse } = setup();
    const { summary, commands } = parse({
      summary: "Punchier hero",
      actions: [
        {
          do: "setContent",
          section: hero.id,
          props: {
            heading: "Ship <b>faster</b>",
            primary: { label: "Talk to us", href: "page:contact" },
            notAField: "x",
          },
        },
        { do: "setStyles", styles: { button: { radius: 0 }, heading: { size: 999 } } },
        {
          do: "styleSection",
          section: hero.id,
          background: { color: "#101010", image: "https://evil.example/x.png" },
          layout: { spaceTop: 40 },
          elements: { heading: { color: "accent", size: 64 }, primary: { padding: 30 }, nope: { size: 20 } },
        },
        { do: "setSiteLayout", width: 1100 },
        { do: "addSection", variant: "faq-b", index: 2, id: "new1" },
        { do: "setContent", section: "new1", props: { title: "Questions" } },
        { do: "setSeo", title: "Acme", description: "We ship." },
      ],
    });
    expect(summary).toBe("Punchier hero");
    expect(commands.map((c) => c.type)).toEqual([
      "section.updateProps",
      "theme.update",
      "section.setOverrides",
      "theme.update",
      "section.add",
      "section.updateProps",
      "page.update",
    ]);
    for (const cmd of commands) applyCommand(project, cmd, { registry });
    expect(hero.props.heading).toBe("Ship faster");
    expect(hero.props).not.toHaveProperty("notAField");
    expect((hero.props.primary as { href: string }).href).toBe("page:contact");
    expect(hero.overrides?.background).toEqual({ color: "#101010" });
    expect(hero.overrides?.layout).toEqual({ spaceTop: 40 });
    expect(hero.overrides?.slots).toEqual({
      heading: { color: "accent", size: 64 },
      primary: { padding: 30 },
    });
    expect(project.theme.styles.button).toMatchObject({ radius: 0 });
    expect(project.theme.styles.heading).toBeUndefined();
    expect(project.theme.layout.width).toBe(1100);
    expect(project.pages[0].sections.find((s) => s.id === "new_1")?.props.title).toBe("Questions");
  });

  it("drops unknown sections, bad values and actions outside the vocabulary", () => {
    const { hero, parse } = setup();
    const { commands } = parse({
      actions: [
        { do: "setContent", section: "nope", props: { heading: "x" } },
        { do: "setContent", section: hero.id, props: { primary: { label: "x", href: "javascript:alert(1)" } } },
        { do: "setLayout", section: hero.id, variant: "faq-b" },
        { do: "setStyles", styles: { button: { radius: 999 }, nope: { size: 20 } } },
        { do: "setSiteLayout", width: 99999 },
        { do: "setColors", colors: { accent: "red" } },
        { do: "applyKit", kit: "Nope" },
        { do: "runScript", code: "alert(1)" },
        { do: "removeSection", section: "nope" },
      ],
    });
    // The javascript: href is dropped but the label survives.
    expect(commands).toEqual([
      {
        type: "section.updateProps",
        sectionId: hero.id,
        props: { primary: { label: "x", href: "#" } },
      },
    ]);
  });

  it("rejects replies that aren't JSON objects", () => {
    const { context } = setup();
    expect(() => parseEditResponse("not json", context, registry)).toThrow();
    expect(() => parseEditResponse("[1,2]", context, registry)).toThrow();
  });
});
