export type FontCategory = "sans-serif" | "serif";

export type FontOption = {
  name: string;
  category: FontCategory;
  /** "google" fonts load from Google Fonts; "local" fonts ship as files in /public/fonts */
  source: "google" | "local";
  weights: readonly number[];
};

export const FONTS: readonly FontOption[] = [
  { name: "Satoshi", category: "sans-serif", source: "local", weights: [300, 400, 500, 700, 900] },
  { name: "Inter", category: "sans-serif", source: "google", weights: [400, 500, 600, 700] },
  {
    name: "Plus Jakarta Sans",
    category: "sans-serif",
    source: "google",
    weights: [400, 500, 600, 700],
  },
  { name: "Poppins", category: "sans-serif", source: "google", weights: [400, 500, 600, 700] },
  { name: "DM Sans", category: "sans-serif", source: "google", weights: [400, 500, 600, 700] },
  {
    name: "Space Grotesk",
    category: "sans-serif",
    source: "google",
    weights: [400, 500, 600, 700],
  },
  { name: "Montserrat", category: "sans-serif", source: "google", weights: [400, 500, 600, 700] },
  { name: "Raleway", category: "sans-serif", source: "google", weights: [400, 500, 600, 700] },
  { name: "Open Sans", category: "sans-serif", source: "google", weights: [400, 500, 600, 700] },
  { name: "Playfair Display", category: "serif", source: "google", weights: [400, 500, 600, 700] },
  { name: "Lora", category: "serif", source: "google", weights: [400, 500, 600, 700] },
  { name: "Merriweather", category: "serif", source: "google", weights: [400, 700] },
];

export const LOCAL_FONT_FILES: Record<string, { file: string; weight: number }[]> = {
  Satoshi: [
    { file: "Satoshi-Light.otf", weight: 300 },
    { file: "Satoshi-Regular.otf", weight: 400 },
    { file: "Satoshi-Medium.otf", weight: 500 },
    { file: "Satoshi-Bold.otf", weight: 700 },
    { file: "Satoshi-Black.otf", weight: 900 },
  ],
};

export function findFont(name: string): FontOption | undefined {
  return FONTS.find((f) => f.name === name);
}
export const isFontName = (name: unknown): name is string =>
  typeof name === "string" && /^[A-Za-z][A-Za-z0-9 -]{0,79}$/.test(name);

/** CSS font-family value with a sensible fallback. */
export function fontStack(name: string): string {
  if (!isFontName(name)) name = "Inter";
  const category = findFont(name)?.category ?? "sans-serif";
  const fallback = category === "serif" ? "Georgia, serif" : "system-ui, -apple-system, sans-serif";
  return `"${name}", ${fallback}`;
}

/** Google Fonts stylesheet URL for the given families, or null if none of them are Google fonts. */
export function googleFontsHref(
  names: readonly string[],
  weights: Record<string, number[]> = {},
): string | null {
  const families = [...new Set(names)]
    .filter(isFontName)
    .filter((name) => findFont(name)?.source !== "local")
    .map((name) => {
      const font = findFont(name);
      const available = [...new Set(weights[name] ?? font?.weights ?? [400])]
        .filter((w) => Number.isInteger(w) && w >= 100 && w <= 900)
        .sort((a, b) => a - b);
      return `family=${encodeURIComponent(name).replace(/%20/g, "+")}:wght@${(available.length ? available : [400]).join(";")}`;
    });
  return families.length
    ? `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap`
    : null;
}

export function localFontFaceCss(names: readonly string[], urlPrefix = "/fonts/"): string {
  return [...new Set(names)]
    .flatMap((name) =>
      (LOCAL_FONT_FILES[name] ?? []).map(
        ({ file, weight }) =>
          `@font-face {\n  font-family: "${name}";\n  src: url("${urlPrefix}${file}") format("opentype");\n  font-weight: ${weight};\n  font-style: normal;\n  font-display: swap;\n}`,
      ),
    )
    .join("\n\n");
}

/** Font families referenced by nested theme/override data, plus the site's two base families. */
export function collectFontNames(value: unknown, base: readonly string[] = []): string[] {
  const found = new Set(base);
  const visit = (node: unknown, key?: string) => {
    if (key === "font" && isFontName(node)) found.add(node);
    else if (Array.isArray(node)) node.forEach((item) => visit(item));
    else if (node && typeof node === "object")
      Object.entries(node).forEach(([childKey, child]) => visit(child, childKey));
  };
  visit(value);
  return [...found];
}
