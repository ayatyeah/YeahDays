import type { Clip } from "./types";
/** Официальные ролики с каналов артистов; играет встроенный плеер YouTube, файлов у нас нет. */
export const CLIPS: Clip[] = [
  { id: "achi9ONHVt4", title: "Lofi girl", artist: "Егор Крид" },
  { id: "MiUTEw5Xdpk", title: "Сайфер", artist: "OG Buda, Егор Крид, MAYOT, SODA LUV" },
  { id: "t9O2w6sAJj8", title: "Айдахар", artist: "Ирина Кайратовна" },
  { id: "CNGE3sFBjys", title: "High", artist: "MAYOT" },
  { id: "Y01xzaGJ_lc", title: "Будьте здоровы", artist: "Скриптонит" },
  { id: "TXndlL4XPE4", title: "Ah!Yah!Mah!", artist: "Ninety One" },
  { id: "jFBJnbTW_z8", title: "Медина", artist: "Jah Khalib" },
  { id: "82R9yBIMsSo", title: "Khabar", artist: "Shiza, Hiro" },
  { id: "hRmpmCyOYe4", title: "Здравствуйте", artist: "Егор Крид, OG Buda" },
  { id: "IteXXGrZU2w", title: "Прям с утра", artist: "Скриптонит" },
  { id: "ITMSqwfKfJI", title: "IYA IYA", artist: "Ninety One" },
  { id: "QC_Dq3Pq4lk", title: "911", artist: "Jah Khalib" },
];
const HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be", "www.youtube-nocookie.com"]);
/** Код ролика из любой ссылки YouTube; null — это не ссылка на ролик. */
export function youtubeId(text: string): string | null {
  const t = text.trim();
  if (/^[\w-]{11}$/.test(t)) return t;
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`); } catch { return null; }
  if (!HOSTS.has(u.hostname.toLowerCase())) return null;
  const id = u.hostname === "youtu.be" ? u.pathname.slice(1).split("/")[0] : u.searchParams.get("v") ?? /^\/(?:shorts|embed|live|v)\/([^/?]+)/.exec(u.pathname)?.[1] ?? "";
  return /^[\w-]{11}$/.test(id) ? id : null;
}
