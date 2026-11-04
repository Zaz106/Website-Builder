import { FONTS, isFontName } from "@/core/theme/fonts";

/** Server-only catalog key; font rendering never depends on this endpoint. */
export async function GET() {
  const key = process.env.GOOGLE_FONTS_API_KEY;
  const weights = Object.fromEntries(FONTS.map((f) => [f.name, f.weights]));
  if (!key) return Response.json({ families: FONTS.map((f) => f.name), weights, catalog: false });
  try {
    const response = await fetch(
      `https://www.googleapis.com/webfonts/v1/webfonts?sort=alpha&key=${encodeURIComponent(key)}`,
      { next: { revalidate: 86400 }, signal: AbortSignal.timeout(8000) },
    );
    if (!response.ok) throw new Error("Catalog unavailable");
    const data = (await response.json()) as { items?: { family: string; variants?: string[] }[] };
    for (const item of data.items ?? [])
      if (isFontName(item.family)) {
        const supported = (item.variants ?? [])
          .filter((v) => v === "regular" || /^[1-9]00$/.test(v))
          .map((v) => (v === "regular" ? 400 : Number(v)));
        if (supported.length) weights[item.family] = supported;
      }
    return Response.json({ families: Object.keys(weights), weights, catalog: true });
  } catch {
    return Response.json({ families: FONTS.map((f) => f.name), weights, catalog: false });
  }
}
