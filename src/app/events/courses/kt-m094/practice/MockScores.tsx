"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import type { Locale } from "@/i18n/locale";
import { copy, ktPath, sections } from "../copy";
import { resources } from "../resources";
import styles from "./practice.module.css";

const maximum = [30, 40, 30, 50];
const target = [24, 32, 24, 40];
const labels = {
  ru: { title: "Результаты полных пробников", info: "После полного пробника внеси баллы по четырём блокам. История хранится на этом устройстве.", add: "Сохранить результат", target: "Цель", left: "До 120 баллов", reached: "Цель 120+ достигнута", review: "Повторить", official: "Открыть пробный тест НЦТ", history: "Последние попытки" },
  kk: { title: "Толық сынақ нәтижелері", info: "Толық сынақтан кейін төрт бөлімнің ұпайларын енгіз. Нәтижелер осы құрылғыда сақталады.", add: "Нәтижені сақтау", target: "Мақсат", left: "120 ұпайға дейін", reached: "120+ мақсаты орындалды", review: "Қайталау", official: "ҰТО байқау сынағын ашу", history: "Соңғы нәтижелер" },
  en: { title: "Full mock scores", info: "After a full mock, enter your score for each block. Your history is saved on this device.", add: "Save score", target: "Target", left: "Points to 120", reached: "120+ target reached", review: "Review", official: "Open the NTC mock", history: "Recent attempts" },
};
type Result = { when: number; scores: number[] };
function valid(scores: number[]) {
  return Array.isArray(scores) && scores.length === 4 && scores.every((n,i) => Number.isInteger(n) && n >= 0 && n <= maximum[i]);
}
const total = (scores: number[]) => scores.reduce((sum,n) => sum+n,0);

export default function MockScores({ locale }: { locale: Locale }) {
  const { data } = useSession();
  const owner = data?.user?.id;
  return owner ? <History key={owner} locale={locale} storageKey={"kt-m094-mocks:" + owner} /> : null;
}
function History({ locale, storageKey }: { locale: Locale; storageKey: string }) {
  const [results, setResults] = useState<Result[]>([]);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(saved)) setResults(saved.filter(r => r && Number.isFinite(r.when) && valid(r.scores)).slice(0,10));
    } catch { /* No previous results. */ }
  }, [storageKey]);
  const t = labels[locale];
  const latest = results[0];
  return <details className={styles.panel}>
    <summary>{t.title}</summary>
    <p>{t.info}</p><a href={resources.mock}>{t.official} ↗</a>
    <form className={styles.mock} onSubmit={event => {
      event.preventDefault();
      const form = event.currentTarget;
      const input = new FormData(form);
      const scores = sections.map(s => Number(input.get(s)));
      if (!valid(scores)) return;
      const updated = [{ when: Date.now(), scores }, ...results].slice(0,10);
      setResults(updated);
      try { localStorage.setItem(storageKey, JSON.stringify(updated)); } catch { /* Keep this session's results. */ }
      form.reset();
    }}>
      {sections.map((s,i) => <label key={s}>{copy[locale].names[i]}
        <span><input type="number" name={s} min={0} max={maximum[i]} step={1} required /> / {maximum[i]}</span>
      </label>)}
      <button>{t.add}</button>
    </form>
    {latest && <div aria-live="polite">
      <strong>{total(latest.scores) >= 120 ? t.reached : t.left + ": " + (120-total(latest.scores))}</strong>
      <ul>{sections.map((s,i) => latest.scores[i] < target[i] && <li key={s}><Link href={ktPath+"?subject="+s}>{t.review}: {copy[locale].names[i]}</Link> · {latest.scores[i]}/{maximum[i]} ({t.target}: {target[i]})</li>)}</ul>
      <h3>{t.history}</h3><ol>{results.map((r,i) => <li key={r.when + "-" + i}>{new Date(r.when).toLocaleDateString(locale)} · {total(r.scores)}/150 · {r.scores.join(" + ")}</li>)}</ol>
    </div>}
  </details>;
}
