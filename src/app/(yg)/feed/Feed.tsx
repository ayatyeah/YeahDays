"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createPortal } from "react-dom";
import { Icon } from "@/components/yg/Icon";
import MediaSwitch from "@/components/yg/MediaSwitch";
import { FEED, type FeedItem } from "@/lib/feed";
import { haptic } from "@/lib/haptics";
import styles from "./feed.module.css";

type Stat = { likes: number; comments: number; liked: boolean; saved: boolean };
type Friend = { id: string; name: string };
type Inbox = { id: string; itemId: string; note: string | null; at: string; seen: boolean; from: string };
type Comment = { id: string; text: string; at: string; mine: boolean; name: string };
type Sheet = { kind: "comments" | "send"; item: FeedItem } | { kind: "inbox" } | null;

const EMPTY: Stat = { likes: 0, comments: 0, liked: false, saved: false };
const num = (n: number) => (n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(".0", "") + "K" : String(n));
const post = (body: unknown) => fetch("/api/feed", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/* Иконки действий — свои, с заливкой для «включено». */
const I = {
  heart: (on: boolean) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.6C1.5 7.4 3.7 4 7.2 4c2 0 3.6 1.1 4.8 2.8C13.2 5.1 14.8 4 16.8 4c3.5 0 5.7 3.4 4.5 6.9-1.8 5-9.3 9.6-9.3 9.6z" fill={on ? "#FF4D6A" : "none"} stroke={on ? "#FF4D6A" : "currentColor"} strokeWidth="2" strokeLinejoin="round" /></svg>,
  chat: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4A8 8 0 1 1 20 12z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>,
  save: (on: boolean) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-6-4.2-6 4.2z" fill={on ? "#FFC94D" : "none"} stroke={on ? "#FFC94D" : "currentColor"} strokeWidth="2" strokeLinejoin="round" /></svg>,
  repost: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4l7 7-7 7v-4c-5 0-8.5 1.5-11 5 1-5 4-9.5 11-10.5z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>,
  send: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 2.5 10.5 13.5M21.5 2.5l-7 19-4-8-8-4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /></svg>,
  inbox: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 13l3-8h12l3 8v6H3zM3 13h5l1.5 3h5L16 13h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>,
};

/**
 * Лента: ролики на весь экран, листаются вверх-вниз с «защёлкой».
 * Справа — лайк, комментарии, сохранить, репост (ссылкой наружу) и
 * «отправить» другу внутри YeahGrind; слева сверху — входящие от друзей.
 */
export default function Feed() {
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(true);
  useEffect(() => { const update = () => setVisible(document.visibilityState === "visible"); update(); document.addEventListener("visibilitychange", update); return () => document.removeEventListener("visibilitychange", update); }, []);
  const [muted, setMuted] = useState(true);
  const [stats, setStats] = useState<Record<string, Stat>>({});
  const [friends, setFriends] = useState<Friend[]>([]);
  const [inbox, setInbox] = useState<Inbox[]>([]);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [toast, setToast] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const deep = useSearchParams().get("v");

  const say = useCallback((t: string) => { setToast(t); setTimeout(() => setToast((x) => (x === t ? "" : x)), 2000); }, []);
  const load = useCallback(async () => {
    try { const r = await fetch("/api/feed", { cache: "no-store" }); if (!r.ok) return; const d = await r.json(); setStats(d.items); setFriends(d.friends); setInbox(d.inbox); } catch { /* без сети — лента работает и так */ }
  }, []);
  useEffect(() => { void load(); }, [load]);

  // Ссылка из репоста или входящих: /feed?v=<id> — сразу к этому ролику.
  const goTo = useCallback((id: string, smooth = true) => {
    const i = FEED.findIndex((f) => f.id === id); if (i < 0) return;
    box.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ behavior: smooth ? "smooth" : "instant" });
  }, []);
  useEffect(() => { if (deep) goTo(deep, false); }, [deep, goTo]);

  useEffect(() => {
    const root = box.current; if (!root) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting && e.intersectionRatio > 0.6) setActive(Number((e.target as HTMLElement).dataset.i));
    }, { root, threshold: [0.6] });
    root.querySelectorAll("[data-i]").forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || sheet) return;
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      e.preventDefault();
      const next = Math.max(0, Math.min(FEED.length - 1, active + (e.key === "ArrowDown" ? 1 : -1)));
      box.current?.querySelector(`[data-i="${next}"]`)?.scrollIntoView({ behavior: "smooth" });
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [active, sheet]);

  /** Лайк и сохранение — сразу на экране, потом на сервере; не вышло — откат. */
  const react = async (id: string, kind: "like" | "save") => {
    const s = stats[id] ?? EMPTY, on = kind === "like" ? !s.liked : !s.saved;
    haptic(on ? "success" : "tap");
    const next = kind === "like" ? { ...s, liked: on, likes: s.likes + (on ? 1 : -1) } : { ...s, saved: on };
    setStats((x) => ({ ...x, [id]: next }));
    if (kind === "save") say(on ? "Сохранено" : "Убрано из сохранённых");
    const r = await post({ action: (on ? "" : "un") + kind, itemId: id }).catch(() => null);
    if (!r?.ok) { setStats((x) => ({ ...x, [id]: s })); say("Не получилось, попробуй ещё раз"); }
  };

  const repost = async (item: FeedItem) => {
    haptic();
    const url = `${location.origin}/feed?v=${item.id}`;
    try {
      if (navigator.share) { await navigator.share({ title: item.title, text: `${item.title} — YeahGrind`, url }); return; }
      await navigator.clipboard.writeText(url); say("Ссылка скопирована");
    } catch { /* закрыли меню */ }
  };

  const unread = inbox.filter((x) => !x.seen).length;
  const openInbox = () => {
    haptic(); setSheet({ kind: "inbox" });
    if (unread) { setInbox((x) => x.map((m) => ({ ...m, seen: true }))); void post({ action: "seen" }); }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.feed} ref={box} data-noptr aria-label="Лента роликов">
        {FEED.map((item, i) => {
          const s = stats[item.id] ?? EMPTY;
          return (
            <Clip key={item.id} item={item} i={i} on={visible && i === active} near={visible && Math.abs(i - active) <= 1} muted={muted} setMuted={setMuted}
              onDouble={() => { if (!s.liked) void react(item.id, "like"); }}>
              <div className={styles.actions}>
                <button aria-label="Нравится" aria-pressed={s.liked} className={s.liked ? styles.liked : undefined} onClick={() => void react(item.id, "like")}>{I.heart(s.liked)}<span>{num(s.likes)}</span></button>
                <button aria-label="Комментарии" onClick={() => { haptic(); setSheet({ kind: "comments", item }); }}>{I.chat}<span>{num(s.comments)}</span></button>
                <button aria-label="Сохранить" aria-pressed={s.saved} onClick={() => void react(item.id, "save")}>{I.save(s.saved)}<span>{s.saved ? "Сохр." : "Сохранить"}</span></button>
                <button aria-label="Репост" onClick={() => void repost(item)}>{I.repost}<span>Репост</span></button>
                <button aria-label="Отправить другу" onClick={() => { haptic(); setSheet({ kind: "send", item }); }}>{I.send}<span>Другу</span></button>
              </div>
            </Clip>
          );
        })}
      </div>

      <div className={styles.media}><MediaSwitch at="/feed" /></div>
      <button className={styles.inboxBtn} onClick={openInbox} aria-label={unread ? `Входящие: ${unread} новых` : "Входящие"}>
        {I.inbox}{unread > 0 && <b>{unread}</b>}
      </button>

      {sheet && <BottomSheet onClose={() => setSheet(null)} title={sheet.kind === "comments" ? "Комментарии" : sheet.kind === "send" ? "Отправить другу" : "Входящие"}>
        {sheet.kind === "comments" && <Comments item={sheet.item} onCount={(n) => setStats((x) => ({ ...x, [sheet.item.id]: { ...(x[sheet.item.id] ?? EMPTY), comments: n } }))} />}
        {sheet.kind === "send" && <SendToFriend item={sheet.item} friends={friends} done={(n) => { setSheet(null); haptic("success"); say(n === 1 ? "Отправлено" : `Отправлено: ${n}`); }} />}
        {sheet.kind === "inbox" && <InboxList list={inbox} open={(id) => { setSheet(null); goTo(id); }} />}
      </BottomSheet>}

      {toast && <div className={styles.toast} role="status">{toast}</div>}
    </div>
  );
}

function Clip({ item, i, on, near, muted, setMuted, onDouble, children }: { item: FeedItem; i: number; on: boolean; near: boolean; muted: boolean; setMuted: (v: boolean) => void; onDouble: () => void; children: React.ReactNode }) {
  const v = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0); const tapTimer = useRef(0);
  useEffect(() => () => clearTimeout(tapTimer.current), []);
  useEffect(() => { if (!near) v.current?.load(); }, [near]);

  useEffect(() => {
    const el = v.current; if (!el) return;
    if (on && !paused) { el.muted = muted; void el.play().catch(() => { el.muted = true; setMuted(true); void el.play().catch(() => setPaused(true)); }); }
    else el.pause();
  }, [on, paused, muted, setMuted]);
  useEffect(() => { if (!on) setPaused(false); }, [on]);

  // Одно касание — пауза/звук, двойное — лайк с сердечком.
  const tap = () => {
    const now = performance.now();
    if (now - lastTap.current < 280) { clearTimeout(tapTimer.current); lastTap.current = 0; setBurst((b) => b + 1); onDouble(); return; }
    lastTap.current = now;
    tapTimer.current = window.setTimeout(() => { haptic(); if (muted) { setMuted(false); return; } setPaused((p) => !p); }, 280);
  };

  return (
    <section className={styles.clip} data-i={i} aria-label={item.title}>
      <div className={styles.bg} style={{ backgroundImage: near ? `url(${item.poster})` : undefined }} aria-hidden="true" />
      <video ref={v} className={styles.video} src={near ? item.src : undefined} poster={near ? item.poster : undefined} playsInline loop muted={muted}
        preload={on ? "auto" : near ? "metadata" : "none"} onClick={tap}
        onTimeUpdate={(e) => { const t = e.currentTarget; if (t.duration) setProgress(t.currentTime / t.duration); }}>
        {item.captions && <track kind="subtitles" srcLang="ru" label="Русские" src={item.captions} default />}
      </video>
      {burst > 0 && <span key={burst} className={styles.burst} aria-hidden="true">{I.heart(true)}</span>}
      {on && paused && <span className={styles.big} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg></span>}
      {on && muted && <button className={styles.sound} onClick={() => { haptic(); setMuted(false); }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4zM22 9l-6 6M16 9l6 6" /></svg>Звук
      </button>}
      <div className={styles.info}>
        <span className={styles.course}>{item.course}</span>
        <h2>{item.title}</h2>
        <p>{item.meta}</p>
        {item.href && <Link className={styles.lecture} href={item.href}><Icon name="book-open-text" />К лекции</Link>}
      </div>
      {children}
      <div className={styles.bar} aria-hidden="true"><i style={{ transform: `scaleX(${progress})` }} /></div>
    </section>
  );
}

/** Шторка снизу: закрывается по фону, Esc и свайпом вниз за «ручку». */
function BottomSheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y0: number; dy: number } | null>(null);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  // Шторка — поверх нижней панели: выносим её из страницы в корень интерфейса
  // (страница сдвигается анимацией и лежит под панелью).
  const host = document.querySelector(".ym") ?? document.querySelector(".yg") ?? document.body;
  return createPortal(
    <div className={styles.sheetWrap} role="dialog" aria-modal="true" aria-label={title}>
      <button className={styles.scrim} aria-label="Закрыть" onClick={onClose} />
      <div className={styles.sheet} ref={ref}>
        <div className={styles.grab}
          onPointerDown={(e) => { drag.current = { y0: e.clientY, dy: 0 }; e.currentTarget.setPointerCapture(e.pointerId); if (ref.current) ref.current.style.transition = "none"; }}
          onPointerMove={(e) => { const d = drag.current; if (!d || !ref.current) return; d.dy = Math.max(0, e.clientY - d.y0); ref.current.style.transform = `translateY(${d.dy}px)`; }}
          onPointerUp={() => { const d = drag.current; drag.current = null; if (!ref.current) return; ref.current.style.transition = ""; if (d && d.dy > 90) onClose(); else ref.current.style.transform = ""; }}>
          <i /><b>{title}</b>
        </div>
        {children}
      </div>
    </div>,
    host,
  );
}

function Comments({ item, onCount }: { item: FeedItem; onCount: (n: number) => void }) {
  const [list, setList] = useState<Comment[] | null>(null);
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const [cursor, setCursor] = useState<string | null>(null); const [paging, setPaging] = useState(false); const [attempt, setAttempt] = useState(0);
  const total = useRef(0), alive = useRef(true);
  const count = (n: number) => { total.current = n; onCount(n); };
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controller = new AbortController(); alive.current = true; setErr('');
    fetch(`/api/feed/comments?item=${item.id}`, { cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]) })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error); return d; })
      .then(d => { if (!controller.signal.aborted) { setList(d.comments); setCursor(d.nextCursor); count(d.total); } })
      .catch(e => { if (!controller.signal.aborted) setErr((e as Error).message || 'Не удалось загрузить комментарии'); });
    return () => { alive.current = false; controller.abort(); };
  }, [item.id, attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  const more = async () => {
    if (!cursor || paging) return; setPaging(true); setErr('');
    try {
      const r = await fetch(`/api/feed/comments?item=${item.id}&cursor=${encodeURIComponent(cursor)}`, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      if (!alive.current) return;
      setList(l => [...new Map([...d.comments, ...(l ?? [])].map((c: Comment) => [c.id, c])).values()]); setCursor(d.nextCursor); count(d.total);
    } catch (e) { if (alive.current) setErr((e as Error).message); }
    finally { if (alive.current) setPaging(false); }
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); const t = text.trim(); if (!t || busy || !list) return;
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/feed/comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ itemId: item.id, text: t }), signal: AbortSignal.timeout(10000) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error);
      if (!alive.current) return;
      setList(l => [...(l ?? []), d.comment]); count(total.current + 1); setText(''); haptic('success');
      requestAnimationFrame(() => end.current?.scrollIntoView({ block: 'end' }));
    } catch (e) { if (alive.current) { setErr((e as Error).message || 'Не получилось'); haptic('error'); } }
    finally { if (alive.current) setBusy(false); }
  };
  const del = async (id: string) => {
    if (!confirm('Удалить комментарий?') || busy) return;
    setBusy(true); setErr('');
    try {
      const r = await fetch(`/api/feed/comments?id=${encodeURIComponent(id)}`, { method: 'DELETE', signal: AbortSignal.timeout(10000) });
      if (!r.ok) throw new Error('Не получилось удалить комментарий');
      if (alive.current) { setList(l => (l ?? []).filter(c => c.id !== id)); count(Math.max(0, total.current - 1)); }
    } catch (e) { if (alive.current) setErr((e as Error).message); }
    finally { if (alive.current) setBusy(false); }
  };
  return <>
    <div className={styles.list}>
      {!list && !err && [0, 1, 2].map(i => <i key={i} className={styles.sk} />)}
      {cursor && <button className={styles.lecture} disabled={paging} onClick={() => void more()}>{paging ? 'Загружаем…' : 'Предыдущие комментарии'}</button>}
      {list && !list.length && <p className={styles.none}>Пока тихо. Напиши первым 👇</p>}
      {list?.map(c => <div key={c.id} className={styles.cmt}>
        <span className={styles.ava}>{c.name.slice(0, 1).toUpperCase()}</span>
        <div><b>{c.name}<small>{new Date(c.at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })}</small></b><p>{c.text}</p></div>
        {c.mine && <button disabled={busy} aria-label="Удалить комментарий" onClick={() => void del(c.id)}><Icon name="trash" /></button>}
      </div>)}
      <div ref={end} />
    </div>
    {err && <p className={styles.err} role="alert">{err}{!list && <button onClick={() => setAttempt(n => n + 1)}>Повторить</button>}</p>}
    <form className={styles.write} onSubmit={send}>
      <input value={text} onChange={e => setText(e.target.value)} maxLength={500} placeholder="Добавить комментарий…" aria-label="Комментарий" />
      <button disabled={!list || !text.trim() || busy} aria-label="Отправить комментарий">{I.send}</button>
    </form>
  </>;
}

function SendToFriend({ item, friends, done }: { item: FeedItem; friends: Friend[]; done: (n: number) => void }) {
  const [pick, setPick] = useState<string[]>([]); const [note, setNote] = useState(""); const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const shown = friends.filter((f) => f.name.toLowerCase().includes(q.trim().toLowerCase()));
  const send = async () => {
    if (!pick.length || busy) return; setBusy(true); setErr("");
    try { const r = await post({ action: "send", itemId: item.id, to: pick, note }); const d = await r.json(); if (!r.ok) throw new Error(d.error); done(d.sent); }
    catch (e) { setErr((e as Error).message || "Не получилось"); haptic("error"); } finally { setBusy(false); }
  };
  if (!friends.length) return <div className={styles.none}><p>У тебя пока нет друзей в YeahGrind.</p><Link className={styles.lecture} href="/profile">Пригласить друга</Link></div>;
  return <>
    {friends.length > 6 && <input className={styles.search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Найти друга" aria-label="Найти друга" />}
    <div className={styles.friends}>
      {shown.map((f) => { const on = pick.includes(f.id); return (
        <button key={f.id} className={on ? styles.picked : undefined} aria-pressed={on} onClick={() => { haptic(); setPick((p) => (on ? p.filter((x) => x !== f.id) : [...p, f.id])); }}>
          <span className={styles.ava}>{f.name.slice(0, 1).toUpperCase()}{on && <Icon name="check" />}</span>{f.name}
        </button>); })}
    </div>
    {err && <p className={styles.err}>{err}</p>}
    <div className={styles.write}>
      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={`«${item.title}» — добавь пару слов`} aria-label="Сообщение другу" />
      <button disabled={!pick.length || busy} onClick={() => void send()} aria-label="Отправить">{I.send}</button>
    </div>
  </>;
}

function InboxList({ list, open }: { list: Inbox[]; open: (itemId: string) => void }) {
  if (!list.length) return <p className={styles.none}>Здесь появятся ролики, которые пришлют друзья.</p>;
  return <div className={styles.list}>{list.map((m) => {
    const item = FEED.find((f) => f.id === m.itemId)!;
    return <button key={m.id} className={styles.inboxItem} onClick={() => open(m.itemId)}>
      <span className={styles.thumb} style={{ backgroundImage: `url(${item.poster})` }} />
      <span><b>{m.from}</b> прислал(а) «{item.title}»{m.note && <q>{m.note}</q>}<small>{new Date(m.at).toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}</small></span>
    </button>;
  })}</div>;
}
