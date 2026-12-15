// Creative uploads (S-local-124): images and video only, recognised from the file's first bytes
// (never from the name or the browser's type). Returns the stored MIME type and extension.

export const MEDIA_EXTS = ["jpg", "png", "gif", "webp", "heic", "mp4", "mov", "webm"] as const;
export type MediaExt = (typeof MEDIA_EXTS)[number];
export type MediaKind = { mime: string; ext: MediaExt; kind: "image" | "video" };

const at = (b: Uint8Array, offset: number, sig: readonly number[]) => sig.every((v, i) => b[offset + i] === v);
const ascii = (b: Uint8Array, offset: number, text: string) => at(b, offset, [...text].map((c) => c.charCodeAt(0)));

export function detectMedia(b: Uint8Array): MediaKind | null {
  if (at(b, 0, [0xff, 0xd8, 0xff])) return { mime: "image/jpeg", ext: "jpg", kind: "image" };
  if (at(b, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: "image/png", ext: "png", kind: "image" };
  if (ascii(b, 0, "GIF87a") || ascii(b, 0, "GIF89a")) return { mime: "image/gif", ext: "gif", kind: "image" };
  if (ascii(b, 0, "RIFF") && ascii(b, 8, "WEBP")) return { mime: "image/webp", ext: "webp", kind: "image" };
  if (ascii(b, 4, "ftyp")) {
    const brand = String.fromCharCode(...b.slice(8, 12));
    if (/^(heic|heix|mif1|msf1)$/.test(brand)) return { mime: "image/heic", ext: "heic", kind: "image" };
    if (brand === "qt  ") return { mime: "video/quicktime", ext: "mov", kind: "video" };
    return { mime: "video/mp4", ext: "mp4", kind: "video" };
  }
  if (at(b, 0, [0x1a, 0x45, 0xdf, 0xa3])) return { mime: "video/webm", ext: "webm", kind: "video" };
  return null;
}

export function isVideoType(mime: string): boolean {
  return mime.startsWith("video/");
}
