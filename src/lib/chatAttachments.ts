/**
 * Вложения в ИИ-чат: фото, PDF и текстовые файлы.
 *
 * Защита:
 * - тип определяется по содержимому (сигнатуре), а не по имени или
 *   Content-Type от браузера — переименованный exe не пройдёт как png;
 * - текстовые файлы обязаны быть корректным UTF-8 без нулевых байтов;
 * - лимиты на число, размер каждого и общий размер;
 * - имя очищается от путей и управляющих символов;
 * - байты файла уходят только в Gemini для этого сообщения и не
 *   сохраняются: в историю пишутся имя, тип и размер.
 */

export const ATTACH_LIMITS = { count: 4, fileBytes: 5 * 1024 * 1024, totalBytes: 10 * 1024 * 1024 } as const;
/** Потолок всего запроса с вложениями: файлы + текст + служебные поля multipart. */
export const ATTACH_REQUEST_BYTES = ATTACH_LIMITS.totalBytes + 64 * 1024;

export const TEXT_EXTENSIONS = ["txt", "md", "csv", "json", "py", "js", "ts", "tsx", "jsx", "java", "c", "cpp", "h", "cs", "go", "rs", "kt", "swift", "php", "rb", "sql", "html", "css", "xml", "yaml", "yml", "sh"] as const;
/** Для input accept в браузере (подсказка, не защита). */
export const ATTACH_ACCEPT = ["image/png", "image/jpeg", "image/webp", "image/heic", "image/heif", "application/pdf", ...TEXT_EXTENSIONS.map((e) => "." + e)].join(",");

export type AttachmentMeta = { name: string; mime: string; size: number; kind: "image" | "pdf" | "text" };
export type AttachmentPart = { mime: string; data: string };

export class AttachmentError extends Error {}

const HEIF_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"]);
const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.subarray(from, to));

/** Настоящий тип файла по первым байтам. null — не поддерживаем. */
export function sniff(b: Uint8Array): { mime: string; kind: "image" | "pdf" } | null {
  if (b.length >= 8 && b[0] === 0x89 && ascii(b, 1, 4) === "PNG" && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return { mime: "image/png", kind: "image" };
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: "image/jpeg", kind: "image" };
  if (b.length >= 12 && ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") return { mime: "image/webp", kind: "image" };
  if (b.length >= 12 && ascii(b, 4, 8) === "ftyp" && HEIF_BRANDS.has(ascii(b, 8, 12))) return { mime: ascii(b, 8, 12) === "mif1" || ascii(b, 8, 12) === "msf1" ? "image/heif" : "image/heic", kind: "image" };
  if (b.length >= 5 && ascii(b, 0, 5) === "%PDF-") return { mime: "application/pdf", kind: "pdf" };
  return null;
}

export function cleanName(raw: string): string {
  const base = raw.split(/[\\/]/).pop() ?? "";
  // eslint-disable-next-line no-control-regex
  const name = base.replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
  return name || "файл";
}

const extOf = (name: string) => (name.includes(".") ? name.split(".").pop()!.toLowerCase() : "");

function asText(b: Uint8Array): string | null {
  if (b.includes(0)) return null;
  try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { return null; }
}

/** Проверить файлы из формы. Бросает AttachmentError с понятным текстом. */
export async function readAttachments(files: File[]): Promise<{ meta: AttachmentMeta[]; parts: AttachmentPart[] }> {
  if (files.length > ATTACH_LIMITS.count) throw new AttachmentError(`Можно прикрепить не больше ${ATTACH_LIMITS.count} файлов`);
  let total = 0;
  const meta: AttachmentMeta[] = [];
  const parts: AttachmentPart[] = [];
  for (const file of files) {
    const name = cleanName(file.name);
    if (file.size === 0) throw new AttachmentError(`Файл «${name}» пустой`);
    if (file.size > ATTACH_LIMITS.fileBytes) throw new AttachmentError(`Файл «${name}» больше 5 МБ`);
    total += file.size;
    if (total > ATTACH_LIMITS.totalBytes) throw new AttachmentError("Все файлы вместе — не больше 10 МБ");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const real = sniff(bytes);
    if (real) {
      meta.push({ name, mime: real.mime, size: bytes.length, kind: real.kind });
      parts.push({ mime: real.mime, data: Buffer.from(bytes).toString("base64") });
      continue;
    }
    if ((TEXT_EXTENSIONS as readonly string[]).includes(extOf(name)) && asText(bytes) !== null) {
      meta.push({ name, mime: "text/plain", size: bytes.length, kind: "text" });
      parts.push({ mime: "text/plain", data: Buffer.from(bytes).toString("base64") });
      continue;
    }
    throw new AttachmentError(`Файл «${name}» не поддерживается. Можно: фото (PNG, JPEG, WebP, HEIC), PDF и текстовые файлы`);
  }
  return { meta, parts };
}
