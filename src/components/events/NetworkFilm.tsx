"use client";

import { useRef, useState } from "react";
import Button from "@/components/ui/Button";
import films from "@/lib/events/computerNetworksEndterm/films/manifest.json";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export default function NetworkFilm({ partId, onExit, onQuiz }: {
  partId: string; onExit: () => void; onQuiz: () => void;
}) {
  const film = films.find(f => f.partId === partId);
  const player = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [rate, setRate] = useState(1);
  const [failed, setFailed] = useState(false);
  if (!film) return <div><p>Видео этой части пока недоступно.</p><Button onClick={onExit}>К конспекту</Button></div>;
  const current = film.chapters.findLastIndex(chapter => time >= chapter.start);
  const seek = (seconds: number) => {
    if (!player.current) return;
    player.current.currentTime = seconds;
    setTime(seconds);
  };
  return <section className="space-y-5" aria-label="Видеоурок по части лекции">
    <header className="space-y-2">
      <button onClick={onExit} className="text-sm underline">← К конспекту</button>
      <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-muted)]">Лекция {film.lecture} · Модуль {film.module} · {clock(film.duration)}</p>
      <h1 className="text-2xl font-bold sm:text-3xl">{film.title}</h1>
      <p className="text-sm text-[var(--color-muted)]">Полный разбор с примерами и схемами. Русская озвучка ElevenLabs, английские термины и субтитры в кадре.</p>
    </header>
    <video ref={player} className="aspect-video w-full rounded-2xl bg-[#0b1020]" controls playsInline preload="metadata" poster={film.poster} src={film.src}
      aria-label={film.title} onTimeUpdate={e => setTime(e.currentTarget.currentTime)} onError={() => setFailed(true)}>
      <track kind="captions" src={film.captions} srcLang="ru" label="Русский" />
    </video>
    {failed && <p role="alert" className="rounded-xl border p-3">Не удалось загрузить видео. <button className="underline" onClick={() => { setFailed(false); player.current?.load(); }}>Попробовать снова</button> или <a className="underline" href={film.src}>открыть MP4</a>.</p>}
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" onClick={() => seek(Math.max(0, time - 10))}>−10 сек</Button>
      <Button size="sm" onClick={() => seek(Math.min(film.duration, time + 10))}>+10 сек</Button>
      <label className="ml-auto flex items-center gap-2 text-sm">Скорость
        <select aria-label="Скорость видео" className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2" value={rate} onChange={e => { const value = Number(e.target.value); setRate(value); if (player.current) player.current.playbackRate = value; }}>
          {[0.75, 1, 1.25, 1.5, 2].map(value => <option key={value} value={value}>{value}×</option>)}
        </select>
      </label>
    </div>
    <nav aria-label="Темы видео" className="grid gap-2 sm:grid-cols-2">
      {film.chapters.map((chapter, index) => <button key={chapter.start} aria-current={current === index ? "true" : undefined} onClick={() => seek(chapter.start)} className={`flex items-start gap-3 rounded-xl border p-3 text-left transition-colors ${current === index ? "border-[var(--color-fg)] bg-[var(--color-surface-2)]" : "border-[var(--color-border)] hover:bg-[var(--color-surface)]"}`}>
        <span className="font-mono text-sm text-[var(--color-muted)]">{clock(chapter.start)}</span><span className="text-sm font-medium">{chapter.title}</span>
      </button>)}
    </nav>
    <div className="flex flex-wrap gap-4 text-sm underline">
      <a href={film.src} download>Скачать видео</a><a href={film.transcript} download>Текст озвучки</a><a href={film.captions} download>Субтитры VTT</a>
    </div>
    <Button className="w-full" variant="primary" onClick={onQuiz}>Перейти к квизу по этой части</Button>
  </section>;
}
