/** Название и исполнитель из метки ID3v2 в начале mp3. Метки нет или она битая — пустой ответ, возьмём имя файла. */
export function readId3(buf: ArrayBuffer): { title?: string; artist?: string } {
  const b = new Uint8Array(buf), out: { title?: string; artist?: string } = {};
  if (b.length < 20 || b[0] !== 0x49 || b[1] !== 0x44 || b[2] !== 0x33) return out;
  const v = b[3], sync = (i: number) => ((b[i] & 127) << 21) | ((b[i + 1] & 127) << 14) | ((b[i + 2] & 127) << 7) | (b[i + 3] & 127);
  if (v !== 3 && v !== 4) return out;
  const end = Math.min(b.length, 10 + sync(6));
  let i = 10;
  if (b[5] & 64) i += v === 4 ? sync(10) : 4 + (((b[10] << 24) | (b[11] << 16) | (b[12] << 8) | b[13]) >>> 0);
  while (i + 10 < end && b[i]) {
    const id = String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
    const size = v === 4 ? sync(i + 4) : ((b[i + 4] << 24) | (b[i + 5] << 16) | (b[i + 6] << 8) | b[i + 7]) >>> 0;
    if (!size || i + 10 + size > end) break;
    if (id === "TIT2" || id === "TPE1") { const t = text(b.subarray(i + 10, i + 10 + size)); if (t) out[id === "TIT2" ? "title" : "artist"] = t; }
    i += 10 + size;
  }
  return out;
}
function text(b: Uint8Array): string {
  const body = b.subarray(1);
  // «Latin-1» в русских mp3 на деле почти всегда windows-1251.
  const enc = b[0] === 1 ? (body[0] === 0xfe ? "utf-16be" : "utf-16le") : b[0] === 2 ? "utf-16be" : b[0] === 3 ? "utf-8" : body.some((c) => c >= 0xc0) ? "windows-1251" : "iso-8859-1";
  try { return new TextDecoder(enc).decode(body).replace(/^\uFEFF/, "").split("\0")[0].trim().slice(0, 200); } catch { return ""; }
}
/** «Артист - Название.mp3» → части. */
export function fromName(name: string): { title: string; artist: string } {
  const base = name.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/_+/g, " ").replace(/\s+/g, " ").trim() || name;
  const m = /^(.{1,80}?)\s[-–—]\s(.+)$/.exec(base);
  return m ? { artist: m[1], title: m[2] } : { artist: "", title: base };
}
