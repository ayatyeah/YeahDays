"use client";

/**
 * Сквозной вход. Все окна до расписания (начальный экран, вход по почте,
 * регистрация, «забыли пароль», Microsoft, консоль, онбординг) живут в одном
 * пространстве: холст создаётся один раз в layout группы (entry) и не
 * пересоздаётся при переходах между страницами. Каждое окно — точка
 * в пространстве; по кнопке камера летит к следующей, а карточка уходит
 * и приходит в ту же сторону, куда движется камера.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useYgStore } from "@/store/useYgStore";
import { safeCallbackUrl } from "@/lib/fastSignIn";
import { createSpace, type Space, type Vec } from "../art/space";
import { cssFont, reducedMotion } from "../fx";
import "../yg.css";
import "./entry.css";

export const STATIONS = {
  start: { x: 0, y: 0, z: 0 },
  email: { x: 0, y: 0, z: 2.4 },
  ms: { x: 0, y: -1.1, z: 2.6 },
  register: { x: 1.9, y: 0, z: 2.4 },
  forgot: { x: -1.9, y: 0, z: 2.4 },
  console: { x: 0, y: 1.2, z: 2.4 },
  ob1: { x: 0, y: 0, z: 4.8 },
  ob2: { x: 0, y: 0, z: 6 },
  ob3: { x: 0, y: 0, z: 7.2 },
} satisfies Record<string, Vec>;
export type Station = keyof typeof STATIONS;
export type Dir = "init" | "fwd" | "back" | "left" | "right" | "up" | "down";
const APP: Vec = { x: 0, y: 0, z: 15 };
const HANDOFF = "yg-entry";
const OUT_MS = 380;

/** Направление полёта камеры от одной точки к другой (y вниз). */
export function dirOf(a: Vec, b: Vec): Dir {
  const dz = b.z - a.z, dx = b.x - a.x, dy = b.y - a.y;
  if (Math.abs(dz) > 0.5) return dz > 0 ? "fwd" : "back";
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
}

const PATHS: Record<Station, string> = {
  start: "/login", email: "/login?m=email", register: "/register", forgot: "/forgot-password",
  ms: "/login/lms", console: "/admin/login", ob1: "/onboarding", ob2: "/onboarding?step=1", ob3: "/onboarding?step=2",
};

interface EntryApi {
  /** окно, которое сейчас на экране (null — до первого кадра) */
  station: Station | null;
  dir: Dir;
  /** in — карточка приходит, out — уходит, hold — скрыта, пока грузится следующая страница */
  phase: "in" | "out" | "hold";
  callbackUrl: string;
  /** страница сообщает, какое окно она показывает */
  arrive: (s: Station) => void;
  /** перелететь к окну; если оно на другой странице — перейти туда */
  go: (to: Station) => void;
  /** назад по пройденному пути */
  back: () => void;
  /** прыжок в приложение: разгон, звёзды-штрихи, затем then() */
  warp: (then: () => void) => void;
  /** перед полной загрузкой страницы: запомнить камеру, чтобы новая страница продолжила полёт */
  handoff: () => void;
  /** адрес окна (с callbackUrl, если он есть) */
  hrefOf: (s: Station) => string;
  /** только полёт камеры к окну, без смены карточки (пока открывается Microsoft) */
  flyTo: (s: Station) => void;
}

const Ctx = createContext<EntryApi | null>(null);

export function useEntry(): EntryApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useEntry вне EntryStage");
  return v;
}

/** Окно страницы: сообщает сцене, где мы, при монтировании. */
export function useEntryPage(s: Station): EntryApi {
  const e = useEntry();
  const { arrive } = e;
  useEffect(() => { arrive(s); }, [arrive, s]);
  return e;
}

export default function EntryStage({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const accent = useYgStore((s) => s.accent);
  const accentRef = useRef(accent);
  useEffect(() => { accentRef.current = accent; }, [accent]);
  const callbackUrl = safeCallbackUrl(params.get("callbackUrl"), "/schedule");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spaceRef = useRef<Space | null>(null);
  const stationRef = useRef<Station | null>(null);
  const pendingRef = useRef<Station | null>(null);
  const stackRef = useRef<Station[]>([]);
  const timer = useRef(0);
  const pathRef = useRef(pathname);
  useEffect(() => { pathRef.current = pathname; }, [pathname]);
  const [st, setSt] = useState<{ station: Station | null; dir: Dir; phase: "in" | "out" | "hold" }>({ station: null, dir: "init", phase: "in" });

  useEffect(() => () => { spaceRef.current?.destroy(); spaceRef.current = null; clearTimeout(timer.current); }, []);

  const hrefOf = useCallback((s: Station) => {
    const base = PATHS[s];
    if (callbackUrl === "/schedule" || s === "console") return base;
    return base + (base.includes("?") ? "&" : "?") + "callbackUrl=" + encodeURIComponent(callbackUrl);
  }, [callbackUrl]);

  const ensureSpace = useCallback((s: Station) => {
    if (spaceRef.current || !canvasRef.current) return null;
    const el = canvasRef.current;
    // Пришли полной загрузкой с соседнего окна (после входа): продолжаем полёт оттуда.
    let from: Vec = { ...STATIONS[s], z: STATIONS[s].z - 1.6 };
    let fromStation: Station | null = null;
    try {
      const h = JSON.parse(sessionStorage.getItem(HANDOFF) || "null") as { at: number; cam: Vec; station: Station } | null;
      sessionStorage.removeItem(HANDOFF);
      if (h && Date.now() - h.at < 15000 && h.cam) { from = h.cam; fromStation = h.station; }
    } catch { /* нет sessionStorage — начинаем с обычного вступления */ }
    spaceRef.current = createSpace(el, {
      from, to: STATIONS[s], introMs: fromStation ? 1300 : 1900, accent: () => accentRef.current,
      mono: cssFont(el, "--yg-mono", "ui-monospace, monospace"), sans: cssFont(el, "--yg-sans", "system-ui, sans-serif"), reduce: reducedMotion(),
    });
    return fromStation;
  }, []);

  const arrive = useCallback((s: Station) => {
    if (!spaceRef.current) {
      const fromStation = ensureSpace(s);
      stationRef.current = s;
      setSt({ station: s, dir: fromStation ? dirOf(STATIONS[fromStation], STATIONS[s]) : "init", phase: "in" });
      return;
    }
    if (pendingRef.current === s) {
      pendingRef.current = null;
      setSt((p) => ({ ...p, station: s, phase: "in" }));
      return;
    }
    // Переход без кнопок сцены (кнопка «назад» браузера, ссылка): всё равно летим.
    const prev = stationRef.current;
    if (prev === s) return;
    stationRef.current = s;
    spaceRef.current.fly(STATIONS[s], 1200);
    setSt({ station: s, dir: prev ? dirOf(STATIONS[prev], STATIONS[s]) : "init", phase: "in" });
  }, [ensureSpace]);

  const move = useCallback((to: Station, isBack: boolean) => {
    const from = stationRef.current;
    if (!from || from === to) return;
    if (!isBack) stackRef.current.push(from);
    const dir = dirOf(STATIONS[from], STATIONS[to]);
    spaceRef.current?.fly(STATIONS[to], dir === "fwd" || dir === "back" ? 1300 : 1050);
    stationRef.current = to;
    setSt({ station: from, dir, phase: "out" });
    clearTimeout(timer.current);
    const href = hrefOf(to);
    const samePage = href.split("?")[0] === pathRef.current;
    timer.current = window.setTimeout(() => {
      if (samePage) { setSt({ station: to, dir, phase: "in" }); return; }
      pendingRef.current = to;
      setSt({ station: from, dir, phase: "hold" });
      router.push(href);
    }, reducedMotion() ? 0 : OUT_MS);
  }, [hrefOf, router]);

  const go = useCallback((to: Station) => move(to, false), [move]);
  const back = useCallback(() => {
    const at = stationRef.current, to = stackRef.current.pop();
    if (to) { move(to, true); return; }
    // Онбординг открыли сразу по ссылке (смена электива): человек уже вошёл, ему назад в приложение, а не на вход.
    if (at?.startsWith("ob")) { router.push(callbackUrl); return; }
    if (at !== "start") move("start", true);
  }, [move, router, callbackUrl]);

  const warp = useCallback((then: () => void) => {
    spaceRef.current?.fly(APP, 1700, true);
    setSt((p) => ({ ...p, dir: "fwd", phase: "out" }));
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      // Keep the previous screen usable until navigation commits or if it fails.
      setSt((p) => ({ ...p, dir: "init", phase: "in" }));
      then();
    }, reducedMotion() ? 0 : OUT_MS);
  }, []);

  const handoff = useCallback(() => {
    const sp = spaceRef.current, s = stationRef.current;
    if (!sp || !s) return;
    try { sessionStorage.setItem(HANDOFF, JSON.stringify({ at: Date.now(), cam: sp.where(), station: s })); } catch { /* приватный режим — просто без продолжения */ }
  }, []);

  const flyTo = useCallback((s: Station) => { spaceRef.current?.fly(STATIONS[s], 1600); }, []);

  const api = useMemo<EntryApi>(() => ({ ...st, callbackUrl, arrive, go, back, warp, handoff, hrefOf, flyTo }), [st, callbackUrl, arrive, go, back, warp, handoff, hrefOf, flyTo]);

  return (
    <Ctx.Provider value={api}>
      <div className="yg yg-entry yg-b-ascii" data-no-i18n style={{ ["--acc" as string]: accent }}>
        <canvas ref={canvasRef} className="yg-entry-c" aria-hidden="true" />
        <div className="yg-entry-v" aria-hidden="true" />
        {children}
      </div>
    </Ctx.Provider>
  );
}

/** Окно-карточка: уходит и приходит в сторону полёта камеры. */
export function EntryView({ children, wide, start, lang }: { children: React.ReactNode; wide?: boolean; start?: boolean; lang?: string }) {
  const { dir, phase } = useEntry();
  const cls = phase === "hold" ? "hold" : phase + "-" + dir;
  if (start) return <section className={"yg-ev yg-ev-start " + cls} lang={lang}>{children}</section>;
  return <section className={"yg-ev " + cls} lang={lang}><div className={"yg-ec" + (wide ? " wide" : "")}>{children}</div></section>;
}
