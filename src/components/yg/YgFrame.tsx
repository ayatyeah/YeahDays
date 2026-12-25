"use client";
import { useCopy } from "@/i18n/useCopy";

import "./yg.css";
import RoutePrefetch from "../RoutePrefetch";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "@/lib/signOut";
import { useSession } from "next-auth/react";
import { useHydrated } from "@/store/useUserStore";
import { useSyncStatus } from "@/store/useSyncStatus";
import { useYgHydrated, useYgStore } from "@/store/useYgStore";
import { useElectiveSync } from "./electiveSync";
import { COURSES, PRACTICE } from "@/lib/yg/data";
import { isLms, isTeams, kindEn, roomText } from "@/lib/yg/schedule";
import { buildingOf, routeUrl } from "@/lib/yg/buildings";
import { DAYS_FULL, MON, W7, clock, pairs } from "@/lib/yg/time";
import { AiLogo, Icon, SoftIcon, YgMark } from "./Icon";
import { MusicFull, MusicMini, MusicRuntime, useMiniShown } from "./music/NowPlaying";
import { Eq } from "./music/parts";
import { usePlayer } from "./music/player";
import NavLiquid, { type NavLiquidApi } from "./NavLiquid";
import { YgContext, useDeadlines, useWeek, useYg, type Anim, type YgCtx, type Zone } from "./state";

const MQ = "(max-width: 760px)";
const subscribeMq = (cb: () => void) => { const m = window.matchMedia(MQ); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
const vib = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* not supported */ } };

/** Имя и первая буква для профиля. */
export function useProfile() {
  const ygT = useCopy();
  const { data } = useSession();
  const name = data?.user?.name?.trim() || data?.user?.email?.split("@")[0] || ygT("Студент");
  const first = name.split(/\s+/)[0];
  return { name: first, letter: first.slice(0, 1).toUpperCase() };
}

export default function YgFrame({ children, requireElective = true }: { children: React.ReactNode; requireElective?: boolean }) {
  const ygT = useCopy();
  const router = useRouter();
  const path = usePathname();
  const ygHydrated = useYgHydrated();
  const { needsSelection } = useElectiveSync();
  const userReady = useHydrated();
  const accent = useYgStore((s) => s.accent);
  const motion = useYgStore((s) => s.prefs.motion);
  // Лёгкий режим для слабых телефонов: без размытий под стеклом, фоновых анимаций и тяжёлых теней.
  useEffect(() => {
    const root = document.documentElement;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const weak = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 3;
    const set = (on: boolean) => { if (on) root.dataset.lite = "1"; else delete root.dataset.lite; };
    if (motion === "less" || weak || sessionStorage.getItem("yg-lite") === "1") { set(true); return; }
    set(false);
    // Проба кадров: 90 кадров после загрузки; если в среднем дольше 22 мс (< ~45 fps) — облегчаем.
    let n = 0, t0 = 0, raf = 0;
    const tick = (t: number) => {
      if (!t0) t0 = t;
      if (++n < 90) { raf = requestAnimationFrame(tick); return; }
      if ((t - t0) / n > 22) { sessionStorage.setItem("yg-lite", "1"); set(true); }
    };
    const start = window.setTimeout(() => { raf = requestAnimationFrame(tick); }, 1500);
    return () => { clearTimeout(start); cancelAnimationFrame(raf); };
  }, [motion]);
  const isMob = useSyncExternalStore(subscribeMq, () => window.matchMedia(MQ).matches, () => null as boolean | null);

  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t); }, []);

  // Тёмный фон под страницей: иначе при прокрутке за край видно светлый body старого сайта.
  useEffect(() => {
    const h = document.documentElement, b = document.body, prev = [h.style.background, b.style.background];
    h.style.background = b.style.background = "var(--yg-app-bg, #0B0B0D)";
    return () => { h.style.background = prev[0]; b.style.background = prev[1]; };
  }, []);

  // Первый вход: сначала элективы.
  useEffect(() => { if (requireElective && needsSelection) router.replace("/onboarding?callbackUrl=" + encodeURIComponent(path + window.location.search)); }, [requireElective, needsSelection, router, path]);

  const [toastS, setToastS] = useState<{ t: string; n: number } | null>(null);
  const toastN = useRef(0);
  const toast = useCallback((t: string) => {
    const n = ++toastN.current;
    setToastS({ t, n });
    setTimeout(() => setToastS((s) => (s && s.n === n ? null : s)), 2100);
  }, []);

  const pendingAnim = useRef<Anim>("tab");
  const go = useCallback((href: string, anim: Anim = "tab") => { pendingAnim.current = anim; router.push(href); }, [router]);

  const [sheet, setSheet] = useState<[number, number] | null>(null);
  const [ctxMenu, setCtxMenu] = useState<{ key: string; y: number } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const openClass = useCallback((d: number, s: number) => { setSheet([d, s]); setMenuOpen(false); }, []);
  useEffect(() => { setSheet(null); setCtxMenu(null); setMenuOpen(false); }, [path]);

  const zones = useRef<Record<string, Zone>>({});
  const dlAct = useRef<Record<string, () => void>>({});
  const back = useRef<(() => void) | null>(null);

  const ctx = useMemo<YgCtx>(() => ({
    isMob: !!isMob, now, loading: !userReady, toast, go, openClass, zones, dlAct, back,
  }), [isMob, now, userReady, toast, go, openClass]);

  const refresh = useCallback(async () => {
    try { await fetch("/api/account/lms", { method: "POST", signal: AbortSignal.timeout(8000) }); } catch { /* календарь не подключён или нет сети */ }
    try { await useSyncStatus.getState().syncNow?.(); } catch { /* повторит сам */ }
  }, []);

  if (!ygHydrated || isMob === null) return <div className="yg" role="status" aria-live="polite" style={{ minHeight: "100vh", background: "var(--yg-app-bg, #0B0B0D)", padding: 32 }}>{ygT("Загружаем расписание…")}</div>;

  return (
    <YgContext.Provider value={ctx}>
      <RoutePrefetch />
      <MusicRuntime />
      <div className="yg"  style={{ position: "relative", minHeight: isMob ? 0 : "100vh", background: "var(--yg-app-bg, #0B0B0D)", color: "var(--yg-app-ink, #EDEDEF)", WebkitFontSmoothing: "antialiased", ["--acc" as string]: accent }}>
        {isMob
          ? <Mobile path={path} calm={motion === "less"} pendingAnim={pendingAnim} sheet={sheet} setSheet={setSheet} ctxMenu={ctxMenu} setCtxMenu={setCtxMenu} refresh={refresh} toast={toastS}>{children}</Mobile>
          : <Desktop path={path} calm={motion === "less"} sheet={sheet} setSheet={setSheet} menuOpen={menuOpen} setMenuOpen={setMenuOpen} toast={toastS}>{children}</Desktop>}
        <MusicFull />
      </div>
    </YgContext.Provider>
  );
}

/* ================= Десктоп ================= */

const NAV = [
  { href: "/workspace", label: "Рабочее пространство", icon: "squares-four" },
  { href: "/schedule", label: "Расписание", icon: "calendar-dots" },
  { href: "/deadlines", label: "Дедлайны", icon: "hourglass-medium" },
  { href: "/courses", label: "Курсы", icon: "books" },
  { href: "/feed", label: "Лента", icon: "film-slate" },
  { href: "/music", label: "YeahMusic", icon: "headphones" },
  { href: "/map", label: "Карта корпуса", icon: "map-trifold" },
  { href: "/chat", label: "ИИ-помощник", icon: "star-four" },
];

function useSoon() {
  const { list } = useDeadlines();
  const active = list.filter((x) => !x.done);
  return { soon: active.filter((x) => x.rel < 2 * 1440).length, urgent: active.filter((x) => x.rel >= 0 && x.rel < 1440).length };
}

function Desktop({ path, calm, sheet, setSheet, menuOpen, setMenuOpen, toast, children }: {
  path: string; calm: boolean; sheet: [number, number] | null; setSheet: (s: null) => void;
  menuOpen: boolean; setMenuOpen: (v: boolean) => void; toast: { t: string; n: number } | null; children: React.ReactNode;
}) {
  const ygT = useCopy();
  const collapsed = useYgStore((s) => s.collapsed);
  const setCollapsed = useYgStore((s) => s.setCollapsed);
  const { go } = useYg();
  const { soon } = useSoon();
  const me = useProfile();
  const open = !collapsed;
  return (
    <div className={"yg-frame" + (calm ? " calm" : "")}>
      <aside data-no-i18n className={"yg-rail" + (open ? " open" : "")} aria-label={ygT("Навигация")}>
        <button className="yg-ri yg-tog" onClick={() => { setCollapsed(!collapsed); setMenuOpen(false); }} aria-label={collapsed ? ygT("Развернуть панель") : ygT("Свернуть панель")} aria-expanded={open}>
          <span className="yg-tile"><YgMark size={30} /></span>
          {open && <span className="yg-wm">YEAHGRIND</span>}
        </button>
        <div className="yg-sep" />
        <nav aria-label={ygT("Разделы")} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {NAV.map((n, i) => {
            const on = path === n.href || path.startsWith(n.href + "/") || (n.href === "/courses" && (path === "/events" || path.startsWith("/events/")));
            return (
              <button key={n.href} className="yg-ri" onClick={() => go(n.href)} aria-current={on ? "page" : undefined} aria-label={ygT(n.label)} data-tip={ygT(n.label)}>
                <span className="yg-tile"><Icon name={n.icon} fill={on} />{n.href === "/deadlines" && soon > 0 && <span className="yg-badge">{soon}</span>}</span>
                {open && <span className="yg-ri-l" style={{ ["--d" as string]: 0.08 + i * 0.05 + "s" }}>{ygT(n.label)}</span>}
              </button>
            );
          })}
        </nav>
        <div style={{ flex: 1 }} />
        <MusicMini rail open={open} />
        <div style={{ position: "relative" }}>
          <button className="yg-ri" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-current={path === "/today" || path.startsWith("/today/") ? "page" : undefined} aria-label={ygT("Меню профиля")} data-tip={me.name}>
            <span className="yg-tile yg-av">{me.letter}</span>
            {open && <span className="yg-ri-sub"><span style={{ color: "var(--y-ink, #EDEDEF)" }}>{me.name}</span><small>{ygT("Студент · AITU")}</small></span>}
          </button>
          {menuOpen && (
            <div className="yg-menu" role="menu">
              <button className="yg-mi" role="menuitem" onClick={() => go("/settings")}><Icon name="gear-six" />{ygT("Настройки")}</button>
              <button className="yg-mi" role="menuitem" onClick={() => go("/onboarding?step=1")}><Icon name="squares-four" />{ygT("Элективы")}</button>
              <div style={{ height: 1, background: "rgba(255,255,255,.07)", margin: "4px 0" }} />
              <button className="yg-mi" role="menuitem" onClick={() => void signOut({ callbackUrl: "/login" })}><Icon name="sign-out" />{ygT("Выйти")}</button>
            </div>
          )}
        </div>
      </aside>
      <main className="yg-main2">
        {children}
        {sheet && <ClassSheet at={sheet} onClose={() => setSheet(null)} />}
        {toast && <div className={"ym-toast yg-dtoast t" + (toast.n % 2)} role="status"><Icon name="check-circle" fill />{toast.t}</div>}
      </main>
    </div>
  );
}

/* ================= Карточка пары ================= */

function useSheetData(at: [number, number]) {
  const ygT = useCopy();
  const w = useWeek();
  const { list } = useDeadlines();
  const [d, s] = at;
  const b = w.blocks(d).find((x) => x.s === s) || w.blocks(d, true).find((x) => x.s === s);
  if (!b) return null;
  const C = COURSES[b.c];
  const dls = list.filter((x) => x.course === b.c && !x.done && x.rel >= -1440).sort((a, z) => a.rel - z.rel).slice(0, 3)
    .map((x) => ({ id: x.id, title: x.title, when: dayWord(x.due, w.today === 6 ? null : w.dateOf(w.today)) + ", " + clock(x.due.getHours() * 60 + x.due.getMinutes()) }));
  const date = w.dateOf(d);
  const [room, building] = b.room.split(" · ");
  const before = w.blocks(d).filter((x) => x.e <= b.s && x.room.endsWith(" · Главный") && x.room !== b.room).pop();
  return {
    name: C.name, abbr: C.code, color: C.color, tint: `color-mix(in srgb, ${C.color} 14%, transparent)`, kind: kindEn(b.kind),
    time: clock(b.s) + "–" + clock(b.e), when: `${DAYS_FULL[d % 7]}, ${date.getDate()} ${MON[date.getMonth()]} · ${pairs(b.n)}`,
    room: isTeams(b.room) ? "Microsoft Teams" : isLms(b.room) ? "learn.astanait.edu.kz/" : room,
    roomSub: isTeams(b.room) ? ygT("Онлайн, вживую: пропускать нельзя") : isLms(b.room) ? ygT("Онлайн-курс, в своём темпе") : building ? ygT("Корпус ") + (buildingOf(b.room)?.label ?? building) : "",
    route: buildingOf(b.room),
    // Внутри главного корпуса ведём до двери; начало — кабинет прошлой пары этого дня, если она тут же.
    inside: building === "Главный" ? `/map?${new URLSearchParams({ ...(before ? { from: before.room.split(" · ")[0].split(" ")[0] } : {}), to: room.split(" ")[0] })}` : null,
    teacher: b.kind === PRACTICE ? C.prac : C.lec, teacherSub: kindEn(b.kind), dls,
  };
}

/** «Сегодня», «Завтра», «Вчера» или день недели. */
export function dayWord(due: Date, today: Date | null): string {
  if (today) {
    const a = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const b = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();
    const diff = Math.round((b - a) / 86_400_000);
    if (diff === 0) return "Сегодня";
    if (diff === 1) return "Завтра";
    if (diff === -1) return "Вчера";
    if (diff > 1 && diff < 7) return W7[(due.getDay() + 6) % 7];
  }
  return `${due.getDate()} ${MON[due.getMonth()]}`;
}

function SheetBody({ sh }: { sh: NonNullable<ReturnType<typeof useSheetData>> }) {
  const ygT = useCopy(), { go } = useYg();
  return <>
    <h2>{sh.name}</h2>
    <div className="yg-rows">
      <div className="yg-row"><Icon name="clock" /><span>{sh.time}<small>{sh.when}</small></span></div>
      <div className="yg-row"><Icon name="map-pin" /><span>{sh.room}{sh.roomSub && <small>{sh.roomSub}</small>}</span></div>
      {sh.inside && <button className="yg-route in" onClick={() => go(sh.inside!, "push")}><Icon name="map-trifold" /><span>{ygT("Как пройти до кабинета")}</span><Icon name="arrow-right" /></button>}
      {sh.route && <a className="yg-route" href={routeUrl(sh.route)} target="_blank" rel="noopener noreferrer"><Icon name="map-pin" /><span>{ygT("Маршрут в 2ГИС ·")} {sh.route.label}</span><Icon name="arrow-right" /></a>}
      <div className="yg-row"><Icon name="chalkboard-teacher" /><span>{sh.teacher}<small>{sh.teacherSub}</small></span></div>
    </div>
    {sh.dls.length > 0 && <><h3>{ygT("Дедлайны по предмету")}</h3>{sh.dls.map((x) => <div className="yg-sdl" key={x.id}><span>{x.title}</span><span>{x.when}</span></div>)}</>}
  </>;
}

function ClassSheet({ at, onClose }: { at: [number, number]; onClose: () => void }) {
  const ygT = useCopy();
  const sh = useSheetData(at);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  if (!sh) return null;
  return <>
    <div className="yg-scrim" onClick={onClose} />
    <aside className="yg-sheet" role="dialog" aria-label={sh.name}>
      <div className="yg-sheet-top">
        <span className="yg-tag course" style={{ ["--c" as string]: sh.color, background: sh.tint }}>{sh.abbr}</span>
        <span className="yg-tag">{sh.kind}</span>
        <button className="yg-x" onClick={onClose} aria-label={ygT("Закрыть")}><Icon name="x" /></button>
      </div>
      <SheetBody sh={sh} />
    </aside>
  </>;
}

/* ================= Телефон ================= */

/**
 * Нижняя панель — пять мест вместе с ИИ, больше на телефоне тесно. «План» =
 * расписание + дедлайны, «Медиа» = музыка + лента (переключатели вверху),
 * игра открывается карточкой в «Курсах».
 */
const MNAV = [
  { href: "/schedule", label: "План", icon: "calendar-blank" },
  { href: "/music", label: "Медиа", icon: "music" },
  { href: "/courses", label: "Курсы", icon: "books" },
  { href: "/profile", label: "Профиль", icon: null },
];
const PROFILE_TAB = MNAV.length - 1;
/** Кнопка ИИ стоит в середине: перед вкладкой с этим номером. */
const AI_AT = 2;
function tabIndex(path: string) {
  const index = MNAV.findIndex(n => path === n.href || path.startsWith(n.href + "/"));
  return index < 0 ? PROFILE_TAB : index;
}
/** Разделы в порядке панели — для свайпа между ними. */
const SWIPE_TABS = ["/schedule", "/music", "/chat", "/courses", "/profile"];
const isChat = (path: string) => path === "/chat" || path.startsWith("/chat/");
/** -1 — открыт ИИ-чат: подсветка встаёт под кнопку ИИ в середине панели. */
const tabOf = (path: string) => (isChat(path) ? -1 : path === "/deadlines" || path.startsWith("/deadlines/") || path === "/map" ? 0 : path === "/feed" || path.startsWith("/feed/") ? 1 : path.startsWith("/settings") || path.startsWith("/account") || path === "/today" || path.startsWith("/today/") ? PROFILE_TAB : path === "/events" || path.startsWith("/events/") ? AI_AT : tabIndex(path));

function Mobile({ path, calm, pendingAnim, sheet, setSheet, ctxMenu, setCtxMenu, refresh, toast, children }: {
  path: string; calm: boolean; pendingAnim: React.MutableRefObject<Anim>;
  sheet: [number, number] | null; setSheet: (s: [number, number] | null) => void;
  ctxMenu: { key: string; y: number } | null; setCtxMenu: (c: { key: string; y: number } | null) => void;
  refresh: () => Promise<void>; toast: { t: string; n: number } | null; children: React.ReactNode;
}) {
  const ygT = useCopy();
  const yg = useYg();
  const { soon, urgent } = useSoon();
  const me = useProfile();
  const scRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const at = tabOf(path);
  // Подсветка отвечает на нажатие сразу, не дожидаясь, пока раздел загрузится (ИИ — это -1).
  const [want, setWant] = useState<{ tab: number; from: string } | null>(null);
  const tabI = want && want.from === path ? want.tab : at;
  useEffect(() => { if (!want) return; const t = setTimeout(() => setWant(null), 6000); return () => clearTimeout(t); }, [want]);
  useEffect(() => { setWant(null); }, [path]);
  const liquid = useRef<NavLiquidApi>(null);
  const mini = useMiniShown(), playing = usePlayer((p) => p.playing);
  const assistantHref = "/chat";
  const [wink, setWink] = useState(0);
  const winkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playWink = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (winkTimer.current) clearTimeout(winkTimer.current);
    setWink(Date.now());
    winkTimer.current = setTimeout(() => setWink(0), 1800);
  };

  // Анимация страницы: вкладка, вглубь (push) или назад (pop).
  const [pageCls, setPageCls] = useState("");
  const navN = useRef(0);
  const lastPath = useRef(path);
  useLayoutEffect(() => {
    if (lastPath.current === path) return;
    lastPath.current = path;
    navN.current++;
    setPageCls(pendingAnim.current + (navN.current % 2));
    pendingAnim.current = "tab";
    scRef.current?.scrollTo({ top: 0 });
  }, [path, pendingAnim]);

  const navGo = useRef<(() => void)[]>([]);
  navGo.current = MNAV.map((n, i) => () => {
    if (i === at) {
      setWant(null);
      // повторное нажатие: к началу раздела
      if (path !== n.href && !(i === PROFILE_TAB && path === "/profile")) { yg.go(n.href, "pop"); return; }
      scRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      window.dispatchEvent(new CustomEvent("yg-retap", { detail: n.href }));
      return;
    }
    vib(8);
    setWant({ tab: i, from: path });
    yg.go(n.href);
  });
  const tabRef = useRef(at);
  tabRef.current = at;
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;
  const setCtxRef = useRef(setCtxMenu);
  setCtxRef.current = setCtxMenu;
  const setSheetRef = useRef(setSheet);
  setSheetRef.current = setSheet;

  // Жесты работают прямо с DOM, чтобы во время свайпа ничего не перерисовывалось.
  useEffect(() => {
    const el = scRef.current, nav = navRef.current;
    if (!el || !nav) return;
    const page = () => el.querySelector<HTMLElement>(".ym-page");
    const bar = () => el.parentElement?.querySelector<HTMLElement>(".ym-ptr") ?? null;
    let suppress = 0, busy = false;
    let py0: number | null = null, px0 = 0, pd = 0, pv: boolean | null = null;
    type G = { id: number; x0: number; y0: number; dx: number; mode: null | "lp" | "none" | "back" | "row" | "zone" | "tab"; edge: boolean; row: HTMLElement | null; zone: HTMLElement | null; card: HTMLElement | null; lp?: number; el?: HTMLElement | null; arm?: boolean; rw?: number; outer?: Zone | null };
    let g: G | null = null;
    /** Соседний раздел по свайпу; null — край или страница внутри раздела (там свайп от края = «назад»). */
    const tabNeighbor = (step: 1 | -1) => {
      if (yg.back.current) return null;
      const t = tabRef.current, i = SWIPE_TABS.indexOf(t < 0 ? "/chat" : MNAV[t].href);
      return SWIPE_TABS[i + step] ?? null;
    };
    /** Не перехватывать свайп у полей ввода, горизонтальных лент и того, что просит не трогать. */
    const canTabSwipe = (t: HTMLElement) => {
      if (t.closest("input, textarea, select, [contenteditable], [data-noswipe], .ym-sheet, .ym-nav")) return false;
      for (let n: HTMLElement | null = t; n && n !== el; n = n.parentElement) {
        if (n.scrollWidth > n.clientWidth + 2) { const o = getComputedStyle(n).overflowX; if (o === "auto" || o === "scroll") return false; }
      }
      return true;
    };
    const applyPull = () => {
      const p = page(), b = bar();
      if (p) { p.style.transition = "none"; p.style.transform = pd ? `translateY(${pd}px)` : ""; }
      if (b) { b.style.transition = "none"; b.style.transform = `scaleX(${Math.min(1, pd / 70)})`; b.classList.toggle("full", pd >= 70); }
    };
    const pStart = (x: number, y: number) => { if (el.scrollTop <= 0 && !busy) { py0 = y; px0 = x; pd = 0; pv = null; } };
    const pMove = (x: number, y: number, e: Event | null) => {
      if (py0 === null) return;
      const dy = y - py0, dx = x - px0;
      if (pv === null) { if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return; pv = dy > 0 && Math.abs(dy) > Math.abs(dx); if (!pv) { py0 = null; return; } }
      if (el.scrollTop > 0) { py0 = null; return; }
      if (e?.cancelable) e.preventDefault();
      const was = pd >= 70;
      pd = Math.max(0, Math.min(140, dy * 0.5));
      if (!was && pd >= 70) vib(6);
      applyPull();
    };
    const pEnd = () => {
      if (py0 === null) return;
      py0 = null;
      const p = page(), b = bar(), goNow = pd >= 70;
      if (p) { p.style.transition = "transform .45s cubic-bezier(.2,.8,.2,1)"; p.style.transform = ""; }
      if (b) { b.style.transition = "transform .35s, opacity .35s"; b.style.transform = goNow ? "scaleX(1)" : "scaleX(0)"; b.classList.remove("full"); }
      if (pd > 4) suppress = performance.now();
      pd = 0;
      if (goNow) { busy = true; void refreshRef.current().finally(() => { busy = false; const bb = bar(); if (bb) bb.style.transform = "scaleX(0)"; }); }
    };
    // Блокирующий touchmove вешаем только когда страница у самого верха (нужен для «потяни, чтобы обновить»):
    // постоянный non-passive обработчик заставлял браузер ждать JS на каждом кадре прокрутки.
    let tmOn = false;
    const tmOff = () => { if (tmOn) { el.removeEventListener("touchmove", tm); tmOn = false; } };
    const ts = (e: TouchEvent) => {
      if (e.touches.length === 1 && !(e.target as HTMLElement).closest("[data-noptr]")) pStart(e.touches[0].clientX, e.touches[0].clientY);
      if (py0 !== null && !tmOn) { el.addEventListener("touchmove", tm, { passive: false }); tmOn = true; }
    };
    const tm = (e: TouchEvent) => { pMove(e.touches[0].clientX, e.touches[0].clientY, e); if (py0 === null) tmOff(); };
    const md = (e: MouseEvent) => { if (e.button === 0 && !(e.target as HTMLElement).closest("[data-noptr]")) pStart(e.clientX, e.clientY); };
    const mm = (e: MouseEvent) => { if (py0 !== null && e.buttons) pMove(e.clientX, e.clientY, null); };
    const longPress = (card: HTMLElement) => {
      const r = card.getBoundingClientRect(), root = card.closest(".ym");
      vib(12);
      setCtxRef.current({ key: card.getAttribute("data-lp") || "", y: r.top - (root ? root.getBoundingClientRect().top : 0) });
    };
    const endSwipe = (e?: PointerEvent) => {
      if (!g || (e && e.pointerId !== g.id)) return;
      clearTimeout(g.lp);
      const G0 = g; g = null;
      G0.card?.classList.remove("lp");
      if (G0.mode === "lp") { suppress = performance.now(); return; }
      if (!G0.el || !G0.mode || G0.mode === "none") return;
      suppress = performance.now();
      const T = G0.el;
      const ease = "transform .4s cubic-bezier(.2,.8,.2,1), opacity .3s";
      const reset = (x: HTMLElement) => requestAnimationFrame(() => { x.style.transition = "none"; x.style.transform = ""; x.style.opacity = ""; });
      const w = el.offsetWidth;
      if (G0.mode === "back") {
        if (G0.dx > w * 0.3 && yg.back.current) { T.style.transition = "transform .22s ease-out, opacity .22s"; T.style.transform = `translateX(${w}px)`; T.style.opacity = "0"; vib(8); setTimeout(() => { pendingAnim.current = "pop"; yg.back.current?.(); reset(T); }, 200); }
        else { T.style.transition = ease; T.style.transform = ""; T.style.opacity = ""; }
      } else if (G0.mode === "row" && G0.row) {
        const row = G0.row, rw = row.offsetWidth;
        if (G0.dx > rw * 0.35) {
          T.style.transition = "transform .26s cubic-bezier(.4,0,.2,1)"; T.style.transform = `translateX(${rw}px)`;
          const act = yg.dlAct.current[row.getAttribute("data-id") || ""];
          setTimeout(() => { act?.(); requestAnimationFrame(() => { T.style.transition = "none"; T.style.transform = ""; row.style.removeProperty("--p"); row.classList.remove("arm"); }); }, 260);
        } else { T.style.transition = ease; T.style.transform = ""; row.style.setProperty("--p", "0"); row.classList.remove("arm"); }
      } else if (G0.mode === "tab") {
        const to = tabNeighbor(G0.dx < 0 ? 1 : -1);
        if (to && Math.abs(G0.dx) > 70) { T.style.transition = "transform .16s ease-in, opacity .16s"; T.style.transform = `translateX(${G0.dx < 0 ? -18 : 18}%)`; T.style.opacity = "0"; vib(8); setTimeout(() => { yg.go(to); reset(T); }, 140); }
        else { T.style.transition = ease; T.style.transform = ""; T.style.opacity = ""; }
      } else if (G0.mode === "zone" && G0.zone) {
        const z = yg.zones.current[G0.zone.getAttribute("data-swipe") || ""];
        const fn = z && (G0.dx < 0 ? z.next : z.prev);
        if (!fn && z?.pager) { z.pager.end(G0.dx); T.style.transition = ease; T.style.transform = ""; T.style.opacity = ""; return; }
        if (!fn && G0.outer?.pager) { G0.outer.pager.end(G0.dx); T.style.transition = ease; T.style.transform = ""; T.style.opacity = ""; return; }
        if (fn && Math.abs(G0.dx) > 60) { T.style.transition = "transform .16s ease-in, opacity .16s"; T.style.transform = `translateX(${G0.dx < 0 ? -30 : 30}%)`; T.style.opacity = "0"; vib(6); setTimeout(() => { fn(); reset(T); }, 150); }
        else { T.style.transition = ease; T.style.transform = ""; T.style.opacity = ""; }
      }
    };
    const pd0 = (e: PointerEvent) => {
      if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
      suppress = 0;
      clearTimeout(g?.lp);
      g?.card?.classList.remove("lp");
      const r = el.getBoundingClientRect();
      const t = e.target as HTMLElement;
      const card = t.closest<HTMLElement>("[data-lp]");
      g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, mode: null, edge: e.clientX - r.left < 24 && !!yg.back.current,
        row: t.closest<HTMLElement>(".ym-dl-row"), zone: t.closest<HTMLElement>("[data-swipe]"), card };
      if (card) { card.classList.add("lp"); g.lp = window.setTimeout(() => { if (g && !g.mode) { g.mode = "lp"; card.classList.remove("lp"); longPress(card); } }, 460); }
    };
    const pm = (e: PointerEvent) => {
      if (!g || e.pointerId !== g.id || g.mode === "lp" || g.mode === "none") return;
      const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
      if (!g.mode) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        clearTimeout(g.lp); g.card?.classList.remove("lp");
        if (Math.abs(dy) > Math.abs(dx) * 0.9) { g.mode = "none"; return; }
        g.mode = g.edge && dx > 0 ? "back" : g.row && dx > 0 ? "row" : g.zone && !(e.target as HTMLElement).closest("input, textarea, select, [contenteditable]") ? "zone" : canTabSwipe(e.target as HTMLElement) ? "tab" : "none";
        if (g.mode === "none") return;
        g.el = g.mode === "back" || g.mode === "tab" ? page() : g.mode === "row" ? g.row!.querySelector<HTMLElement>(".ym-dl-fg") : g.zone;
        if (!g.el) { g.mode = "none"; return; }
        g.el.style.transition = "none";
        try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      const T = g.el!;
      if (g.mode === "back") { g.dx = Math.max(0, dx); T.style.transform = `translateX(${g.dx}px)`; T.style.opacity = String(1 - Math.min(0.5, g.dx / 700)); }
      else if (g.mode === "row" && g.row) {
        g.dx = Math.max(0, dx);
        const rw = g.rw ?? (g.rw = g.row.offsetWidth), armed = g.dx > rw * 0.35;
        T.style.transform = `translateX(${g.dx}px)`;
        g.row.style.setProperty("--p", Math.min(1, g.dx / (rw * 0.35)).toFixed(3));
        if (armed !== !!g.arm) { g.arm = armed; g.row.classList.toggle("arm", armed); if (armed) vib(8); }
      } else if (g.mode === "tab") {
        g.dx = dx;
        const can = !!tabNeighbor(dx < 0 ? 1 : -1);
        T.style.transform = `translateX(${dx * (can ? 0.4 : 0.12)}px)`;
        T.style.opacity = String(1 - Math.min(0.3, Math.abs(dx) / 800));
      } else if (g.mode === "zone" && g.zone) {
        const z = yg.zones.current[g.zone.getAttribute("data-swipe") || ""];
        const can = z && (dx < 0 ? z.next : z.prev);
        g.dx = dx;
        // Зона на краю, а снаружи лента экранов — тянем ленту за пальцем, саму зону не двигаем.
        if (!can && z?.pager) { T.style.transform = ""; T.style.opacity = ""; z.pager.move(dx); return; }
        // Внутренней зоне листать некуда (например, суббота) — отдаём жест внешней ленте экранов.
        if (!can) {
          if (g.outer === undefined) { const o = g.zone.parentElement?.closest<HTMLElement>("[data-swipe]"); const oz = o ? yg.zones.current[o.getAttribute("data-swipe") || ""] : null; g.outer = oz?.pager ? oz : null; }
          if (g.outer?.pager) { T.style.transform = ""; T.style.opacity = ""; g.outer.pager.move(dx); return; }
        }
        T.style.transform = `translateX(${dx * (can ? 0.55 : 0.18)}px)`;
        T.style.opacity = String(1 - Math.min(0.35, Math.abs(dx) / 700));
      }
    };
    const cm = (e: Event) => { if ((e.target as HTMLElement).closest("[data-lp]")) e.preventDefault(); };
    const clickGuard = (e: Event) => { if (suppress && performance.now() - suppress < 350) { e.stopPropagation(); e.preventDefault(); } };
    el.addEventListener("touchstart", ts, { passive: true });
    const te = () => { pEnd(); tmOff(); };
    el.addEventListener("touchend", te, { passive: true });
    el.addEventListener("touchcancel", te, { passive: true });
    el.addEventListener("mousedown", md);
    window.addEventListener("mousemove", mm, { passive: true });
    window.addEventListener("mouseup", pEnd);
    el.addEventListener("pointerdown", pd0);
    el.addEventListener("pointermove", pm);
    el.addEventListener("pointerup", endSwipe);
    el.addEventListener("pointercancel", endSwipe);
    el.addEventListener("contextmenu", cm);
    el.addEventListener("click", clickGuard, true);

    // Навбар: зажми вкладку (или сразу веди пальцем вбок), тащи к другой и отпусти.
    let s: { id: number; x0: number; y0: number; x: number; i: number; first: number; on: boolean; out: boolean; t?: number } | null = null;
    let navSuppress = 0;
    const cell = () => { const r = nav.getBoundingClientRect(); return { r, w: (r.width - 12) / (MNAV.length + 1) }; };
    const hover = (i: number) => { if (!s || s.i === i) return; s.i = i; nav.querySelectorAll(".ym-ni").forEach((b, j) => b.classList.toggle("hov", j === i)); vib(6); };
    const move = (x: number) => {
      const { r, w } = cell();
      const offset = x - r.left - 6;
      liquid.current?.drag(x - r.left);
      const column = Math.max(0, Math.min(MNAV.length, Math.floor(offset / w)));
      const index = column === AI_AT ? (offset < w * (AI_AT + 0.5) ? AI_AT - 1 : AI_AT) : column > AI_AT ? column - 1 : column;
      hover(index);
      if (s && s.first < 0) s.first = index; else if (s && s.first !== index) s.first = 99;
    };
    const start = () => { if (!s) return; s.on = true; nav.classList.add("scrub"); try { nav.setPointerCapture(s.id); } catch { /* ignore */ } vib(12); move(s.x); };
    const end = (cancel: boolean) => {
      if (!s) return; clearTimeout(s.t);
      const was = s.on, i = s.i, out = s.out, held = s.first === s.i; s = null;
      if (!was) return;
      navSuppress = performance.now();
      liquid.current?.drag(null);
      nav.classList.remove("scrub", "out"); nav.querySelectorAll(".ym-ni.hov").forEach((b) => b.classList.remove("hov"));
      // held — палец просто задержали на вкладке: это обычное нажатие, в том числе на текущей
      if (!cancel && !out && (held || i !== tabRef.current)) navGo.current[i]?.();
    };
    const nd = (e: PointerEvent) => {
      if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
      end(true);
      navSuppress = 0;
      if ((e.target as Element).closest(".ym-ai-launch")) return;
      s = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, i: -1, first: -1, on: false, out: false };
      s.t = window.setTimeout(() => { if (s && !s.on) start(); }, 260);
    };
    const nm = (e: PointerEvent) => {
      if (!s || e.pointerId !== s.id) return;
      s.x = e.clientX;
      const dx = e.clientX - s.x0, dy = e.clientY - s.y0;
      if (!s.on) { if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) { clearTimeout(s.t); start(); } else if (Math.abs(dy) > 14) { clearTimeout(s.t); s = null; } return; }
      const out = dy < -70; if (out !== s.out) { s.out = out; nav.classList.toggle("out", out); if (!out) vib(6); }
      move(e.clientX);
    };
    const nu = () => end(false), nc = () => end(true);
    const ncm = (e: Event) => e.preventDefault();
    const nclick = (e: Event) => { if (navSuppress && performance.now() - navSuppress < 350) { e.stopPropagation(); e.preventDefault(); } };
    nav.addEventListener("pointerdown", nd);
    nav.addEventListener("pointermove", nm);
    nav.addEventListener("pointerup", nu);
    nav.addEventListener("pointercancel", nc);
    nav.addEventListener("contextmenu", ncm);
    nav.addEventListener("click", nclick, true);
    return () => {
      el.removeEventListener("touchstart", ts); el.removeEventListener("touchmove", tm);
      el.removeEventListener("touchend", te); el.removeEventListener("touchcancel", te);
      el.removeEventListener("mousedown", md);
      window.removeEventListener("mousemove", mm); window.removeEventListener("mouseup", pEnd);
      el.removeEventListener("pointerdown", pd0); el.removeEventListener("pointermove", pm);
      el.removeEventListener("pointerup", endSwipe); el.removeEventListener("pointercancel", endSwipe);
      el.removeEventListener("contextmenu", cm); el.removeEventListener("click", clickGuard, true);
      nav.removeEventListener("pointerdown", nd); nav.removeEventListener("pointermove", nm);
      nav.removeEventListener("pointerup", nu); nav.removeEventListener("pointercancel", nc);
      nav.removeEventListener("contextmenu", ncm); nav.removeEventListener("click", nclick, true);
    };
  }, [yg.back, yg.dlAct, yg.zones, pendingAnim]);

  // Нижняя карточка: тянется вниз, чтобы закрыть.
  useEffect(() => {
    const el = sheetRef.current;
    if (!el || !sheet) return;
    let s: { y0: number; id: number; dy: number; t: number } | null = null;
    const down = (e: PointerEvent) => { s = { y0: e.clientY, id: e.pointerId, dy: 0, t: performance.now() }; el.style.transition = "none"; };
    const mv = (e: PointerEvent) => {
      if (!s || e.pointerId !== s.id) return;
      s.dy = Math.max(0, e.clientY - s.y0);
      if (s.dy > 4) { try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ } }
      el.style.transform = `translateY(${s.dy}px)`;
      const scr = el.previousElementSibling as HTMLElement | null; if (scr) scr.style.opacity = String(1 - Math.min(1, s.dy / 420));
    };
    const up = () => {
      if (!s) return;
      const v = s.dy / Math.max(1, performance.now() - s.t), close = s.dy > 110 || (s.dy > 30 && v > 0.6);
      el.style.transition = "transform .32s cubic-bezier(.2,.8,.2,1)";
      if (close) { el.style.transform = "translateY(110%)"; setTimeout(() => setSheetRef.current(null), 230); }
      else { el.style.transform = ""; const scr = el.previousElementSibling as HTMLElement | null; if (scr) scr.style.opacity = ""; }
      s = null;
    };
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", mv);
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return () => { el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", mv); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); };
  }, [sheet]);

  return (
    <div className={"ym" + (calm ? " calm" : "")} data-mini={mini || undefined}>
      <div className="ym-ptr" aria-hidden="true" />
      <div className="ym-sc" ref={scRef}>
        <div className={"ym-page " + pageCls}>{children}</div>
      </div>
      <nav data-no-i18n className={"ym-nav" + (tabI < 0 ? " chat" : "") + (path.startsWith("/feed") ? " dark" : "")} ref={navRef} aria-label={ygT("Разделы")}>
        <NavLiquid index={tabI < 0 ? AI_AT : tabI < AI_AT ? tabI : tabI + 1} count={MNAV.length + 1} calm={calm} api={liquid} />
        {MNAV.map((n, i) => {
          const on = i === tabI;
          return (
            <Fragment key={n.href}>
              {i === AI_AT && <Link className={"ym-ai-launch" + (tabI < 0 ? " on" : "")} href={assistantHref} aria-label={ygT("ИИ-помощник")} aria-current={tabI < 0 ? "page" : undefined}
                onClick={(e) => { e.preventDefault(); if (at < 0) { scRef.current?.scrollTo({ top: 0, behavior: "smooth" }); return; } vib(8); playWink(); setWant({ tab: -1, from: path }); yg.go(assistantHref); }}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") playWink(); }}>
                <AiLogo wink={wink} />
              </Link>}
            <button className={"ym-ni" + (on ? " on" : "")} onClick={() => navGo.current[i]()} aria-current={on ? "page" : undefined} aria-label={ygT(n.label)}>
              <span className="ym-ni-ic">
                {n.href === "/schedule" ? <SoftIcon name="plan" /> : n.href === "/courses" ? <SoftIcon name="courses" /> : n.icon === "music" ? (playing ? <Eq on /> : <SoftIcon name="music" />) : n.icon ? <Icon name={n.icon} fill={on} /> : <span className="ym-av">{me.letter}</span>}
                {n.href === "/schedule" && soon > 0 && (
                  <b className={"ym-badge" + (urgent > 0 ? " urg" : "")}><span className="ym-tick" style={{ ["--n" as string]: Math.min(9, soon) }}>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <i key={d}>{d}</i>)}</span></b>
                )}
              </span>
              <span className="ym-ni-l">{ygT(n.label)}</span>
            </button>
            </Fragment>
          );
        })}
      </nav>
      <MusicMini />
      {sheet && <MobileSheet at={sheet} sheetRef={sheetRef} onClose={() => setSheet(null)} />}
      {ctxMenu && <CtxMenu c={ctxMenu} onClose={() => setCtxMenu(null)} onMore={(at) => { setCtxMenu(null); setSheet(at); }} />}
      {toast && <div className={"ym-toast t" + (toast.n % 2)} role="status"><Icon name="check-circle" fill />{toast.t}</div>}
    </div>
  );
}

function MobileSheet({ at, sheetRef, onClose }: { at: [number, number]; sheetRef: React.RefObject<HTMLElement | null>; onClose: () => void }) {
  const sh = useSheetData(at);
  if (!sh) return null;
  return <>
    <div className="ym-scrim" onClick={onClose} />
    <aside className="ym-sheet" ref={sheetRef} role="dialog" aria-label={sh.name}>
      <div className="ym-grab" aria-hidden="true"><i /></div>
      <div className="yg-sheet-top">
        <span className="yg-tag course" style={{ ["--c" as string]: sh.color, background: sh.tint }}>{sh.abbr}</span>
        <span className="yg-tag">{sh.kind}</span>
      </div>
      <SheetBody sh={sh} />
    </aside>
  </>;
}

function CtxMenu({ c, onClose, onMore }: { c: { key: string; y: number }; onClose: () => void; onMore: (at: [number, number]) => void }) {
  const ygT = useCopy();
  const w = useWeek();
  const { toast } = useYg();
  const [d, s] = c.key.split(":").map(Number);
  const b = w.blocks(d, true).find((x) => x.s === s);
  if (!b) return null;
  const C = COURSES[b.c];
  const room = roomText(b.room);
  const first: [string, string, () => void] = isTeams(b.room)
    ? [ygT("Открыть в Teams"), "video-camera", () => { window.open("https://teams.microsoft.com/", "_blank", "noopener"); toast(ygT("Открываю Teams…")); }]
    : isLms(b.room)
      ? [ygT("Открыть learn.astanait.edu.kz/"), "laptop", () => { window.open("https://learn.astanait.edu.kz/", "_blank", "noopener"); toast(ygT("Открываю LMS…")); }]
      : [ygT("Скопировать кабинет"), "copy", () => { void navigator.clipboard?.writeText(room).catch(() => {}); toast(`Кабинет ${room} скопирован`); }];
  const acts: [string, string, () => void][] = [first, [ygT("Подробнее"), "info", () => onMore([d, s])]];
  const top = Math.round(Math.max(56, Math.min(c.y, (window.innerHeight || 800) - 320)));
  return <>
    <div className="ym-ctx-scrim" onClick={onClose} />
    <div className="ym-ctx" style={{ top, ["--c" as string]: C.color }}>
      <div className="ym-ctx-card"><b>{C.name}</b><span>{clock(b.s)}–{clock(b.e)} · {room}</span><small>{kindEn(b.kind)}</small></div>
      <div className="ym-ctx-menu">{acts.map(([l, ic, act]) => <button key={l} onClick={() => { act(); if (l !== ygT("Подробнее")) onClose(); }}><span>{l}</span><Icon name={ic} /></button>)}</div>
    </div>
  </>;
}
