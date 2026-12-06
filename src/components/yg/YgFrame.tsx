"use client";

import "./yg.css";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "@/lib/signOut";
import { useSession } from "next-auth/react";
import { useHydrated } from "@/store/useUserStore";
import { useSyncStatus } from "@/store/useSyncStatus";
import { useYgHydrated, useYgStore } from "@/store/useYgStore";
import { COURSES, PRACTICE } from "@/lib/yg/data";
import { isLms, isTeams, kindEn, roomText } from "@/lib/yg/schedule";
import { DAYS_FULL, MON, W7, clock, pairs } from "@/lib/yg/time";
import { Icon, YgMark } from "./Icon";
import { YgContext, useDeadlines, useWeek, useYg, type Anim, type YgCtx, type Zone } from "./state";

const MQ = "(max-width: 760px)";
const subscribeMq = (cb: () => void) => { const m = window.matchMedia(MQ); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
const vib = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* not supported */ } };

/** Имя и первая буква для профиля. */
export function useProfile() {
  const { data } = useSession();
  const name = data?.user?.name?.trim() || data?.user?.email?.split("@")[0] || "Студент";
  const first = name.split(/\s+/)[0];
  return { name: first, letter: first.slice(0, 1).toUpperCase() };
}

export default function YgFrame({ children, requireElective = true }: { children: React.ReactNode; requireElective?: boolean }) {
  const router = useRouter();
  const path = usePathname();
  const ygReady = useYgHydrated();
  const userReady = useHydrated();
  const accent = useYgStore((s) => s.accent);
  const elective = useYgStore((s) => s.elective);
  const motion = useYgStore((s) => s.prefs.motion);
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
  useEffect(() => { if (requireElective && ygReady && !elective) router.replace("/onboarding?callbackUrl=" + encodeURIComponent(path + window.location.search)); }, [requireElective, ygReady, elective, router, path]);

  const [toastS, setToastS] = useState<{ t: string; n: number } | null>(null);
  const toastN = useRef(0);
  const toast = useCallback((t: string) => {
    const n = ++toastN.current;
    setToastS({ t, n });
    setTimeout(() => setToastS((s) => (s && s.n === n ? null : s)), 2100);
  }, []);

  const pendingAnim = useRef<Anim>("tab");
  // Куда уже нажали, пока страница ещё не пришла: подсветка вкладки
  // переезжает сразу, а не после ответа сервера.
  const [navTo, setNavTo] = useState<string | null>(null);
  const go = useCallback((href: string, anim: Anim = "tab") => { pendingAnim.current = anim; setNavTo(href.split("?")[0]); router.push(href); }, [router]);
  useEffect(() => { setNavTo(null); }, [path]);
  const navPath = navTo ?? path;

  // Все вкладки подгружаются заранее, когда телефон свободен: переход между
  // ними не ждёт сервер (на мобильной сети это 0,5–1 с на каждое нажатие).
  useEffect(() => {
    const warm = () => { for (const href of PREFETCH) router.prefetch(href); };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) { const id = w.requestIdleCallback(warm, { timeout: 2000 }); return () => w.cancelIdleCallback?.(id); }
    const t = setTimeout(warm, 600);
    return () => clearTimeout(t);
  }, [router]);

  const [sheet, setSheet] = useState<[number, number] | null>(null);
  const [ctxMenu, setCtxMenu] = useState<{ key: string; y: number } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const openClass = useCallback((d: number, s: number) => { setSheet([d, s]); setMenuOpen(false); }, []);
  useEffect(() => { setSheet(null); setCtxMenu(null); setMenuOpen(false); }, [path]);

  const zones = useRef<Record<string, Zone>>({});
  const dlAct = useRef<Record<string, () => void>>({});
  const back = useRef<(() => void) | null>(null);

  const ctx = useMemo<YgCtx>(() => ({
    isMob: !!isMob, now, loading: !userReady || refreshing, toast, go, openClass, zones, dlAct, back,
  }), [isMob, now, userReady, refreshing, toast, go, openClass]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    const t0 = Date.now();
    try { await fetch("/api/account/lms", { method: "POST" }); } catch { /* календарь не подключён или нет сети */ }
    try { await useSyncStatus.getState().syncNow?.(); } catch { /* повторит сам */ }
    setTimeout(() => setRefreshing(false), Math.max(0, 900 - (Date.now() - t0)));
  }, []);

  if (!ygReady || isMob === null || (requireElective && !elective)) return <div className="yg" style={{ minHeight: "100vh", background: "var(--yg-app-bg, #0B0B0D)" }} />;

  return (
    <YgContext.Provider value={ctx}>
      <div className="yg" data-no-i18n={requireElective ? true : undefined} style={{ position: "relative", minHeight: "100vh", background: "var(--yg-app-bg, #0B0B0D)", color: "var(--yg-app-ink, #EDEDEF)", WebkitFontSmoothing: "antialiased", ["--acc" as string]: accent }}>
        {isMob
          ? <Mobile path={path} navPath={navPath} calm={motion === "less"} pendingAnim={pendingAnim} sheet={sheet} setSheet={setSheet} ctxMenu={ctxMenu} setCtxMenu={setCtxMenu} refresh={refresh} toast={toastS}>{children}</Mobile>
          : <Desktop path={path} navPath={navPath} calm={motion === "less"} sheet={sheet} setSheet={setSheet} menuOpen={menuOpen} setMenuOpen={setMenuOpen} toast={toastS}>{children}</Desktop>}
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
];

function useSoon() {
  const { list } = useDeadlines();
  const active = list.filter((x) => !x.done);
  return { soon: active.filter((x) => x.rel < 2 * 1440).length, urgent: active.filter((x) => x.rel >= 0 && x.rel < 1440).length };
}

function Desktop({ path, navPath, calm, sheet, setSheet, menuOpen, setMenuOpen, toast, children }: {
  path: string; navPath: string; calm: boolean; sheet: [number, number] | null; setSheet: (s: null) => void;
  menuOpen: boolean; setMenuOpen: (v: boolean) => void; toast: { t: string; n: number } | null; children: React.ReactNode;
}) {
  const collapsed = useYgStore((s) => s.collapsed);
  const setCollapsed = useYgStore((s) => s.setCollapsed);
  const { go } = useYg();
  const { soon } = useSoon();
  const me = useProfile();
  const open = !collapsed;
  return (
    <div className={"yg-frame" + (calm ? " calm" : "")}>
      <aside data-no-i18n className={"yg-rail" + (open ? " open" : "")} aria-label="Навигация">
        <button className="yg-ri yg-tog" onClick={() => { setCollapsed(!collapsed); setMenuOpen(false); }} aria-label={collapsed ? "Развернуть панель" : "Свернуть панель"} aria-expanded={open}>
          <span className="yg-tile"><YgMark size={30} /></span>
          {open && <span className="yg-wm">YEAHGRIND</span>}
        </button>
        <div className="yg-sep" />
        <nav aria-label="Разделы" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {NAV.map((n, i) => {
            const on = navPath === n.href || navPath.startsWith(n.href + "/") || (n.href === "/courses" && (navPath === "/events" || navPath.startsWith("/events/")));
            return (
              <button key={n.href} className="yg-ri" onClick={() => go(n.href)} aria-current={on ? "page" : undefined} aria-label={n.label} data-tip={n.label}>
                <span className="yg-tile"><Icon name={n.icon} fill={on} />{n.href === "/deadlines" && soon > 0 && <span className="yg-badge">{soon}</span>}</span>
                {open && <span className="yg-ri-l" style={{ ["--d" as string]: 0.08 + i * 0.05 + "s" }}>{n.label}</span>}
              </button>
            );
          })}
        </nav>
        <div style={{ flex: 1 }} />
        <div style={{ position: "relative" }}>
          <button className="yg-ri" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-current={path === "/today" || path.startsWith("/today/") ? "page" : undefined} aria-label="Меню профиля" data-tip={me.name}>
            <span className="yg-tile yg-av">{me.letter}</span>
            {open && <span className="yg-ri-sub"><span style={{ color: "#EDEDEF" }}>{me.name}</span><small>Студент · AITU</small></span>}
          </button>
          {menuOpen && (
            <div className="yg-menu" role="menu">
              <button className="yg-mi" role="menuitem" onClick={() => go("/settings")}><Icon name="gear-six" />Настройки</button>
              <button className="yg-mi" role="menuitem" onClick={() => go("/onboarding?step=1")}><Icon name="squares-four" />Элективы</button>
              <div style={{ height: 1, background: "rgba(255,255,255,.07)", margin: "4px 0" }} />
              <button className="yg-mi" role="menuitem" onClick={() => void signOut({ callbackUrl: "/login" })}><Icon name="sign-out" />Выйти</button>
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
  return {
    name: C.name, abbr: C.code, color: C.color, tint: `color-mix(in srgb, ${C.color} 14%, transparent)`, kind: kindEn(b.kind),
    time: clock(b.s) + "–" + clock(b.e), when: `${DAYS_FULL[d]}, ${date.getDate()} ${MON[date.getMonth()]} · ${pairs(b.n)}`,
    room: isTeams(b.room) ? "Microsoft Teams" : isLms(b.room) ? "learn.astanait.edu.kz/" : room,
    roomSub: isTeams(b.room) ? "Онлайн, вживую: пропускать нельзя" : isLms(b.room) ? "Онлайн-курс, в своём темпе" : building ? "Корпус " + building : "",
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
  return <>
    <h2>{sh.name}</h2>
    <div className="yg-rows">
      <div className="yg-row"><Icon name="clock" /><span>{sh.time}<small>{sh.when}</small></span></div>
      <div className="yg-row"><Icon name="map-pin" /><span>{sh.room}{sh.roomSub && <small>{sh.roomSub}</small>}</span></div>
      <div className="yg-row"><Icon name="chalkboard-teacher" /><span>{sh.teacher}<small>{sh.teacherSub}</small></span></div>
    </div>
    {sh.dls.length > 0 && <><h3>Дедлайны по предмету</h3>{sh.dls.map((x) => <div className="yg-sdl" key={x.id}><span>{x.title}</span><span>{x.when}</span></div>)}</>}
  </>;
}

function ClassSheet({ at, onClose }: { at: [number, number]; onClose: () => void }) {
  const sh = useSheetData(at);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  if (!sh) return null;
  return <>
    <div className="yg-scrim" onClick={onClose} />
    <aside className="yg-sheet" role="dialog" aria-label={sh.name}>
      <div className="yg-sheet-top">
        <span className="yg-tag" style={{ color: sh.color, background: sh.tint }}>{sh.abbr}</span>
        <span className="yg-tag" style={{ color: "#C9CBD1", background: "rgba(255,255,255,.06)" }}>{sh.kind}</span>
        <button className="yg-x" onClick={onClose} aria-label="Закрыть"><Icon name="x" /></button>
      </div>
      <SheetBody sh={sh} />
    </aside>
  </>;
}

/* ================= Телефон ================= */

/** Что подгружать заранее: вкладки обеих навигаций и настройки. */
const PREFETCH = ["/schedule", "/deadlines", "/courses", "/profile", "/workspace", "/settings"];

const MNAV = [
  { href: "/schedule", label: "Календарь", icon: "calendar-dots" },
  { href: "/deadlines", label: "Дедлайны", icon: "hourglass-medium" },
  { href: "/courses", label: "Курсы", icon: "books" },
  { href: "/profile", label: "Профиль", icon: null },
];
function tabIndex(path: string) {
  const index = MNAV.findIndex(n => path === n.href || path.startsWith(n.href + "/"));
  return index < 0 ? 3 : index;
}
const tabOf = (path: string) => (path.startsWith("/settings") || path.startsWith("/account") || path === "/today" || path.startsWith("/today/") ? 3 : path === "/events" || path.startsWith("/events/") ? 2 : tabIndex(path));

function Mobile({ path, navPath, calm, pendingAnim, sheet, setSheet, ctxMenu, setCtxMenu, refresh, toast, children }: {
  path: string; navPath: string; calm: boolean; pendingAnim: React.MutableRefObject<Anim>;
  sheet: [number, number] | null; setSheet: (s: [number, number] | null) => void;
  ctxMenu: { key: string; y: number } | null; setCtxMenu: (c: { key: string; y: number } | null) => void;
  refresh: () => Promise<void>; toast: { t: string; n: number } | null; children: React.ReactNode;
}) {
  const yg = useYg();
  const { soon, urgent } = useSoon();
  const me = useProfile();
  const scRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const tabI = tabOf(path);
  // подсветка — по нажатой вкладке, не дожидаясь, пока придёт страница
  const navI = tabOf(navPath);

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
    if (i === tabI) {
      // повторное нажатие: к началу раздела
      if (path !== n.href && !(i === 3 && path === "/profile")) { yg.go(n.href, "pop"); return; }
      scRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      window.dispatchEvent(new CustomEvent("yg-retap", { detail: n.href }));
      return;
    }
    vib(8);
    yg.go(n.href);
  });
  const tabRef = useRef(tabI);
  tabRef.current = tabI;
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
    type G = { id: number; x0: number; y0: number; dx: number; mode: null | "lp" | "none" | "back" | "row" | "zone"; edge: boolean; row: HTMLElement | null; zone: HTMLElement | null; card: HTMLElement | null; lp?: number; el?: HTMLElement | null; arm?: boolean };
    let g: G | null = null;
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
    const ts = (e: TouchEvent) => { if (e.touches.length === 1) pStart(e.touches[0].clientX, e.touches[0].clientY); };
    const tm = (e: TouchEvent) => pMove(e.touches[0].clientX, e.touches[0].clientY, e);
    const md = (e: MouseEvent) => { if (e.button === 0) pStart(e.clientX, e.clientY); };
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
      } else if (G0.mode === "zone" && G0.zone) {
        const z = yg.zones.current[G0.zone.getAttribute("data-swipe") || ""];
        const fn = z && (G0.dx < 0 ? z.next : z.prev);
        if (fn && Math.abs(G0.dx) > 60) { T.style.transition = "transform .16s ease-in, opacity .16s"; T.style.transform = `translateX(${G0.dx < 0 ? -30 : 30}%)`; T.style.opacity = "0"; vib(6); setTimeout(() => { fn(); reset(T); }, 150); }
        else { T.style.transition = ease; T.style.transform = ""; T.style.opacity = ""; }
      }
    };
    const pd0 = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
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
        g.mode = g.edge && dx > 0 ? "back" : g.row && dx > 0 ? "row" : g.zone ? "zone" : "none";
        if (g.mode === "none") return;
        g.el = g.mode === "back" ? page() : g.mode === "row" ? g.row!.querySelector<HTMLElement>(".ym-dl-fg") : g.zone;
        if (!g.el) { g.mode = "none"; return; }
        g.el.style.transition = "none";
        try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      const T = g.el!;
      if (g.mode === "back") { g.dx = Math.max(0, dx); T.style.transform = `translateX(${g.dx}px)`; T.style.opacity = String(1 - Math.min(0.5, g.dx / 700)); }
      else if (g.mode === "row" && g.row) {
        g.dx = Math.max(0, dx);
        const rw = g.row.offsetWidth, armed = g.dx > rw * 0.35;
        T.style.transform = `translateX(${g.dx}px)`;
        g.row.style.setProperty("--p", Math.min(1, g.dx / (rw * 0.35)).toFixed(3));
        if (armed !== !!g.arm) { g.arm = armed; g.row.classList.toggle("arm", armed); if (armed) vib(8); }
      } else if (g.mode === "zone" && g.zone) {
        const z = yg.zones.current[g.zone.getAttribute("data-swipe") || ""];
        const can = z && (dx < 0 ? z.next : z.prev);
        g.dx = dx;
        T.style.transform = `translateX(${dx * (can ? 0.55 : 0.18)}px)`;
        T.style.opacity = String(1 - Math.min(0.35, Math.abs(dx) / 700));
      }
    };
    const cm = (e: Event) => { if ((e.target as HTMLElement).closest("[data-lp]")) e.preventDefault(); };
    const clickGuard = (e: Event) => { if (suppress && performance.now() - suppress < 350) { e.stopPropagation(); e.preventDefault(); } };
    el.addEventListener("touchstart", ts, { passive: true });
    el.addEventListener("touchmove", tm, { passive: false });
    el.addEventListener("touchend", pEnd, { passive: true });
    el.addEventListener("touchcancel", pEnd, { passive: true });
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
    let s: { id: number; x0: number; y0: number; x: number; i: number; on: boolean; out: boolean; t?: number } | null = null;
    let navSuppress = 0;
    const pill = () => nav.querySelector<HTMLElement>(".ym-nav-pill")!;
    const cell = () => { const r = nav.getBoundingClientRect(); return { r, w: (r.width - 12) / 4 }; };
    const hover = (i: number) => { if (!s || s.i === i) return; s.i = i; nav.querySelectorAll(".ym-ni").forEach((b, j) => b.classList.toggle("hov", j === i)); vib(6); };
    const move = (x: number) => { const { r, w } = cell(); const px = Math.max(0, Math.min(w * 3, x - r.left - 6 - w / 2)); pill().style.transform = `translateX(${px.toFixed(1)}px)`; hover(Math.max(0, Math.min(3, Math.floor((x - r.left - 6) / w)))); };
    const start = () => { if (!s) return; s.on = true; nav.classList.add("scrub"); pill().style.transition = "none"; try { nav.setPointerCapture(s.id); } catch { /* ignore */ } vib(12); move(s.x); };
    const end = (cancel: boolean) => {
      if (!s) return; clearTimeout(s.t);
      const was = s.on, i = s.i, out = s.out; s = null;
      if (!was) return;
      navSuppress = performance.now();
      nav.classList.remove("scrub", "out"); nav.querySelectorAll(".ym-ni.hov").forEach((b) => b.classList.remove("hov"));
      if (!cancel && !out && i !== tabRef.current) navGo.current[i]?.();
      requestAnimationFrame(() => { const p = pill(); p.style.transition = ""; p.style.transform = ""; });
    };
    const nd = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      s = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, i: -1, on: false, out: false };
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
      el.removeEventListener("touchend", pEnd); el.removeEventListener("touchcancel", pEnd);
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
    <div className={"ym" + (calm ? " calm" : "")}>
      <div className="ym-ptr" aria-hidden="true" />
      <div className="ym-sc" ref={scRef}>
        <div className={"ym-page " + pageCls}>{children}</div>
      </div>
      <nav data-no-i18n className="ym-nav" ref={navRef} style={{ ["--ni" as string]: navI }} aria-label="Разделы">
        <span className="ym-nav-pill" aria-hidden="true"><i /></span>
        {MNAV.map((n, i) => {
          const on = i === navI;
          return (
            <button key={n.href} className={"ym-ni" + (on ? " on b" + (navN.current % 2) : "")} onClick={() => navGo.current[i]()} aria-current={on ? "page" : undefined} aria-label={n.label}>
              <span className="ym-ni-ic">
                {n.icon ? <Icon name={n.icon} fill={on} /> : <span className="ym-av">{me.letter}</span>}
                {n.href === "/deadlines" && soon > 0 && (
                  <b className={"ym-badge" + (urgent > 0 ? " urg" : "")}><span className="ym-tick" style={{ ["--n" as string]: Math.min(9, soon) }}>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <i key={d}>{d}</i>)}</span></b>
                )}
              </span>
              <span className="ym-ni-l">{n.label}</span>
            </button>
          );
        })}
      </nav>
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
        <span className="yg-tag" style={{ color: sh.color, background: sh.tint }}>{sh.abbr}</span>
        <span className="yg-tag" style={{ color: "#C9CBD1", background: "rgba(255,255,255,.06)" }}>{sh.kind}</span>
      </div>
      <SheetBody sh={sh} />
    </aside>
  </>;
}

function CtxMenu({ c, onClose, onMore }: { c: { key: string; y: number }; onClose: () => void; onMore: (at: [number, number]) => void }) {
  const w = useWeek();
  const { toast } = useYg();
  const [d, s] = c.key.split(":").map(Number);
  const b = w.blocks(d, true).find((x) => x.s === s);
  if (!b) return null;
  const C = COURSES[b.c];
  const room = roomText(b.room);
  const first: [string, string, () => void] = isTeams(b.room)
    ? ["Открыть в Teams", "video-camera", () => { window.open("https://teams.microsoft.com/", "_blank", "noopener"); toast("Открываю Teams…"); }]
    : isLms(b.room)
      ? ["Открыть learn.astanait.edu.kz/", "laptop", () => { window.open("https://learn.astanait.edu.kz/", "_blank", "noopener"); toast("Открываю LMS…"); }]
      : ["Скопировать кабинет", "copy", () => { void navigator.clipboard?.writeText(room).catch(() => {}); toast(`Кабинет ${room} скопирован`); }];
  const acts: [string, string, () => void][] = [first, ["Подробнее", "info", () => onMore([d, s])]];
  const top = Math.round(Math.max(56, Math.min(c.y, (window.innerHeight || 800) - 320)));
  return <>
    <div className="ym-ctx-scrim" onClick={onClose} />
    <div className="ym-ctx" style={{ top, ["--c" as string]: C.color }}>
      <div className="ym-ctx-card"><b>{C.name}</b><span>{clock(b.s)}–{clock(b.e)} · {room}</span><small>{kindEn(b.kind)}</small></div>
      <div className="ym-ctx-menu">{acts.map(([l, ic, act]) => <button key={l} onClick={() => { act(); if (l !== "Подробнее") onClose(); }}><span>{l}</span><Icon name={ic} /></button>)}</div>
    </div>
  </>;
}
