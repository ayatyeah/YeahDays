"use client";

/**
 * Служебные экраны в стиле начального: 404, ошибка, нет сети. Слово из живой
 * символьной фактуры, орнаменты вокруг и пара кнопок как на экране входа.
 * Подпись и кнопки — обычная разметка: они видны и без JavaScript,
 * холст лишь украшает (важно для /offline).
 */

import "./yg.css";
import "./entry/entry.css";
import { useEffect, useRef, useState } from "react";
import { useYgStore } from "@/store/useYgStore";
import { createWordScene } from "./art/wordScene";
import { BtnTex, Scramble, cssFont, reducedMotion, spotMove } from "./fx";
import { Icon } from "./Icon";

type Kind = "404" | "error" | "offline";
const SCENE: Record<Kind, { word: string; tone?: string; wordBase?: string; glitch?: boolean; flicker?: boolean; ornA?: number; acc?: string }> = {
  "404": { word: "404" },
  error: { word: "ERROR", tone: "#FF5A5F", wordBase: "#FF9A9D", glitch: true, ornA: 0.55, acc: "#FF5A5F" },
  offline: { word: "OFFLINE", tone: "#FFB86B", flicker: true, ornA: 0.6, acc: "#FFB86B" },
};

export default function AsciiScreen({ kind, caption, primary, secondary }: {
  kind: Kind;
  caption: string;
  primary: { label: string; icon: string; href?: string; onClick?: () => void | Promise<void> };
  secondary: { label: string; href?: string; onClick?: () => void };
}) {
  const accent = useYgStore((s) => s.accent);
  const ref = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState(0);
  const [busy, setBusy] = useState(false);
  const cfg = SCENE[kind];
  const acc = cfg.acc ?? accent;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return createWordScene(el, {
      word: cfg.word, tone: cfg.tone ?? acc, wordBase: cfg.wordBase, glitch: cfg.glitch, flicker: cfg.flicker, ornA: cfg.ornA,
      mono: cssFont(el, "--yg-mono", "ui-monospace, monospace"), sans: cssFont(el, "--yg-sans", "system-ui, sans-serif"), reduce: reducedMotion(),
    }) ?? undefined;
  }, [cfg, acc, run]);

  const press = async () => {
    if (!primary.onClick) return;
    setBusy(true);
    setRun((n) => n + 1);
    try { await primary.onClick(); } finally { setBusy(false); }
  };
  const pIcon = <Icon name={primary.icon} />;
  const pText = busy && kind === "offline" ? <span>Проверяю связь…</span> : <Scramble key={run} text={primary.label} delay={900} hover />;

  return (
    <div className="yg yg-entry yg-b-ascii yg-ascii" lang="ru" style={{ ["--acc" as string]: acc }}>
      <canvas ref={ref} className="yg-entry-c" aria-hidden="true" />
      <div className="yg-entry-v" aria-hidden="true" />
      <h1 className="yg-sr">{cfg.word} — {caption}</h1>
      <div className="yg-ecta yg-ascii-cta">
        <p className={"yg-ascii-cap " + kind} role={kind === "offline" ? "status" : undefined}>{kind === "offline" && <i aria-hidden="true" />}{busy && kind === "offline" ? "Проверяю связь…" : caption}</p>
        {primary.href
          ? <a className="yg-ep" href={primary.href}><BtnTex />{pIcon}<Scramble text={primary.label} delay={900} hover /></a>
          : <button className={"yg-ep" + (busy ? " busy" : "")} onClick={() => void press()} disabled={busy}><BtnTex />{pIcon}{pText}</button>}
        {secondary.href
          ? <a className="yg-eg" href={secondary.href} onMouseMove={spotMove}><Scramble text={secondary.label} delay={1000} /></a>
          : <button className="yg-eg" onClick={secondary.onClick} onMouseMove={spotMove}><Scramble text={secondary.label} delay={1000} /></button>}
      </div>
    </div>
  );
}
