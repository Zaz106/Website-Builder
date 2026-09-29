/**
 * What a block may point an <img> or <a> at. Enforced when content is resolved, so a hand-edited
 * document, an AI response or an import can never make a block render a script URL.
 * Copied verbatim into exports; keep it dependency-free.
 */

/** Uploaded images are stored in `project.assets` and referenced from fields as `asset:<id>`. */
export const ASSET_REF_PREFIX = "asset:";

const ASSET_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** Resolves an asset id to a URL the browser can load (a data URL in the editor, a file in exports). */
export type AssetResolver = (id: string) => string | undefined;

export const assetRef = (id: string) => `${ASSET_REF_PREFIX}${id}`;

export function isAssetId(id: string): boolean {
  return ASSET_ID.test(id);
}

/** The asset id in an `asset:<id>` reference, or null for anything else. */
export function assetIdOf(src: string): string | null {
  if (!src.startsWith(ASSET_REF_PREFIX)) return null;
  const id = src.slice(ASSET_REF_PREFIX.length);
  return isAssetId(id) ? id : null;
}

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

/** Browsers ignore whitespace and control characters inside a scheme ("java\tscript:"). */
function schemeOf(value: string): string | null {
  let compact = "";
  for (const ch of value) {
    const code = ch.charCodeAt(0);
    if (code > 0x20 && code !== 0x7f) compact += ch;
  }
  const match = /^([a-z][a-z0-9+.-]*):/i.exec(compact);
  return match ? match[1].toLowerCase() : null;
}

const DANGEROUS_SCHEMES = new Set(["javascript", "vbscript", "data", "file", "blob"]);

/** True for values that are unsafe even half-typed (a field may hold "https:/" while typing). */
export function hasDangerousScheme(value: string): boolean {
  const scheme = schemeOf(value);
  return scheme !== null && DANGEROUS_SCHEMES.has(scheme);
}

/**
 * Image sources a field may hold: nothing, an uploaded asset, a site-relative path or an http(s)
 * URL. Inline data (data:, blob:) is refused here; uploads go through the asset pipeline instead,
 * which re-encodes the pixels.
 */
export function isSafeImageSrc(src: string): boolean {
  if (src === "") return true;
  if (hasControlChars(src) || src.includes("\\")) return false;
  if (src.startsWith(ASSET_REF_PREFIX)) return assetIdOf(src) !== null;
  if (src.startsWith("/")) return !src.startsWith("//");
  try {
    const url = new URL(src);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/** Links may be relative, anchors or any scheme except the script-capable ones. */
export function isSafeHref(href: string): boolean {
  return !hasDangerousScheme(href);
}
