"use client";
/** Мини-плеер над нижней панелью (телефон) или внизу боковой (компьютер) и большой плеер. */
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { clockOf } from "@/lib/yg/music/format";
import { useMusicLibrary } from "@/store/useMusicLibrary";
import { useCopy } from "@/i18n/useCopy";
import { Icon } from "../Icon";
import { useYg } from "../state";
import { useFiles } from "./files";
import { Cover, Eq, LikeBtn } from "./parts";
import { currentOf, cycleRepeat, jump, next, prev, seek, setRate, setSleep, setVolume, skip, stopMusic, toggle, toggleShuffle, useCurrent, usePlayer } from "./player";
import s from "./music.module.css";

/** Где мини-плеер не мешает: в чате, ленте, конспектах и тестах внизу свои кнопки. */
const HERE = ["/schedule", "/deadlines", "/courses", "/profile", "/workspace", "/settings", "/account", "/map"];
const shown = (path: string) => HERE.includes(path) || path === "/music" || path.startsWith("/music/") || /^\/courses\/[a-z]+$/.test(path);

/** Медиатека аккаунта и адреса его файлов готовы до первого нажатия. */
export function MusicRuntime() {
  const { data, status } = useSession(), id = data?.user?.id ?? null;
  useEffect(() => {
    if (status === "loading") return;
    const was = useMusicLibrary.getState().owner;
    if (was && was !== id) stopMusic();
    useMusicLibrary.getState().activate(id);
  }, [id, status]);
  return null;
}
/** Виден ли мини-плеер телефона: под него страница оставляет место снизу. */
export const useMiniShown = () => { const path = usePathname(), t = useCurrent(); return !!t && shown(path); };
export function MusicMini({ rail, open: wide }: { rail?: boolean; open?: boolean }) {
  const T = useCopy(), t = useCurrent(), path = usePathname();
  const playing = usePlayer((p) => p.playing), error = usePlayer((p) => p.error);
  // Вбок — соседний трек, вверх — большой плеер. Нажатие после жеста не считается.
  const g = useRef<{ x: number; y: number; dx: number; dy: number } | null>(null), swiped = useRef(false), slide = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => { const p = g.current; if (!p) return; p.dx = e.clientX - p.x; p.dy = e.clientY - p.y; if (!swiped.current && (Math.abs(p.dx) > 10 || p.dy < -10)) { swiped.current = true; e.currentTarget.setPointerCapture(e.pointerId); } if (slide.current && Math.abs(p.dx) > Math.abs(p.dy)) { slide.current.style.transition = "none"; slide.current.style.transform = `translateX(${p.dx * 0.5}px)`; } };
  const up = (e: React.PointerEvent) => {
    const p = g.current; g.current = null;
    if (slide.current) { slide.current.style.transition = "transform .3s cubic-bezier(.2,.8,.2,1)"; slide.current.style.transform = ""; }
    if (!p || e.type === "pointercancel") return;
    if (Math.abs(p.dx) > 56 && Math.abs(p.dx) > Math.abs(p.dy)) (p.dx < 0 ? next : prev)();
    else if (p.dy < -32) usePlayer.setState({ open: true });
  };
  const drag = rail ? {} : { onPointerDown: (e: React.PointerEvent) => { swiped.current = false; if (e.isPrimary) g.current = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; }, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onClickCapture: (e: React.MouseEvent) => { if (swiped.current) { swiped.current = false; e.stopPropagation(); e.preventDefault(); } } };
  if (!t || (!rail && !shown(path))) return null;
  const full = !rail || wide;
  return <div data-no-i18n className={rail ? s.railMini : s.mini} data-open={wide} {...drag}>
    <div ref={slide} className={full ? s.slide : undefined}><button className={s.miniMain} onClick={() => usePlayer.setState({ open: true })} aria-label={`${T("Открыть плеер")}: ${t.title}`}>
      <span className={s.thumb}><Cover src={t.cover} eager />{!full && <Eq on={playing} />}</span>
      {full && <span className={s.rowTx}><b>{t.title}</b><small role={error ? "alert" : undefined}>{error ? T(error) : t.artist}</small></span>}
    </button></div>
    {full && <button className={s.ctl} onClick={toggle} aria-label={T(playing ? "Пауза" : "Слушать")}><Icon name={playing ? "pause" : "play"} fill /></button>}
    {!rail && <button className={s.ctl} onClick={next} aria-label={T("Следующий")}><Icon name="skip-forward" fill /></button>}
    {full && <Line />}
  </div>;
}
export function MusicFull() {
  const path = usePathname(), open = usePlayer((p) => p.open && !!currentOf(p));
  useFiles(useMusicLibrary((l) => l.owner)); // адреса своих файлов нужны плееру на любой странице
  useEffect(() => { usePlayer.setState({ open: false }); }, [path]);
  return open ? <Full /> : null;
}
function Line() { const p = usePlayer((x) => (x.duration ? x.time / x.duration : 0)); return <i className={s.line} aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, p)})` }} /></i>; }

function Scrub() {
  const time = usePlayer((p) => p.time), duration = usePlayer((p) => p.duration), [drag, setDrag] = useState<number | null>(null);
  const v = drag ?? time, drop = () => { if (drag !== null) { seek(drag); setDrag(null); } };
  return <div className={s.scrub}>
    <input type="range" min={0} max={Math.max(1, Math.floor(duration))} step={1} value={Math.min(v, duration || 1)} aria-label="Место в записи" aria-valuetext={clockOf(v)} style={{ "--p": duration ? v / duration : 0 } as React.CSSProperties}
      onChange={(e) => setDrag(Number(e.target.value))} onPointerUp={drop} onKeyUp={drop} onBlur={drop} />
    <div><time>{clockOf(v)}</time><time>−{clockOf(Math.max(0, duration - v))}</time></div>
  </div>;
}
const RATES = [1, 1.25, 1.5, 1.75, 2];
function Full() {
  const { isMob, go } = useYg();
  const p = usePlayer(), t = currentOf(p), rate = useMusicLibrary((l) => l.rate), volume = useMusicLibrary((l) => l.volume);
  const box = useRef<HTMLDivElement>(null), [menu, setMenu] = useState(false), [left, setLeft] = useState(0);
  const close = () => usePlayer.setState({ open: false });
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null; box.current?.focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key !== "Tab" || !box.current) return;
      const all = [...box.current.querySelectorAll<HTMLElement>("button, input")], edge = e.shiftKey ? all[0] : all[all.length - 1], at = document.activeElement;
      if (at === edge || !box.current.contains(at) || (e.shiftKey && at === box.current)) { e.preventDefault(); (e.shiftKey ? all[all.length - 1] : all[0])?.focus(); }
    };
    window.addEventListener("keydown", k); return () => { window.removeEventListener("keydown", k); was?.focus?.({ preventScroll: true }); };
  }, []);
  useEffect(() => { if (typeof p.sleep !== "number") return; const u = () => setLeft(Math.max(1, Math.ceil(((usePlayer.getState().sleep as number) - Date.now()) / 60_000))); u(); const i = setInterval(u, 5000); return () => clearInterval(i); }, [p.sleep]);
  // Свайп вниз из любого места сворачивает плеер. Если список прокручен, жест сначала листает его.
  const bye = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hide = () => {
    const el = box.current;
    if (!isMob || !el || matchMedia("(prefers-reduced-motion: reduce)").matches) { close(); return; }
    if (bye.current) return;
    el.style.transition = "transform .24s cubic-bezier(.3,0,.8,.6)"; el.style.transform = "translateY(100%)";
    bye.current = setTimeout(close, 230);
  };
  const hideRef = useRef(hide); useEffect(() => { hideRef.current = hide; });
  useEffect(() => () => clearTimeout(bye.current), []);
  const has = !!t;
  useEffect(() => {
    const el = box.current; if (!el || !isMob) return;
    let g: { x: number; y: number; on: boolean; d: number; v: number; at: number } | null = null;
    const back = () => { if (g?.on) { el.style.transition = ""; el.style.transform = ""; delete el.dataset.drag; } g = null; };
    const start = (e: TouchEvent) => {
      if (e.touches.length > 1) { back(); return; }
      const at = e.target as Element, list = at.closest("[data-scroll]");
      if (bye.current || at.closest("input") || (list && list.scrollTop > 0)) { g = null; return; }
      g = { x: e.touches[0].clientX, y: e.touches[0].clientY, on: false, d: 0, v: 0, at: e.timeStamp };
    };
    const move = (e: TouchEvent) => {
      if (!g) return;
      const dx = e.touches[0].clientX - g.x, dy = e.touches[0].clientY - g.y;
      if (!g.on) {
        if (!dx && !dy) return;
        if (dy <= Math.abs(dx) || !e.cancelable) { g = null; return; } // вверх и вбок — не наше
        g.on = true; el.dataset.drag = ""; el.style.transition = "none";
      }
      e.preventDefault();
      const d = Math.max(0, dy), dt = Math.max(1, e.timeStamp - g.at);
      g.v = g.v * 0.4 + ((d - g.d) / dt) * 0.6; g.d = d; g.at = e.timeStamp;
      el.style.transform = `translateY(${d}px)`;
    };
    const end = (e: TouchEvent) => {
      if (!g?.on) { g = null; return; }
      const v = e.timeStamp - g.at > 80 ? 0 : g.v; // палец остановился — это не бросок
      if (g.d > 120 || (g.d > 24 && v > 0.5)) { g = null; hideRef.current(); } else back();
    };
    el.addEventListener("touchstart", start, { passive: true }); el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end); el.addEventListener("touchcancel", back);
    return () => { el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move); el.removeEventListener("touchend", end); el.removeEventListener("touchcancel", back); };
  }, [isMob, has]);
  if (!t) return null;
  const talk = t.kind === "episode", rest = p.order.slice(p.pos + 1, p.pos + 31);
  return <>
    <div className={s.scrim} onClick={close} />
    <div className={s.full} ref={box} role="dialog" aria-modal="true" aria-label="Плеер" tabIndex={-1} data-noswipe>
      <div className={s.grab}>
        <button className={s.ctl} onClick={hide} aria-label="Свернуть"><Icon name={isMob ? "caret-down" : "caret-right"} /></button>
        <span data-no-i18n>YeahMusic</span>
        <button className={s.ctl} onClick={stopMusic} aria-label="Выключить"><Icon name="x" /></button>
      </div>
      <div className={s.fullIn} data-scroll>
        <Cover src={t.cover} eager className={s.art} on={p.playing} />
        <div className={s.what}><div><h2 data-no-i18n>{t.title}</h2>{t.from && t.from !== "mine" ? <button onClick={() => { close(); go(`/music/${t.from}`, "push"); }} data-no-i18n>{t.artist}</button> : <p data-no-i18n>{t.artist}</p>}</div><LikeBtn track={t} /></div>
        {p.error && <p className={s.err} role="alert">{p.error} <button onClick={toggle}>Повторить</button></p>}
        <Scrub key={t.id} />
        <div className={s.keys}>
          {talk ? <button className={s.ctl} onClick={() => skip(-15)} aria-label="Назад на 15 секунд"><span className={s.sec15}>−15</span></button> : <button className={s.ctl} data-on={p.shuffle} aria-pressed={p.shuffle} onClick={toggleShuffle} aria-label="Перемешать"><Icon name="shuffle" /></button>}
          <button className={s.ctl} onClick={prev} aria-label="Предыдущий"><Icon name="skip-back" fill /></button>
          <button className={s.playBig} onClick={toggle} aria-label={p.playing ? "Пауза" : "Слушать"} data-load={p.loading}><Icon name={p.playing ? "pause" : "play"} fill /></button>
          <button className={s.ctl} onClick={next} aria-label="Следующий"><Icon name="skip-forward" fill /></button>
          {talk ? <button className={s.ctl} onClick={() => skip(15)} aria-label="Вперёд на 15 секунд"><span className={s.sec15}>+15</span></button> : <button className={s.ctl} data-on={p.repeat !== "off"} onClick={cycleRepeat} aria-label={p.repeat === "one" ? "Повтор: один трек" : p.repeat === "all" ? "Повтор: всё" : "Повтор выключен"}><Icon name="repeat" />{p.repeat === "one" && <sup>1</sup>}</button>}
        </div>
        <div className={s.extra}>
          {talk && <button onClick={() => setRate(RATES[(RATES.indexOf(rate) + 1) % RATES.length])} aria-label={`Скорость ${rate}`}><Icon name="lightning" />{String(rate).replace(".", ",")}×</button>}
          <button onClick={() => setMenu(!menu)} aria-expanded={menu} data-on={p.sleep !== null}><Icon name="moon" />{p.sleep === null ? "Таймер сна" : p.sleep === "end" ? "До конца трека" : `${left} мин`}</button>
          {!isMob && <label className={s.vol}><Icon name="speaker-high" /><input type="range" min={0} max={1} step={0.05} value={volume} style={{ "--p": volume } as React.CSSProperties} onChange={(e) => setVolume(Number(e.target.value))} aria-label="Громкость" /></label>}
        </div>
        {menu && <div className={s.sleep}>{([15, 30, 60, "end", null] as const).map((v) => <button key={String(v)} onClick={() => { setSleep(v); setMenu(false); }}>{v === null ? "Выключить" : v === "end" ? "До конца трека" : `${v} мин`}</button>)}</div>}
        {rest.length > 0 && <section className={s.queue}><h3 className={s.cap}>Дальше</h3><ol className={s.list}>{rest.map((q, i) => { const x = p.queue[q]; return <li key={x.id} className={s.row}><button className={s.rowMain} onClick={() => jump(p.pos + 1 + i)} aria-label={`Слушать: ${x.title}`}><span className={s.thumb}><Cover src={x.cover} /></span><span className={s.rowTx}><b data-no-i18n>{x.title}</b><small data-no-i18n>{x.artist}</small></span>{x.duration ? <time>{clockOf(x.duration)}</time> : null}</button></li>; })}</ol></section>}
      </div>
    </div>
  </>;
}
