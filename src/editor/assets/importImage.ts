import {
  assetStorageSize,
  createId,
  isValidAsset,
  MAX_ASSET_DATA_URL,
  readImageSize,
  sanitizeFilename,
  sniffImageType,
  STORED_IMAGE_TYPES,
  UPLOAD_IMAGE_TYPES,
  type ImageAsset,
  type ProjectDocument,
  type StoredImageType,
  type UploadImageType,
} from "@/core/project";

export const UPLOAD_ACCEPT = Object.keys(UPLOAD_IMAGE_TYPES).join(",");

const MAX_FILE_BYTES = 10 * 1024 * 1024;
/** Refuse to decode anything bigger: a tiny file can claim gigapixel dimensions. */
const MAX_SOURCE_PIXELS = 50_000_000;
const MAX_SOURCE_EDGE = 16_384;
/** Uploads are scaled down to this on their longest edge; plenty for a full-width hero. */
const TARGET_EDGE = 2000;
/** Projects live in IndexedDB; this keeps the export request (see /api/export) within its limit. */
const ASSET_BUDGET = 25_000_000;

export class UploadError extends Error {}

/**
 * Turns a user's file into a safe, self-contained asset. The file is only trusted as far as its
 * decoded pixels: they're redrawn onto a canvas and re-encoded, so metadata (GPS, camera info),
 * trailing payloads and polyglot tricks never reach the document.
 */
export async function importImage(file: File, project: ProjectDocument): Promise<ImageAsset> {
  if (!(file.type in UPLOAD_IMAGE_TYPES))
    throw new UploadError("Only PNG, JPEG, WebP, GIF or SVG images can be uploaded.");
  if (file.size === 0) throw new UploadError("That file is empty.");
  if (file.size > MAX_FILE_BYTES) throw new UploadError("Images must be 10 MB or smaller.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImageType(bytes);
  if (!type) throw new UploadError("That file isn't a valid image.");
  if (type !== file.type) throw new UploadError("That file's contents don't match its type.");

  if (type === "image/svg+xml") return importSvg(bytes, file, project);

  const size = readImageSize(bytes, type);
  if (!size || size.width < 1 || size.height < 1)
    throw new UploadError("That image couldn't be read.");
  if (
    size.width > MAX_SOURCE_EDGE ||
    size.height > MAX_SOURCE_EDGE ||
    size.width * size.height > MAX_SOURCE_PIXELS
  )
    throw new UploadError("That image's dimensions are too large.");

  const bitmap = await decode(bytes, type);
  try {
    const encoded = await reencode(bitmap);
    const asset: ImageAsset = {
      id: createId("img"),
      type: "image",
      filename: sanitizeFilename(file.name, STORED_IMAGE_TYPES[encoded.mimeType]),
      mimeType: encoded.mimeType,
      width: encoded.width,
      height: encoded.height,
      alt: "",
      src: encoded.src,
    };
    if (!isValidAsset(asset)) throw new UploadError("That image couldn't be processed.");
    if (assetStorageSize(project) + asset.src.length > ASSET_BUDGET)
      throw new UploadError(
        "Image storage is full. Delete unused images in the Library tab or use an image URL instead.",
      );
    return asset;
  } finally {
    bitmap.close();
  }
}

async function importSvg(
  bytes: Uint8Array,
  file: File,
  project: ProjectDocument,
): Promise<ImageAsset> {
  const document = new DOMParser().parseFromString(
    new TextDecoder().decode(bytes),
    "image/svg+xml",
  );
  const root = document.documentElement;
  if (root.localName !== "svg" || document.querySelector("parsererror"))
    throw new UploadError("That SVG couldn't be read.");
  if (document.querySelector("script, foreignObject, iframe, object, embed, style, link"))
    throw new UploadError("That SVG contains unsupported content.");
  for (const element of [root, ...Array.from(root.querySelectorAll("*"))]) {
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim();
      if (name.startsWith("on") || name === "style" || /(?:javascript:|url\s*\()/i.test(value))
        element.removeAttribute(attribute.name);
      if ((name === "href" || name === "xlink:href" || name === "src") && !value.startsWith("#"))
        element.removeAttribute(attribute.name);
    }
  }
  const viewBox = root.getAttribute("viewBox")?.trim().split(/[ ,]+/).map(Number);
  const numeric = (name: string) => Number.parseFloat(root.getAttribute(name) ?? "");
  const width = Math.round(numeric("width") || (viewBox?.length === 4 ? viewBox[2] : 512));
  const height = Math.round(numeric("height") || (viewBox?.length === 4 ? viewBox[3] : 512));
  if (width < 1 || height < 1 || width > 4096 || height > 4096)
    throw new UploadError("That SVG's dimensions are too large.");
  const blob = new Blob([new XMLSerializer().serializeToString(root)], { type: "image/svg+xml" });
  const src = await toDataUrl(blob);
  const asset: ImageAsset = {
    id: createId("img"),
    type: "image",
    filename: sanitizeFilename(file.name, "svg"),
    mimeType: "image/svg+xml",
    width,
    height,
    alt: "",
    src,
  };
  if (!isValidAsset(asset)) throw new UploadError("That SVG couldn't be processed.");
  if (assetStorageSize(project) + src.length > ASSET_BUDGET)
    throw new UploadError(
      "Image storage is full. Delete unused images in the Library tab or use an image URL instead.",
    );
  return asset;
}

async function decode(bytes: Uint8Array, type: UploadImageType): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(new Blob([bytes as BlobPart], { type }));
  } catch {
    throw new UploadError("That image couldn't be read.");
  }
}

type Encoded = { src: string; mimeType: StoredImageType; width: number; height: number };

/** Redraws the pixels and encodes them as WebP (JPEG where unsupported), shrinking until they fit. */
async function reencode(bitmap: ImageBitmap): Promise<Encoded> {
  let edge = TARGET_EDGE;
  let quality = 0.86;
  for (let attempt = 0; attempt < 6; attempt++) {
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    let blob = await draw(bitmap, width, height, "image/webp", quality);
    if (blob?.type !== "image/webp")
      blob = await draw(bitmap, width, height, "image/jpeg", quality);
    if (!blob || !(blob.type in STORED_IMAGE_TYPES))
      throw new UploadError("Your browser couldn't process that image.");

    const src = await toDataUrl(blob);
    if (src.length <= MAX_ASSET_DATA_URL)
      return { src, mimeType: blob.type as StoredImageType, width, height };
    edge = Math.round(edge * 0.8);
    quality = Math.max(0.6, quality - 0.08);
  }
  throw new UploadError("That image is too detailed to store. Try a smaller one.");
}

function draw(
  bitmap: ImageBitmap,
  width: number,
  height: number,
  type: "image/webp" | "image/jpeg",
  quality: number,
): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  if (type === "image/jpeg") {
    // JPEG has no transparency; flatten onto white rather than black.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new UploadError("That image couldn't be processed."));
    reader.readAsDataURL(blob);
  });
}
