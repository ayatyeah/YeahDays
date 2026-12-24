"use client";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { minutesOf } from "@/lib/yg/music/format";
import type { Episode } from "@/lib/yg/music/shows";
import type { Collection, CollectionCard, Show } from "@/lib/yg/music/types";
import { plural } from "@/lib/yg/time";
import { useMusicLibrary } from "@/store/useMusicLibrary";
import { Icon } from "../Icon";
import { useBack, useYg } from "../state";
import Clips from "./Clips";
import { addFiles, removeFile, useFiles } from "./files";
import { Cover, Row } from "./parts";
import { currentOf, dropTrack, playQueue, usePlayer } from "./player";
import s from "./music.module.css";

type Tab = "music" | "pods" | "mine";
const TABS: [Tab, string][] = [["music", "Музыка"], ["pods", "Подкасты"], ["mine", "Моё"]];
/** Вкладка и поиск переживают уход в сборник и обратно. */
const useView = create<{ tab: Tab; q: string }>()(() => ({ tab: "music", q: "" }));
const total = (n: number, sec: number) => <>{plural(n, `${n} запись`, `${n} записи`, `${n} записей`)} · {`${minutesOf(sec)} мин`}</>;

function Head({ children }: { children?: React.ReactNode }) {
  const { isMob } = useYg();
  return <header className={isMob ? "ym-hd" : "yg-courses-heading"}><div><h1 data-no-i18n>YeahMusic</h1></div>{children}</header>;
}
function Card({ c, big }: { c: CollectionCard; big?: boolean }) {
  const { go } = useYg();
  return <button className={`${s.card} ${big ? s.big : ""}`} onClick={() => go(`/music/${c.id}`, "push")}><Cover src={c.cover} /><span><b data-no-i18n>{c.title}</b><small>{c.subtitle}</small><small className={s.mono}>{total(c.count, c.duration)}</small></span></button>;
}

export default function MusicPage({ yeah, study, sqat, pods, stories }: { yeah: Collection; study: Collection; sqat: Collection | null; pods: CollectionCard[]; stories: CollectionCard[] }) {
  const tab = useView((v) => v.tab), at = TABS.findIndex((t) => t[0] === tab);
  return (
    <div className={`yg-page ${s.page}`}>
      <Head />
      <div className={s.tabs} role="tablist" aria-label="YeahMusic" style={{ "--ti": at } as React.CSSProperties}>
        <span className={s.tabInd} aria-hidden="true" />
        {TABS.map(([id, t]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => useView.setState({ tab: id })}>{t}</button>)}
      </div>
      {tab === "music" ? <><Recent /><Songs yeah={yeah} study={study} /><Clips /></> : tab === "pods" ? <Pods sqat={sqat} pods={pods} stories={stories} /> : <Mine />}
    </div>
  );
}
function PlayAll({ c }: { c: Collection }) {
  const playing = usePlayer((p) => p.playing && c.tracks.some((t) => t.id === currentOf(p)?.id));
  return <button className={s.playAll} onClick={() => { const now = c.tracks.findIndex((t) => t.id === currentOf(usePlayer.getState())?.id); playQueue(c.tracks, Math.max(0, now)); }}><Icon name={playing ? "pause" : "play"} fill />{playing ? "Пауза" : "Слушать"}</button>;
}
function Songs({ yeah, study }: { yeah: Collection; study: Collection }) {
  return <>
    <section className={s.sec}>
      <div className={s.hero}><Cover src={yeah.cover} eager /><div><h2 data-no-i18n>YEAH</h2><p>{total(yeah.tracks.length, yeah.tracks.reduce((a, t) => a + (t.duration ?? 0), 0))}</p><PlayAll c={yeah} /></div></div>
      <ol className={s.list}>{yeah.tracks.map((t, i) => <Row key={t.id} list={yeah.tracks} i={i} />)}</ol>
    </section>
    <section className={s.sec}>
      <div className={s.capRow}><h2 className={s.cap}>Для учёбы</h2><PlayAll c={study} /></div>
      <div className={s.grid}>{study.tracks.map((t, i) => <Tile key={t.id} list={study.tracks} i={i} />)}</div>
    </section>
  </>;
}
function Tile({ list, i }: { list: Collection["tracks"]; i: number }) {
  const t = list[i], playing = usePlayer((p) => p.playing && currentOf(p)?.id === t.id);
  return <button className={s.tile} data-on={playing} onClick={() => playQueue(list, i)} aria-label={`${playing ? "Пауза" : "Слушать"}: ${t.title}`}><span><Cover src={t.cover} /><i><Icon name={playing ? "pause" : "play"} fill /></i></span><b data-no-i18n>{t.title}</b></button>;
}
/** Недослушанные выпуски; песни сюда не попадают — их включают сначала. */
function Recent() {
  const recent = useMusicLibrary((l) => l.recent), at = useMusicLibrary((l) => l.at);
  const list = recent.filter((t) => at[t.id]).slice(0, 3);
  if (!list.length) return null;
  return <section className={s.sec}><h2 className={s.cap}>Продолжить</h2><ol className={s.list}>{list.map((t, i) => <Row key={t.id} list={list} i={i} />)}</ol></section>;
}

function useShows(q: string) {
  const [res, setRes] = useState<{ q: string; shows: Show[]; error: string } | null>(null), [n, setN] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/music/podcasts?q=${encodeURIComponent(q)}`, { signal: c.signal }), d = await r.json();
        setRes({ q, shows: d.shows ?? [], error: r.ok ? "" : d.error ?? "Каталог подкастов не отвечает" });
      } catch { if (!c.signal.aborted) setRes({ q, shows: [], error: "Нет связи" }); }
    }, q ? 450 : 0);
    return () => { clearTimeout(t); c.abort(); };
  }, [q, n]);
  return { shows: res?.shows ?? [], error: res?.q === q ? res.error : "", loading: res?.q !== q, retry: () => { setRes(null); setN((x) => x + 1); } };
}
function ShowCard({ x }: { x: Show }) {
  const { go } = useYg();
  return <button className={s.card} onClick={() => go(`/music/p/${x.id}`, "push")}><Cover src={x.cover} /><span><b data-no-i18n>{x.title}</b><small data-no-i18n>{x.author}</small></span></button>;
}
function Pods({ sqat, pods, stories }: { sqat: Collection | null; pods: CollectionCard[]; stories: CollectionCard[] }) {
  const q = useView((v) => v.q), query = q.trim(), found = useShows(query), mine = useMusicLibrary((l) => l.shows);
  return <>
    <label className={s.find}><Icon name="magnifying-glass" /><input type="search" value={q} onChange={(e) => useView.setState({ q: e.target.value })} placeholder="Найти подкаст" aria-label="Найти подкаст" enterKeyHint="search" autoComplete="off" maxLength={80} />{q && <button type="button" className={s.like} aria-label="Очистить" onClick={() => useView.setState({ q: "" })}><Icon name="x" /></button>}</label>
    {!query && <>
      <Recent />
      {sqat && <section className={s.sec}>
        <div className={s.hero}><Cover src={sqat.cover} eager /><div><h2 data-no-i18n>{sqat.title}</h2><p>{sqat.subtitle}</p><PlayAll c={sqat} /></div></div>
        <ol className={s.list}>{sqat.tracks.map((t, i) => <Row key={t.id} list={sqat.tracks} i={i} note={t.artist.split(" · ")[1]} />)}</ol>
      </section>}
      <section className={s.sec}><h2 className={s.cap}>Разборы лекций</h2><div className={s.cards}>{pods.map((c) => <Card key={c.id} c={c} />)}</div></section>
      <section className={s.sec}><h2 className={s.cap}>Аудиоистории</h2><div className={s.cards}>{stories.map((c) => <Card key={c.id} c={c} />)}</div></section>
      {mine.length > 0 && <section className={s.sec}><h2 className={s.cap}>Подписки</h2><div className={s.cards}>{mine.map((x) => <ShowCard key={x.id} x={x} />)}</div></section>}
    </>}
    <section className={s.sec} aria-busy={found.loading}>
      <h2 className={s.cap}>{query ? "Найдено" : "Другие подкасты"}</h2>
      {found.loading ? <div className={s.cards}>{[0, 1, 2, 3].map((i) => <i key={i} className={s.sk} />)}</div>
        : found.error ? <p className={s.err} role="alert">{found.error} <button onClick={found.retry}>Повторить</button></p>
        : found.shows.length ? <div className={s.cards}>{found.shows.map((x) => <ShowCard key={x.id} x={x} />)}</div>
        : <p className={s.none}>Ничего не нашлось</p>}
    </section>
  </>;
}
function Mine() {
  const { toast } = useYg();
  const owner = useMusicLibrary((l) => l.owner), likes = useMusicLibrary((l) => l.likes), shows = useMusicLibrary((l) => l.shows), clips = useMusicLibrary((l) => l.clips.length);
  const { files, ready } = useFiles(owner);
  const pick = useRef<HTMLInputElement>(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  // У своих файлов адрес звука живёт до перезагрузки — берём свежий; удалённых с устройства не показываем.
  const loved = likes.map((t) => (t.kind === "file" ? files.find((f) => f.id === t.id) : t)).filter((t) => t !== undefined);
  const add = async (list: FileList | null) => {
    if (!owner || !list?.length) return;
    setBusy(true); setErr("");
    try { const r = await addFiles(owner, [...list]); setErr(r.error); if (r.added) toast("Добавлено"); } catch { setErr("Браузер не даёт сохранить файл"); }
    setBusy(false); if (pick.current) pick.current.value = "";
  };
  const drop = (id: string) => { dropTrack(id); useMusicLibrary.getState().forget(id); void removeFile(id).catch(() => setErr("Не удалось удалить файл")); };
  return <>
    <section className={s.sec}>
      <h2 className={s.cap}>Мои файлы</h2>
      <input ref={pick} type="file" accept="audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav,.flac" multiple hidden onChange={(e) => void add(e.target.files)} />
      <button className={s.add} disabled={busy || !owner} onClick={() => pick.current?.click()}><Icon name="plus" /><span><b>{busy ? "Добавляю…" : "Добавить музыку"}</b><small>Хранится только на этом устройстве</small></span></button>
      {err && <p className={s.err} role="alert">{err}</p>}
      {ready && files.length > 0 && <ol className={s.list}>{files.map((t, i) => <Row key={t.id} list={files} i={i} onRemove={() => drop(t.id)} />)}</ol>}
    </section>
    <section className={s.sec}><h2 className={s.cap}>Любимое</h2>{loved.length ? <ol className={s.list}>{loved.map((t, i) => <Row key={t.id} list={loved} i={i} />)}</ol> : <p className={s.none}>Пока пусто</p>}</section>
    {shows.length > 0 && <section className={s.sec}><h2 className={s.cap}>Подписки</h2><div className={s.cards}>{shows.map((x) => <ShowCard key={x.id} x={x} />)}</div></section>}
    {clips > 0 && <Clips only="mine" />}
  </>;
}

function BackHead({ cover, title, sub, children }: { cover?: string; title: string; sub: string; children?: React.ReactNode }) {
  const { go, isMob } = useYg(), back = () => go("/music", "pop");
  useBack(back);
  return <>
    <button className={isMob ? "ym-back" : "yg-crs-back"} onClick={back}><Icon name="caret-left" /><span data-no-i18n>YeahMusic</span></button>
    <div className={`${s.hero} ${s.top}`}><Cover src={cover} eager /><div><h1 data-no-i18n>{title}</h1><p>{sub}</p>{children}</div></div>
  </>;
}
export function CollectionPage({ c }: { c: Collection }) {
  return <div className={`yg-page ${s.page}`}><BackHead cover={c.cover} title={c.title} sub={c.subtitle}><PlayAll c={c} /></BackHead>
    <ol className={s.list}>{c.tracks.map((t, i) => <Row key={t.id} list={c.tracks} i={i} num={c.kind !== "music"} note={c.kind === "story" ? "" : t.artist.split(" · ")[1] ?? ""} />)}</ol></div>;
}
const day = (d: string) => (/^\d{4}-\d\d-\d\d$/.test(d) ? new Date(d + "T12:00:00").toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" }) : "");
export function ShowPage({ id }: { id: number }) {
  const [res, setRes] = useState<{ show: Show; episodes: Episode[] } | null>(null), [err, setErr] = useState(""), [n, setN] = useState(0), [max, setMax] = useState(30);
  const saved = useMusicLibrary((l) => l.shows.find((x) => x.id === id)), on = !!saved, show = res?.show ?? saved;
  useEffect(() => {
    const c = new AbortController();
    fetch(`/api/music/podcasts/${id}`, { signal: c.signal }).then(async (r) => { const d = await r.json(); if (r.ok) setRes(d); else setErr(d.error ?? "Каталог подкастов не отвечает"); }).catch(() => { if (!c.signal.aborted) setErr("Нет связи"); });
    return () => c.abort();
  }, [id, n]);
  const list = res?.episodes ?? [];
  return <div className={`yg-page ${s.page}`} aria-busy={!res && !err}>
    <BackHead cover={show?.cover} title={show?.title ?? "Подкаст"} sub={show?.author ?? ""}>{show && <button className={s.playAll} data-ghost={on} aria-pressed={on} onClick={() => useMusicLibrary.getState().follow(show)}><Icon name={on ? "check" : "plus"} />{on ? "В подписках" : "Подписаться"}</button>}</BackHead>
    {err ? <p className={s.err} role="alert">{err} <button onClick={() => { setErr(""); setN((x) => x + 1); }}>Повторить</button></p>
      : !res ? <div className={s.cards}>{[0, 1, 2, 3, 4].map((i) => <i key={i} className={s.sk} />)}</div>
      : list.length ? <><ol className={s.list}>{list.slice(0, max).map((t, i) => <Row key={t.id} list={list} i={i} note={day(t.date)} />)}</ol>{list.length > max && <button className={s.more} onClick={() => setMax(max + 30)}>Показать ещё</button>}</>
      : <p className={s.none}>Выпусков пока нет</p>}
  </div>;
}
