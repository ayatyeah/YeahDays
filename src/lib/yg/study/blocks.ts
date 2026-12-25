/**
 * Разбор конспекта в блоки. Простые строки — как в types.ts, сложные блоки — между "::вид" и "::".
 *
 *   ::steps / ::flow / ::cards / ::ladder / ::stats   "- @иконка Заголовок :: текст :: подпись"
 *   ::vs       "# + Заголовок столбца" (знак +, -, ~ задаёт цвет), под ним пункты "- …"
 *   ::table    "ячейка | ячейка"; первая строка — шапка; "[ok] / [bad] / [warn] текст" — цветная метка
 *   ::matrix   "x: слева | справа", "y: сверху | снизу", затем четыре пункта по порядку чтения
 *   ::code     строки как есть
 *   ::ask      "? вопрос" и под ним "= ответ" (одна или несколько строк)
 *   ::fig имя  готовая схема из Figures.tsx
 */

export type Tone = "ok" | "bad" | "warn" | "";
export interface Item { title: string; text: string; note: string; icon: string; num: string }
export interface Col { title: string; tone: Tone; items: string[] }
export type Cell = { text: string; tone: Tone };
export type Block =
  | { t: "h" | "p"; s: string }
  | { t: "ul"; items: string[] }
  | { t: "defs"; items: Item[] }
  | { t: "note"; kind: "ex" | "idea" | "slip"; lines: string[] }
  | { t: "steps" | "flow" | "cards" | "ladder" | "stats"; items: Item[] }
  | { t: "vs"; cols: Col[] }
  | { t: "table"; head: string[]; rows: Cell[][] }
  | { t: "matrix"; x: string[]; y: string[]; items: Item[] }
  | { t: "code"; s: string }
  | { t: "ask"; qa: { q: string; a: string[] }[] }
  | { t: "fig"; name: string };

const TONES: Record<string, Tone> = { "+": "ok", "-": "bad", "~": "warn" };
const DEF = /^\*\*([^*]+)\*\*(\s*\([^)]*\))?(?:(?::|\s—)\s*(.+)|\.?)$/;
const cells = (s: string) => s.split("|").map((x) => x.trim());

function item(line: string): Item {
  const m = /^(?:- )?(?:@([a-z-]+) )?(.*)$/.exec(line)!;
  const [title, text = "", note = ""] = m[2].split(" :: ").map((x) => x.trim());
  return { title, text, note, icon: m[1] ?? "", num: "" };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function def(s: string): Item | null {
  const m = DEF.exec(s);
  if (!m) return null;
  const n = /^(\d+)\.?\s+(.+)$/.exec(m[1]);
  return { title: n ? n[2] : m[1], note: (m[2] ?? "").trim().replace(/^\(|\)$/g, ""), text: cap(m[3] ?? ""), icon: "", num: n ? n[1] : "" };
}

function fence(kind: string, arg: string, lines: string[]): Block {
  const full = lines.filter((l) => l.trim());
  switch (kind) {
    case "steps": case "flow": case "cards": case "ladder": case "stats":
      return { t: kind, items: full.map(item) };
    case "vs": {
      const cols: Col[] = [];
      for (const l of full) {
        const h = /^# (?:([+\-~]) )?(.+)$/.exec(l);
        if (h) cols.push({ title: h[2], tone: TONES[h[1]] ?? "", items: [] });
        else cols[cols.length - 1].items.push(l.replace(/^- /, ""));
      }
      return { t: "vs", cols };
    }
    case "table": {
      const [head, ...rows] = full.map(cells);
      return { t: "table", head, rows: rows.map((r) => r.map((c) => { const m = /^\[(ok|bad|warn)\] (.+)$/.exec(c); return m ? { text: m[2], tone: m[1] as Tone } : { text: c, tone: "" }; })) };
    }
    case "matrix": {
      const axis = (k: string) => cells((full.find((l) => l.startsWith(k + ": ")) ?? "").slice(3));
      return { t: "matrix", x: axis("x"), y: axis("y"), items: full.filter((l) => l.startsWith("- ")).map(item) };
    }
    case "code": return { t: "code", s: lines.join("\n") };
    case "ask": {
      const qa: { q: string; a: string[] }[] = [];
      for (const l of full) if (l.startsWith("? ")) qa.push({ q: l.slice(2), a: [] }); else qa[qa.length - 1].a.push(l.replace(/^= /, ""));
      return { t: "ask", qa };
    }
    case "fig": return { t: "fig", name: arg };
    default: throw new Error(`Неизвестный блок конспекта: ${kind}`);
  }
}

export function parseNotes(text: string): Block[] {
  const out: Block[] = [], src = text.split("\n");
  for (let i = 0; i < src.length; i++) {
    const ln = src[i];
    if (!ln.trim()) continue;
    const f = /^::([a-z]+)(?: (\S+))?$/.exec(ln);
    if (f) {
      const from = i + 1;
      if (f[1] !== "fig") { do i++; while (i < src.length && src[i] !== "::"); if (i >= src.length) throw new Error(`Блок ${f[1]} не закрыт`); }
      out.push(fence(f[1], f[2] ?? "", src.slice(from, i)));
    } else if (ln.startsWith("## ")) out.push({ t: "h", s: ln.slice(3) });
    else if (ln.startsWith("- ")) {
      const items = [ln.slice(2)];
      while (src[i + 1]?.startsWith("- ")) items.push(src[++i].slice(2));
      const defs = items.map(def);
      out.push(items.length > 1 && defs.every(Boolean) ? { t: "defs", items: defs as Item[] } : { t: "ul", items });
    } else if (/^>[*!]? /.test(ln)) {
      const kind = ln[1] === "*" ? "idea" : ln[1] === "!" ? "slip" : "ex", mark = ln.slice(0, ln.indexOf(" ") + 1);
      const lines = [ln.slice(mark.length)];
      while (src[i + 1]?.startsWith(mark)) lines.push(src[++i].slice(mark.length));
      out.push({ t: "note", kind, lines });
    } else out.push({ t: "p", s: ln });
  }
  return out;
}

/** Сколько минут читать часть (примерно 170 слов в минуту: материал плотный). */
export const readMinutes = (text: string) => Math.max(1, Math.round(text.split(/\s+/).length / 170));
