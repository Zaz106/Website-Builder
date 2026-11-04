import { ASSET_REF_PREFIX, isAssetId } from "../blocks/media";
import type { Asset, ImageAsset, ProjectDocument } from "./types";

/**
 * Uploaded images. Files are never stored as given: the editor decodes them and re-encodes the
 * pixels (dropping metadata and anything smuggled inside), and every layer below re-checks the
 * result. Raster formats are re-encoded; SVG is accepted only after strict sanitisation.
 */

/** Formats accepted from the user's computer, by MIME type. */
export const UPLOAD_IMAGE_TYPES = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
} as const;

export type UploadImageType = keyof typeof UPLOAD_IMAGE_TYPES;

/** Formats a stored asset may be in: whatever the re-encoder produces. */
export const STORED_IMAGE_TYPES = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/svg+xml": "svg",
} as const;

export type StoredImageType = keyof typeof STORED_IMAGE_TYPES;

export const MAX_ASSET_EDGE = 4096;
/** Longest data URL a stored asset may have (~1.5 MB of image data). */
export const MAX_ASSET_DATA_URL = 2_000_000;
const MAX_FILENAME = 100;
const MAX_ALT = 500;

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  bytes.length >= offset + signature.length && signature.every((b, i) => bytes[offset + i] === b);

const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));

/** The image format according to the file's own bytes; the extension and MIME type can lie. */
export function sniffImageType(bytes: Uint8Array): UploadImageType | null {
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, ascii("GIF87a")) || startsWith(bytes, ascii("GIF89a"))) return "image/gif";
  if (startsWith(bytes, ascii("RIFF")) && startsWith(bytes, ascii("WEBP"), 8)) return "image/webp";
  const text = new TextDecoder()
    .decode(bytes.slice(0, 1024))
    .replace(/^\uFEFF/, "")
    .trimStart();
  if (/^(?:<\?xml[^>]*>\s*)?<svg(?:\s|>)/i.test(text)) return "image/svg+xml";
  return null;
}

const u16be = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const u16le = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8);
const u24le = (b: Uint8Array, i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
const u32be = (b: Uint8Array, i: number) =>
  ((b[i] << 24) >>> 0) + ((b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]);

/**
 * Pixel dimensions read from the header, without decoding. Lets the editor refuse
 * decompression bombs (a small file that expands to gigabytes of pixels) before decoding.
 */
export function readImageSize(
  bytes: Uint8Array,
  type: UploadImageType,
): { width: number; height: number } | null {
  switch (type) {
    case "image/svg+xml":
      return null;
    case "image/png":
      if (bytes.length < 24 || !startsWith(bytes, ascii("IHDR"), 12)) return null;
      return { width: u32be(bytes, 16), height: u32be(bytes, 20) };
    case "image/gif":
      if (bytes.length < 10) return null;
      return { width: u16le(bytes, 6), height: u16le(bytes, 8) };
    case "image/webp": {
      if (bytes.length < 30) return null;
      if (startsWith(bytes, ascii("VP8X"), 12))
        return { width: u24le(bytes, 24) + 1, height: u24le(bytes, 27) + 1 };
      if (startsWith(bytes, ascii("VP8L"), 12)) {
        const bits = bytes[21] | (bytes[22] << 8) | (bytes[23] << 16) | (bytes[24] << 24);
        return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      }
      if (startsWith(bytes, ascii("VP8 "), 12))
        return { width: u16le(bytes, 26) & 0x3fff, height: u16le(bytes, 28) & 0x3fff };
      return null;
    }
    case "image/jpeg": {
      let i = 2;
      while (i + 9 < bytes.length) {
        if (bytes[i] !== 0xff) return null;
        const marker = bytes[i + 1];
        if (marker === 0xff) {
          i++;
          continue;
        }
        // SOF0–SOF15, excluding DHT (C4), JPG (C8) and DAC (CC)
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
          return { height: u16be(bytes, i + 5), width: u16be(bytes, i + 7) };
        if (marker === 0xd9 || marker === 0xda) return null;
        i += 2 + u16be(bytes, i + 2);
      }
      return null;
    }
  }
}

const DATA_URL = /^data:(image\/(?:webp|jpeg|png|svg\+xml));base64,([A-Za-z0-9+/]+={0,2})$/;

function isSafeSvg(base64: string): boolean {
  try {
    const text = new TextDecoder().decode(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)));
    if (!/^(?:\s*<\?xml[^>]*>\s*)?<svg(?:\s|>)/i.test(text)) return false;
    return !/(?:<\s*(?:script|foreignObject|iframe|object|embed|style|link)\b|\son[a-z]+\s*=|javascript:|url\s*\(|(?:href|xlink:href|src)\s*=\s*["'](?!#))/i.test(
      text,
    );
  } catch {
    return false;
  }
}

function decodeBase64Prefix(base64: string, bytes: number): Uint8Array {
  const chunk = base64.slice(0, Math.ceil(bytes / 3) * 4);
  const binary = atob(chunk);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

/** The MIME type and payload of a stored asset's data URL, if it's one we'd accept. */
export function parseAssetDataUrl(
  src: string,
): { mimeType: StoredImageType; base64: string } | null {
  if (src.length > MAX_ASSET_DATA_URL) return null;
  const match = DATA_URL.exec(src);
  if (!match || match[2].length % 4 !== 0) return null;
  const mimeType = match[1] as StoredImageType;
  try {
    if (mimeType === "image/svg+xml") {
      if (!isSafeSvg(match[2])) return null;
    } else if (sniffImageType(decodeBase64Prefix(match[2], 16)) !== mimeType) return null;
  } catch {
    return null;
  }
  return { mimeType, base64: match[2] };
}

/** Keeps a filename to letters, digits, dashes and one extension, so it's safe on any disk or URL. */
export function sanitizeFilename(name: string, extension: string): string {
  const base = name
    .replace(/^.*[\\/]/, "")
    .replace(/\.[^.]*$/, "")
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_FILENAME - extension.length - 1);
  return `${base || "image"}.${extension}`;
}

const isDimension = (n: unknown) =>
  typeof n === "number" && Number.isInteger(n) && n > 0 && n <= MAX_ASSET_EDGE;

/** Full check of an asset from any source: the editor, an import, the AI or a saved document. */
export function isValidAsset(value: unknown): value is Asset {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.id !== "string" || !isAssetId(candidate.id)) return false;
  if (candidate.type === "video")
    return (
      candidate.provider === "youtube" &&
      typeof candidate.videoId === "string" &&
      /^[A-Za-z0-9_-]{11}$/.test(candidate.videoId) &&
      candidate.src === `https://www.youtube.com/watch?v=${candidate.videoId}` &&
      typeof candidate.filename === "string" &&
      candidate.filename.length > 0 &&
      candidate.filename.length <= 100
    );
  if (candidate.type === "file") {
    if (
      candidate.mimeType !== "application/octet-stream" ||
      typeof candidate.src !== "string" ||
      typeof candidate.filename !== "string" ||
      !/^[A-Za-z0-9_-]+\.(?:pdf|txt|csv|zip)$/.test(candidate.filename)
    )
      return false;
    if (
      typeof candidate.bytes !== "number" ||
      !Number.isInteger(candidate.bytes) ||
      candidate.bytes <= 0 ||
      candidate.bytes > 2_000_000 ||
      candidate.src.length > 2_700_000
    )
      return false;
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(candidate.src) || candidate.src.length % 4) return false;
    try {
      return atob(candidate.src).length === candidate.bytes;
    } catch {
      return false;
    }
  }
  const a = value as Partial<ImageAsset>;
  if (typeof a.id !== "string" || !isAssetId(a.id) || a.type !== "image") return false;
  if (!isDimension(a.width) || !isDimension(a.height)) return false;
  if (typeof a.alt !== "string" || a.alt.length > MAX_ALT) return false;
  if (typeof a.src !== "string" || typeof a.mimeType !== "string") return false;
  const data = parseAssetDataUrl(a.src);
  if (!data || data.mimeType !== a.mimeType) return false;
  if (typeof a.filename !== "string" || a.filename.length > MAX_FILENAME) return false;
  if (a.filename !== sanitizeFilename(a.filename, STORED_IMAGE_TYPES[data.mimeType])) return false;
  if (a.focalPoint !== undefined) {
    const { x, y } = a.focalPoint;
    if (![x, y].every((n) => typeof n === "number" && n >= 0 && n <= 1)) return false;
  }
  return true;
}

const REF_PATTERN = new RegExp(`"${ASSET_REF_PREFIX}([A-Za-z0-9_-]{1,64})"`, "g");

type WithContent = { props: Record<string, unknown>; overrides?: unknown };

/** Ids of assets referenced anywhere in the given sections' props or overrides (background images). */
export function collectAssetRefs(sections: WithContent[]): Set<string> {
  const ids = new Set<string>();
  for (const section of sections) {
    const json = JSON.stringify([section.props, section.overrides ?? null]);
    for (const match of json.matchAll(REF_PATTERN)) ids.add(match[1]);
  }
  return ids;
}

/** Every asset the project refers to: pages and shared components. */
export function projectAssetRefs(
  project: Pick<ProjectDocument, "pages" | "shared"> & Partial<Pick<ProjectDocument, "theme">>,
): Set<string> {
  return collectAssetRefs([
    ...project.pages.flatMap((p) => p.sections),
    ...Object.values(project.shared),
    { props: project.theme?.brand?.logos ?? {} },
  ]);
}

/** Characters the project's assets take up in storage. */
export function assetStorageSize(project: ProjectDocument): number {
  return Object.values(project.assets).reduce((sum, asset) => sum + asset.src.length, 0);
}

/**
 * Drops invalid records only. Valid unused uploads remain in the Library until explicitly removed.
 */
export function pruneAssets(project: ProjectDocument): { invalid: number; unused: number } {
  let invalid = 0;
  const unused = 0;
  for (const [key, asset] of Object.entries(project.assets)) {
    if (!isValidAsset(asset) || asset.id !== key) invalid++;
    else continue;
    delete project.assets[key];
  }
  return { invalid, unused };
}
