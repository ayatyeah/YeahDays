"use client";

/** Блоки конспекта: разбор — src/lib/yg/study/blocks.ts, вид — lecture.css. */

import { Fragment, useMemo, useState, type CSSProperties } from "react";
import { parseNotes, type Block, type Item } from "@/lib/yg/study/blocks";
import { Icon } from "../Icon";
import { FIGURES } from "./Figures";

export type Lang = "ru" | "en";

/** Строка конспекта: **жирный** → ключевой термин; коды вида REQ-01 и рёбра «a (1→2)» не переносятся. */
export function Inline({ s }: { s: string }) {
  return <>{s.replace(/\b([A-Z]{2,4})-(?=\w)/g, "$1\u2011").replace(/ \((\d→\d)\)/g, "\u00a0($1)").split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((x, i) => x.startsWith("**") ? <strong key={i} className="yg-st-strong">{x.slice(2, -2)}</strong> : <Fragment key={i}>{x}</Fragment>)}</>;
}

const NOTE = {
  ex: { icon: "quotes", ru: "Пример", en: "Example" },
  idea: { icon: "lightbulb", ru: "Запомни", en: "Remember" },
  slip: { icon: "warning", ru: "Осторожно", en: "Watch out" },
} as const;

const order = (i: number) => ({ ["--i" as string]: i }) as CSSProperties;
const Badge = ({ it, n }: { it: Item; n: number }) => <span className="yg-bl-n">{it.icon ? <Icon name={it.icon} /> : n}</span>;

function Ask({ q, a, lang }: { q: string; a: string[]; lang: Lang }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={"yg-bl-qa" + (open ? " open" : "")}>
      <button onClick={() => setOpen(!open)} aria-expanded={open}>
        <Icon name="question" /><b><Inline s={q} /></b>
        <span>{lang === "en" ? (open ? "Hide" : "Answer") : open ? "Скрыть" : "Ответ"}</span>
      </button>
      {open && <div>{a.map((x, i) => <p key={i}><Inline s={x} /></p>)}</div>}
    </div>
  );
}

function View({ b, lang }: { b: Block; lang: Lang }) {
  switch (b.t) {
    case "h": return <h2><Inline s={b.s} /></h2>;
    case "p": return <p><Inline s={b.s} /></p>;
    case "ul": return <ul className="yg-bl-ul">{b.items.map((x, i) => <li key={i}><Inline s={x} /></li>)}</ul>;
    case "defs": return (
      <dl className={"yg-bl-defs" + (b.items.some((x) => x.num) ? " num" : "")}>{b.items.map((x, i) => (
        <div key={i}>{x.num && <span className="yg-bl-n">{x.num}</span>}<dt>{x.title}{x.note && <small>{x.note}</small>}</dt>{x.text && <dd><Inline s={x.text} /></dd>}</div>
      ))}</dl>
    );
    case "note": return (
      <aside className={"yg-bl-note " + b.kind}><Icon name={NOTE[b.kind].icon} /><div><b>{NOTE[b.kind][lang]}</b>{b.lines.map((x, i) => <p key={i}><Inline s={x} /></p>)}</div></aside>
    );
    case "steps": return (
      <ol className="yg-bl-steps">{b.items.map((x, i) => <li key={i} style={order(i)}><Badge it={x} n={i + 1} /><div><b><Inline s={x.title} /></b>{x.text && <p><Inline s={x.text} /></p>}{x.note && <small><Inline s={x.note} /></small>}</div></li>)}</ol>
    );
    case "flow": return (
      <ol className={"yg-bl-flow" + (b.items.some((x) => x.text) ? "" : " bare")}>{b.items.map((x, i) => <li key={i} style={order(i)}><b><Inline s={x.title} /></b>{x.text && <span><Inline s={x.text} /></span>}</li>)}</ol>
    );
    case "cards": return (
      <ul className="yg-bl-cards">{b.items.map((x, i) => <li key={i} style={order(i)}>{x.icon && <Badge it={x} n={i} />}<b><Inline s={x.title} /></b>{x.text && <p><Inline s={x.text} /></p>}{x.note && <small><Inline s={x.note} /></small>}</li>)}</ul>
    );
    case "ladder": return (
      <ol className="yg-bl-ladder">{b.items.map((x, i) => <li key={i} style={{ ...order(i), ["--w" as string]: (i + 1) / b.items.length }}><span className="yg-bl-n">{i + 1}</span><b><Inline s={x.title} /></b><p><Inline s={x.text} /></p></li>)}</ol>
    );
    case "stats": return (
      <ul className="yg-bl-stats">{b.items.map((x, i) => <li key={i} style={order(i)}><b>{x.title}</b><span><Inline s={x.text} /></span>{x.note && <small>{x.note}</small>}</li>)}</ul>
    );
    case "vs": return (
      <div className="yg-bl-vs">{b.cols.map((c, i) => <section key={i} className={c.tone}><h3>{c.tone && <Icon name={c.tone === "ok" ? "check" : c.tone === "bad" ? "x" : "warning"} />}<Inline s={c.title} /></h3><ul>{c.items.map((x, k) => <li key={k}><Inline s={x} /></li>)}</ul></section>)}</div>
    );
    case "table": return (
      <div className={"yg-bl-tw" + (b.head.length > 2 ? " wide" : "")}><table><thead><tr>{b.head.map((x, i) => <th key={i} scope="col">{x}</th>)}</tr></thead>
        <tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, k) => { const v = c.tone ? <span className={"yg-bl-tag " + c.tone}><Inline s={c.text} /></span> : <Inline s={c.text} />; return k ? <td key={k} data-l={b.head[k]}><span>{v}</span></td> : <th key={k} scope="row">{v}</th>; })}</tr>)}</tbody></table></div>
    );
    case "matrix": return (
      <div className="yg-bl-mx"><i className="y"><span>{b.y[0]}</span><span>{b.y[1]}</span></i>
        <ul>{b.items.map((x, i) => <li key={i}><b><Inline s={x.title} /></b><p><Inline s={x.text} /></p>{x.note && <small><Inline s={x.note} /></small>}</li>)}</ul>
        <i className="x"><span>{b.x[0]}</span><span>{b.x[1]}</span></i></div>
    );
    case "code": return <pre className="yg-bl-code" tabIndex={0}><code>{b.s}</code></pre>;
    case "ask": return <div className="yg-bl-ask">{b.qa.map((x, i) => <Ask key={i} q={x.q} a={x.a} lang={lang} />)}</div>;
    case "fig": { const F = FIGURES[b.name]; return F ? <figure className="yg-bl-fig"><F lang={lang} /></figure> : null; }
  }
}

export function Notes({ text, lang }: { text: string; lang: Lang }) {
  const blocks = useMemo(() => parseNotes(text), [text]);
  return <div className="yg-bl">{blocks.map((b, i) => <View key={i} b={b} lang={lang} />)}</div>;
}
