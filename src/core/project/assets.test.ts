import { registry } from "@/blocks/registry";
import { assetRef, isSafeHref, isSafeImageSrc, resolveContent } from "@/core/blocks";
import { applyCommand, commandSchema, CommandError } from "@/core/commands";
import { describe, expect, it } from "vitest";
import {
  collectAssetRefs,
  isValidAsset,
  pruneAssets,
  readImageSize,
  sanitizeFilename,
  sniffImageType,
} from "./assets";
import { createProject } from "./factory";
import { migrateProject } from "./migrate";
import type { ImageAsset as Asset } from "./types";

/** A real 1×1 PNG */
const PNG_1PX =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

const bytes = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

function asset(overrides: Partial<Asset> = {}): Asset {
  return {
    id: "img_test",
    type: "image",
    filename: "photo.png",
    mimeType: "image/png",
    width: 1,
    height: 1,
    alt: "",
    src: `data:image/png;base64,${PNG_1PX}`,
    ...overrides,
  };
}

const heroMedia = registry.get("hero-media")!;

describe("image sniffing", () => {
  it("identifies formats by their bytes and reads dimensions", () => {
    const png = bytes(PNG_1PX);
    expect(sniffImageType(png)).toBe("image/png");
    expect(readImageSize(png, "image/png")).toEqual({ width: 1, height: 1 });
    expect(sniffImageType(new TextEncoder().encode("GIF89a\x02\x00\x03\x00"))).toBe("image/gif");
    expect(readImageSize(new TextEncoder().encode("GIF89a\x02\x00\x03\x00"), "image/gif")).toEqual({
      width: 2,
      height: 3,
    });
  });

  it("identifies SVG while rejecting HTML and other content", () => {
    const text = (s: string) => new TextEncoder().encode(s);
    expect(sniffImageType(text('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBe("image/svg+xml");
    expect(sniffImageType(text("<html><script>alert(1)</script>"))).toBe(null);
    expect(sniffImageType(new Uint8Array([0x25, 0x50, 0x44, 0x46]))).toBe(null);
  });
});

describe("asset validation", () => {
  it("accepts a re-encoded raster image", () => {
    expect(isValidAsset(asset())).toBe(true);
  });

  it("accepts sanitised SVG and rejects executable SVG", () => {
    const data = (svg: string) => `data:image/svg+xml;base64,${btoa(svg)}`;
    expect(
      isValidAsset(
        asset({
          filename: "logo.svg",
          mimeType: "image/svg+xml",
          src: data('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h1v1z"/></svg>'),
        }),
      ),
    ).toBe(true);
    expect(
      isValidAsset(
        asset({
          filename: "logo.svg",
          mimeType: "image/svg+xml",
          src: data('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
        }),
      ),
    ).toBe(false);
  });

  it.each([
    ["an SVG data URL", { src: "data:image/svg+xml;base64,PHN2Zy8+", mimeType: "image/svg+xml" }],
    [
      "a MIME type that doesn't match the bytes",
      { src: `data:image/webp;base64,${PNG_1PX}`, mimeType: "image/webp" },
    ],
    ["a remote URL", { src: "https://example.com/a.png" }],
    ["a script URL", { src: "javascript:alert(1)" }],
    ["a path in the filename", { filename: "../../etc/passwd.png" }],
    ["a bad id", { id: "<img onerror>" }],
    ["absurd dimensions", { width: 100_000 }],
  ])("rejects %s", (_, overrides) => {
    expect(isValidAsset(asset(overrides as Partial<Asset>))).toBe(false);
  });

  it("sanitises filenames", () => {
    expect(sanitizeFilename("C:\\Users\\me\\My Photo (1).HEIC", "webp")).toBe("My-Photo-1.webp");
    expect(sanitizeFilename("<script>.png", "webp")).toBe("script.webp");
    expect(sanitizeFilename("....", "jpg")).toBe("image.jpg");
  });
});

describe("asset.add", () => {
  it("stores a valid asset and refuses anything else", () => {
    const project = createProject(registry);
    applyCommand(project, { type: "asset.add", asset: asset() }, { registry });
    expect(project.assets.img_test).toBeDefined();

    const bad = asset({ id: "img_bad", src: "data:image/png;base64,PHN2Zz4=" });
    expect(() => applyCommand(project, { type: "asset.add", asset: bad }, { registry })).toThrow(
      CommandError,
    );
    expect(commandSchema.safeParse({ type: "asset.add", asset: bad }).success).toBe(false);
    expect(commandSchema.safeParse({ type: "asset.add", asset: asset() }).success).toBe(true);
  });

  it("drops invalid images and retains unused Library images when a project loads", () => {
    const project = createProject(registry);
    const section = project.pages[0].sections[1];
    project.assets = {
      used: asset({ id: "used" }),
      unused: asset({ id: "unused" }),
      evil: asset({ id: "evil", src: "data:image/svg+xml;base64,PHN2Zz4=" }),
    };
    section.props = { ...section.props, image: { src: assetRef("used"), alt: "" } };
    expect(collectAssetRefs(project.pages[0].sections)).toEqual(new Set(["used"]));

    const loaded = migrateProject(structuredClone(project), registry);
    expect(Object.keys(loaded.project.assets)).toEqual(["used", "unused"]);
    expect(loaded.warnings.some((w) => w.includes("failed validation"))).toBe(true);
    expect(pruneAssets(loaded.project)).toEqual({ invalid: 0, unused: 0 });
  });
});

describe("split CTA image migration", () => {
  it("moves the old free-text imageUrl into an image field", () => {
    const project = createProject(registry);
    project.pages[0].sections.splice(1, 0, {
      id: "sec_cta",
      type: "cta",
      variant: "cta-split",
      version: 1,
      props: { heading: "Hi", imageUrl: "https://x.com/a.jpg" },
    });
    const { project: loaded } = migrateProject(project, registry);
    const cta = loaded.pages[0].sections.find((s) => s.id === "sec_cta")!;
    expect(cta.version).toBe(2);
    expect(cta.props).toEqual({ heading: "Hi", image: { src: "https://x.com/a.jpg", alt: "" } });
  });
});

describe("content sanitising", () => {
  it("only lets safe image sources through", () => {
    for (const ok of ["", "/images/a.png", "https://x.com/a.png", "asset:img_1"])
      expect(isSafeImageSrc(ok), ok).toBe(true);
    for (const bad of [
      "javascript:alert(1)",
      "data:image/svg+xml;base64,PHN2Zz4=",
      "//evil.com/a.png",
      "asset:../../x",
      "https://x.com/a.png\u0000",
      "blob:https://x.com/1",
    ])
      expect(isSafeImageSrc(bad), bad).toBe(false);
  });

  it("blocks script links, including obfuscated ones", () => {
    expect(isSafeHref("/about")).toBe(true);
    expect(isSafeHref("mailto:a@b.co")).toBe(true);
    expect(isSafeHref("JaVa\tScRiPt:alert(1)")).toBe(false);
    expect(isSafeHref(" javascript:alert(1)")).toBe(false);
  });

  it("falls back to defaults for unsafe URLs and resolves asset references", () => {
    const content = resolveContent(
      heroMedia,
      {
        image: { src: "javascript:alert(1)", alt: "x" },
        primary: { label: "Go", href: "javascript:alert(1)" },
      },
      { asset: () => undefined },
    );
    expect((content.image as { src: string }).src).toBe(heroMedia.fields.image.default.src);
    expect((content.primary as { href: string }).href).toBe("#");

    const withAsset = resolveContent(
      heroMedia,
      { image: { src: assetRef("img_1"), alt: "" } },
      { asset: (id) => (id === "img_1" ? "data:image/png;base64,AAAA" : undefined) },
    );
    expect((withAsset.image as { src: string }).src).toBe("data:image/png;base64,AAAA");

    const unresolved = resolveContent(heroMedia, { image: { src: assetRef("img_1"), alt: "" } });
    expect((unresolved.image as { src: string }).src).toBe(assetRef("img_1"));
  });

  it("refuses to store script URLs but allows half-typed ones", () => {
    const project = createProject(registry);
    const section = project.pages[0].sections.find((s) => s.variant === "hero-media")!;
    const update = (image: unknown) =>
      applyCommand(
        project,
        { type: "section.updateProps", sectionId: section.id, props: { image } },
        { registry },
      );
    update({ src: "https:", alt: "" });
    expect((section.props.image as { src: string }).src).toBe("https:");
    update({ src: "javascript:alert(1)", alt: "" });
    expect((section.props.image as { src: string }).src).toBe("https:");
  });
});
