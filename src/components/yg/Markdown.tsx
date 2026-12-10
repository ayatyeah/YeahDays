import { useMemo, Fragment, type ReactNode } from "react";

/**
 * Небольшой markdown для ответов ИИ: заголовки, списки, цитаты, блоки кода,
 * **жирный**, *курсив*, `код`, [ссылки](https://…).
 *
 * Безопасность: строим React-элементы, а не HTML-строку, поэтому разметка
 * из ответа модели не может вставить скрипт; ссылки — только http(s).
 * Незакрытый ``` (ответ ещё печатается) считается кодом до конца текста.
 */

type Block =
  | { t: "code"; lang: string; text: string }
  | { t: "h"; level: number; text: string }
  | { t: "ul" | "ol"; items: string[]; start: number }
  | { t: "quote"; text: string }
  | { t: "hr" }
  | { t: "p"; text: string };

export function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^\s*```\s*([\w+-]*)\s*$/);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) body.push(lines[i++]);
      i++;
      out.push({ t: "code", lang: fence[1], text: body.join("\n") });
      continue;
    }
    if (!line.trim()) { i++; continue; }
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) { out.push({ t: "h", level: h[1].length, text: h[2] }); i++; continue; }
    if (/^\s*(?:-\s*){3,}$|^\s*(?:\*\s*){3,}$|^\s*(?:_\s*){3,}$/.test(line)) { out.push({ t: "hr" }); i++; continue; }
    if (/^\s*[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*•]\s+/, ""));
      out.push({ t: "ul", items, start: 1 });
      continue;
    }
    const ol = line.match(/^\s*(\d+)[.)]\s+/);
    if (ol) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+[.)]\s+/, ""));
      out.push({ t: "ol", items, start: Number(ol[1]) || 1 });
      continue;
    }
    if (/^\s*>\s?/.test(line)) {
      const q: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) q.push(lines[i++].replace(/^\s*>\s?/, ""));
      out.push({ t: "quote", text: q.join("\n") });
      continue;
    }
    const p: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^\s*(```|#{1,4}\s|[-*•]\s|\d+[.)]\s|>)/.test(lines[i])) p.push(lines[i++]);
    if (!p.length) p.push(lines[i++]);
    out.push({ t: "p", text: p.join("\n") });
  }
  return out;
}

const INLINE = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*|__[^_\n]+__)|(\*[^*\s][^*\n]*\*|_[^_\s][^_\n]*_)|(\[[^\]\n]+\]\((https?:\/\/[^)\s]+)\))/g;

export function inline(text: string, key = ""): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0, n = 0;
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    const k = key + "-" + n++;
    if (m[1]) out.push(<code key={k}>{m[1].slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={k}>{inline(m[2].slice(2, -2), k)}</strong>);
    else if (m[3]) out.push(<em key={k}>{inline(m[3].slice(1, -1), k)}</em>);
    else if (m[4] && m[5]) out.push(<a key={k} href={m[5]} target="_blank" rel="noopener noreferrer nofollow">{m[4].slice(1, m[4].indexOf("]"))}</a>);
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function Markdown({ text, className, tail }: { text: string; className?: string; tail?: ReactNode }) {
  const blocks = useMemo(() => parseBlocks(text), [text]);
  return <div className={className}>{blocks.map((b, i) => {
    const end = i === blocks.length - 1 ? tail : null;
    switch (b.t) {
      case "code": return <pre key={i} data-lang={b.lang || undefined}><code>{b.text}</code>{end}</pre>;
      case "h": { const H = (b.level <= 2 ? "h3" : "h4") as "h3" | "h4"; return <H key={i}>{inline(b.text, "h" + i)}{end}</H>; }
      case "ul": return <ul key={i}>{b.items.map((it, j) => <li key={j}>{inline(it, `u${i}-${j}`)}{j === b.items.length - 1 && end}</li>)}</ul>;
      case "ol": return <ol key={i} start={b.start}>{b.items.map((it, j) => <li key={j}>{inline(it, `o${i}-${j}`)}{j === b.items.length - 1 && end}</li>)}</ol>;
      case "quote": return <blockquote key={i}>{inline(b.text, "q" + i)}{end}</blockquote>;
      case "hr": return <Fragment key={i}><hr />{end}</Fragment>;
      default: return <p key={i}>{inline(b.text, "p" + i)}{end}</p>;
    }
  })}{!blocks.length && tail}</div>;
}
