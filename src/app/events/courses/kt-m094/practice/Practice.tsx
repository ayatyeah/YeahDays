"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import type { Locale } from "@/i18n/locale";
import { copy, ktPath, sections } from "../copy";
import { practiceCopy } from "./ui";
import { questions, type Question, type Section } from "./bank";
import styles from "./practice.module.css";

type Attempt = { order: string[]; answers: number[][]; index: number };
type Props = { locale: Locale; section?: Section; topic?: number; names: Record<Section, { title: string }[]> };

function newAttempt(pool: Question[], diagnostic: boolean): Attempt {
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const seen = new Set<string>();
  const order = shuffled.filter(q => {
    const key = q.section + "-" + q.topic;
    if (diagnostic && seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map(q => q.id);
  return { order, answers: [], index: 0 };
}

function restore(key: string, pool: Question[]): Attempt | null {
  try {
    const a: Attempt = JSON.parse(localStorage.getItem(key) ?? "null");
    const known = new Map(pool.map(q => [q.id, q]));
    if (!a || !Array.isArray(a.order) || !a.order.length || a.order.length > pool.length ||
      new Set(a.order).size !== a.order.length || !a.order.every(id => known.has(id)) ||
      !Number.isInteger(a.index) || a.index < 0 || a.index > a.order.length ||
      !Array.isArray(a.answers) || a.answers.length < a.index || a.answers.length > Math.min(a.index + 1, a.order.length)) return null;
    if (!a.answers.every((choices, idx) => Array.isArray(choices) && choices.length && new Set(choices).size === choices.length &&
      choices.every(n => Number.isInteger(n) && n >= 0 && n < known.get(a.order[idx])!.en.options.length))) return null;
    return a;
  } catch { return null; }
}

function matches(chosen: number[], key: number[]) {
  return chosen.length === key.length && key.every(value => chosen.includes(value));
}

export default function Practice(props: Props) {
  const { data } = useSession();
  const owner = data?.user?.id;
  if (!owner) return null;
  const key = ["kt-m094-v1", owner, props.section ?? "diagnostic", props.topic ?? "all"].join(":");
  return <Session key={key} {...props} storageKey={key} />;
}

function Session({ locale, section, topic, names, storageKey }: Props & { storageKey: string }) {
  const t = practiceCopy[locale];
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  useEffect(() => {
    const pool = questions.filter(q => !section || (q.section === section && q.topic === topic));
    setAttempt(restore(storageKey, pool) ?? newAttempt(pool, !section));
  }, [storageKey, section, topic]);

  if (!attempt) return null;
  const byId = new Map(questions.map(q => [q.id, q]));
  const items = attempt.order.map(id => byId.get(id)!);
  const current = items[attempt.index];
  const answer = attempt.answers[attempt.index];
  const completed = items.filter((_, i) => i < attempt.answers.length);
  const missed = completed.filter((q,i) => !matches(attempt.answers[i], q.correct));
  function save(next: Attempt) {
    setAttempt(next);
    setSelected([]);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Continue in memory. */ }
  }

  if (!current) {
    const review = [...new Map(missed.map(q => [q.section + q.topic, q])).values()];
    return <section className={styles.panel}>
      <h2>{t.results}</h2><p>{t.total}: <strong>{items.length - missed.length} / {items.length}</strong></p>
      {!section && <ul>{sections.map((s,i) => {
        const total = completed.filter(q => q.section === s).length;
        return total > 0 && <li key={s}>{copy[locale].names[i]} · {total - missed.filter(q => q.section === s).length}/{total}</li>;
      })}</ul>}
      {review.length > 0 && <><h3>{t.review}</h3><ul>{review.map(q =>
        <li key={q.id}><Link href={ktPath + "?subject=" + q.section + "&topic=" + q.topic}>{names[q.section][q.topic - 1].title}</Link></li>)}</ul></>}
      <p>{t.scoreNote}</p><div className={styles.actions}>
        {missed.length > 0 && <button onClick={() => save(newAttempt(missed,false))}>{t.retry}</button>}
        <button onClick={() => save(newAttempt(questions.filter(q => !section || (q.section === section && q.topic === topic)), !section))}>{t.restart}</button>
      </div>
    </section>;
  }

  const text = current[locale];
  const multi = current.section === "databases";
  const chosen = answer ?? selected;
  return <section className={styles.panel}>
    <p>{t.progress} {attempt.index + 1} / {items.length} · {names[current.section][current.topic - 1].title}</p>
    <h2 lang={current.section === "english" ? "en" : locale}>{text.question}</h2>
    {current.audio && <audio key={current.id} controls preload="metadata" src={current.audio} />}
    <fieldset disabled={Boolean(answer)}><legend>{multi ? t.many : t.one}</legend>
      {text.options.map((option,i) => <label key={current.id + i}>
        <input type={multi ? "checkbox" : "radio"} name={current.id} checked={chosen.includes(i)}
          onChange={() => setSelected(prev => multi ? (prev.includes(i) ? prev.filter(n => n !== i) : [...prev,i]) : [i])} />
        <span lang={current.section === "english" ? "en" : locale}>{option}</span>
      </label>)}
    </fieldset>
    {answer ? <><div role="status"><strong>{matches(answer,current.correct) ? t.correct : t.incorrect}</strong>
      <p>{t.key}: {current.correct.map(n => text.options[n]).join(" · ")}</p><p>{text.explanation}</p>
      {current.transcript && <details><summary>{t.transcript}</summary><p lang="en">{current.transcript}</p></details>}
    </div><button onClick={() => save({...attempt,index:attempt.index+1})}>{attempt.index+1 === items.length ? t.finish : t.next}</button></>
      : <button disabled={!chosen.length} onClick={() => save({...attempt,answers:[...attempt.answers,chosen]})}>{t.check}</button>}
  </section>;
}
