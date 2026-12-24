"use client";
/** Оболочка SQAT Quest: титул, холст с движком, HUD, сенсорное управление и окна. */
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CHAPTERS, dueTerms, learnedTerms, rankTerms, TERMS } from "@/lib/yg/game/sqat";
import { finalOpen, masteredCount, perksOf, rankIds, TOTAL_Q, useSqatGame } from "@/store/useSqatGame";
import { chip } from "./engine/audio";
import { Game, type Hud, type RunStats, type UiEvent } from "./engine/game";
import { HOODIES, human, LOOKS, type Dir } from "./engine/pixel";
import { Btn, CardWin, Codex, DialogWin, Dojo, Px, Quiz, Report, SettingsWin, Shop, Win, WinScreen } from "./windows";
import { TermQuiz } from "./memory";
import s from "./game.module.css";

type Panel = "pause" | "codex" | "settings" | "report" | "help" | null;

export default function SqatGame() {
  const router = useRouter();
  const [screen, setScreen] = useState<"title" | "play">("title");
  const [run, setRun] = useState<{ n: number; restore: number[] | null; key: number }>({ n: 0, restore: null, key: 0 });
  const [panel, setPanel] = useState<Panel>(null);
  const [ending, setEnding] = useState(false);
  const save = useSqatGame();
  const pct = Math.floor(((masteredCount(save.q) + learnedTerms(save.t)) / (TOTAL_Q + TERMS.length)) * 100);

  useEffect(() => { chip.set(save.set.music, save.set.sfx); }, [save.set.music, save.set.sfx]);
  useEffect(() => () => chip.close(), []);
  // под игрой страница не должна прокручиваться
  useEffect(() => { const b = document.body, h = document.documentElement, o = [b.style.overflow, h.style.background, b.style.background]; b.style.overflow = "hidden"; h.style.background = b.style.background = "#08080d"; return () => { b.style.overflow = o[0]; h.style.background = o[1]; b.style.background = o[2]; }; }, []);

  const enter = useCallback((n: number, restore: number[] | null = null) => setRun((r) => ({ n, restore, key: r.key + 1 })), []);
  const begin = () => {
    chip.unlock(); const st = useSqatGame.getState();
    if (!st.started) { st.patch({ started: true }); enter(0); setPanel("help"); } else if (st.run) enter(st.run.chapter, st.run.cleared); else enter(0);
    setScreen("play");
  };

  return (
    <div className={s.root} lang="ru" data-no-i18n>
      {screen === "title" ? (
        <main className={s.title}>
          <TitleArt />
          <div className={s.titleIn}>
            <h1>SQAT <br />QUEST</h1>
            <p>Прод упал. Ты единственный тестировщик на смене.</p>
            <div className={s.col}>
              <Btn main autoFocus onClick={begin}>{save.started ? (save.run ? `Продолжить: глава ${save.run.chapter}` : "Продолжить") : "Начать игру"}</Btn>
              {save.started && <Btn onClick={() => setPanel("codex")}>Кодекс знаний</Btn>}
              <Btn onClick={() => setPanel("settings")}>Настройки</Btn>
              <Btn onClick={() => router.push("/courses/sqat")}>Выйти в YeahGrind</Btn>
            </div>
            {save.started && <div className={s.titleBar}><i style={{ transform: `scaleX(${pct / 100})` }} /><span>Освоено {pct}% · глав {save.done.length} из 12</span></div>}
          </div>
        </main>
      ) : (
        <Play key={run.key} n={run.n} restore={run.restore} enter={enter} paused={!!panel || ending} openPanel={setPanel} onEnding={() => setEnding(true)} />
      )}
      {panel === "pause" && (
        <Win title="Пауза" onClose={() => setPanel(null)}>
          <div className={s.col}>
            <Btn main autoFocus onClick={() => setPanel(null)}>Продолжить</Btn>
            {run.n > 0 && <Btn onClick={() => { setPanel(null); enter(0); }}>В кампус</Btn>}
            <Btn onClick={() => setPanel("codex")}>Кодекс знаний</Btn>
            <Btn onClick={() => setPanel("report")}>Test summary report</Btn>
            <Btn onClick={() => setPanel("help")}>Управление</Btn>
            <Btn onClick={() => setPanel("settings")}>Настройки</Btn>
            <Btn onClick={() => router.push("/courses/sqat")}>Выйти в YeahGrind</Btn>
          </div>
          {run.n > 0 && <p className={s.dim}>Пройденные комнаты сохраняются: можно выйти и вернуться.</p>}
        </Win>
      )}
      {panel === "codex" && <Codex onClose={() => setPanel(screen === "play" ? "pause" : null)} />}
      {panel === "settings" && <SettingsWin onClose={() => setPanel(screen === "play" ? "pause" : null)} onReset={() => { useSqatGame.getState().reset(); setPanel(null); setScreen("title"); }} />}
      {panel === "report" && <Report onClose={() => setPanel("pause")} />}
      {panel === "help" && <Help onClose={() => setPanel(null)} />}
      {ending && <Report final onClose={() => { setEnding(false); enter(0); }} />}
    </div>
  );
}

function Play({ n, restore, enter, paused, openPanel, onEnding }: { n: number; restore: number[] | null; enter: (n: number, r?: number[] | null) => void; paused: boolean; openPanel: (p: Panel) => void; onEnding: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null), game = useRef<Game | null>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [ev, setEv] = useState<UiEvent | null>(null);
  const [banner, setBanner] = useState(true);
  // портал финала рисуется при сборке кампуса: открылся в додзё — пересобираем
  const [wasOpen] = useState(() => finalOpen(useSqatGame.getState()));
  const evRef = useRef<UiEvent | null>(null);
  const open = useCallback((e: UiEvent | null) => { evRef.current = e; setEv(e); }, []);

  useEffect(() => {
    const st = useSqatGame.getState();
    const g = new Game(cv.current!, {
      chapter: n, perks: perksOf(st), coffee: st.coffee, coins: st.coins, hoodie: st.hoodie, calm: st.set.calm || window.matchMedia("(prefers-reduced-motion: reduce)").matches, difficulty: st.set.difficulty,
      done: st.done, finalOpen: finalOpen(st), restore, emit: open, hud: setHud,
      rank: (ids) => rankIds(ids, useSqatGame.getState().q),
      puzzle: (id, clean) => useSqatGame.setState((v) => ({ puzzles: { ...v.puzzles, [id]: clean || v.puzzles[id] || false } })),
      rankTerms: (ids) => rankTerms(ids, useSqatGame.getState().t, Date.now()),
      term: (id, ok) => useSqatGame.getState().term(id, ok, 3),
      due: () => dueTerms(useSqatGame.getState().t, Date.now()).length,
      progress: (cleared) => useSqatGame.setState({ run: { chapter: n, cleared } }),
      wallet: (coins, coffee) => useSqatGame.setState({ coins, coffee }),
    });
    game.current = g; g.setFont(getComputedStyle(cv.current!).fontFamily); g.start();
    void document.fonts?.ready.then(() => g.setFont(getComputedStyle(cv.current!).fontFamily));
    if (process.env.NODE_ENV !== "production" || localStorage.getItem("yg-sqat-debug")) (window as unknown as { __sqat?: Game }).__sqat = g;
    const t = window.setTimeout(() => setBanner(false), 2600);
    return () => { clearTimeout(t); g.destroy(); game.current = null; };
  }, [n, restore, open]);

  // панель поверх игры: мир стоит, пока открыто хоть что-то
  useEffect(() => { const g = game.current; if (g && !evRef.current) g.setPaused(paused); }, [paused]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.code === "Escape" || e.code === "KeyP") && !evRef.current && !paused) { e.preventDefault(); openPanel("pause"); } };
    const v = () => { if (document.hidden && !evRef.current && !paused) openPanel("pause"); };
    window.addEventListener("keydown", k); document.addEventListener("visibilitychange", v);
    return () => { window.removeEventListener("keydown", k); document.removeEventListener("visibilitychange", v); };
  }, [paused, openPanel]);

  const close = (f: () => void) => { open(null); f(); };
  const ch = n ? CHAPTERS[n - 1] : null;
  const resync = () => { const st = useSqatGame.getState(); game.current?.sync(perksOf(st), st.coins, st.coffee, st.hoodie); };
  const finish = (stats: RunStats) => { const acc = stats.right / Math.max(1, stats.right + stats.wrong), grade = acc >= 0.95 ? "S" : acc >= 0.85 ? "A" : acc >= 0.7 ? "B" : "C"; useSqatGame.getState().finish(n, { grade, acc, time: stats.time }, stats.kills); };

  return (
    <div className={s.play} style={{ ["--c" as string]: ch?.color ?? "#7088ff" }}>
      <canvas ref={cv} className={s.cv} aria-label="Игровое поле" />
      {hud && <HudView hud={hud} onMenu={() => openPanel("pause")} hub={!n} />}
      {hud && !ev && !paused && <Touch game={game} hud={hud} />}
      {ch && banner && !ev && <div className={s.banner} aria-hidden="true"><small>{ch.lecture ? `Лекция ${ch.lecture} · глава ${ch.n}` : "Финал"}</small><b>{ch.title}</b></div>}
      {ev?.t === "dialog" && <DialogWin lines={ev.lines} boss={ev.boss} onDone={() => close(ev.done)} />}
      {ev?.t === "card" && <CardWin id={ev.id} onClose={() => { useSqatGame.setState((v) => ({ cards: v.cards.includes(ev.id) ? v.cards : [...v.cards, ev.id] })); close(ev.done); }} />}
      {ev?.t === "quiz" && <Quiz key={ev.ids.join()} ids={ev.ids} title={ev.title} once={ev.boss} hint={ev.hint} color={ch?.color} onDone={(w, h) => close(() => ev.done(w, h))} />}
      {ev?.t === "solved" && (
        <Win title={ev.title} kicker={ev.clean ? "Решено без ошибок" : "Решено"} onClose={() => close(ev.done)} ok>
          <p className={s.lead}>{ev.why}</p><Btn main autoFocus onClick={() => close(ev.done)}>Дальше</Btn>
        </Win>
      )}
      {ev?.t === "dead" && (
        <Win title="FAILURE" kicker="Наблюдаемое поведение разошлось с ожидаемым" bad onClose={() => close(ev.done)}>
          <p className={s.lead}>Вернёшься в предыдущую комнату с полным здоровьем. Свитки, головоломки и пройденные комнаты сохранены.</p>
          <div className={s.col}><Btn main autoFocus onClick={() => close(ev.done)}>Reopened: ещё раз</Btn><Btn onClick={() => enter(0)}>В кампус</Btn></div>
        </Win>
      )}
      {ev?.t === "win" && ch && <WinScreen ch={ch} stats={ev.stats} onDone={() => { finish(ev.stats); if (n === 12) { open(null); onEnding(); } else enter(0); }} />}
      {ev?.t === "portal" && <PortalWin n={ev.n} onClose={() => close(ev.done)} onEnter={(r) => enter(ev.n, r)} />}
      {ev?.t === "place" && ev.place === "shop" && <Shop onClose={() => { resync(); close(ev.done); }} />}
      {ev?.t === "place" && ev.place === "dojo" && <Dojo onClose={() => { resync(); if (finalOpen(useSqatGame.getState()) !== wasOpen) enter(0); else close(ev.done); }} />}
      {ev?.t === "place" && ev.place === "codex" && <Codex onClose={() => close(ev.done)} />}
    </div>
  );
}
function PortalWin({ n, onClose, onEnter }: { n: number; onClose: () => void; onEnter: (r: number[] | null) => void }) {
  const ch = CHAPTERS[n - 1], run = useSqatGame((v) => v.run), g = useSqatGame((v) => v.grades[n]), [warm, setWarm] = useState<{ ids: string[]; to: number[] | null } | null>(null), saved = run?.chapter === n && run.cleared.length > 1 ? run.cleared : null;
  // перед главой вспоминаем то, что пора: иначе к вечеру утренние главы забудутся
  const start = (to: number[] | null) => { const ids = dueTerms(useSqatGame.getState().t, Date.now()).slice(0, 12); if (ids.length >= 4) setWarm({ ids, to }); else onEnter(to); };
  if (warm) return <TermQuiz ids={warm.ids} title="Разминка" color={ch.color} onClose={() => onEnter(warm.to)} onDone={() => onEnter(warm.to)} />;
  return (
    <Win title={ch.title} kicker={ch.lecture ? `Глава ${n} · ${ch.src}` : "Финал · обе лекции"} color={ch.color} onClose={onClose}>
      <p className={s.lead}>{ch.topic}</p>
      <dl className={s.facts}><div><dt>Босс</dt><dd>{ch.boss.name}</dd></div><div><dt>Награда</dt><dd>{ch.artifact.name}</dd></div>{g && <div><dt>Лучший результат</dt><dd>{g.grade} · {Math.round(g.acc * 100)}%</dd></div>}</dl>
      <div className={s.col}>
        {saved && <Btn main autoFocus onClick={() => start(saved)}>Продолжить вылазку</Btn>}
        <Btn main={!saved} autoFocus={!saved} onClick={() => start(null)}>{saved ? "Начать главу заново" : "Войти"}</Btn>
        <Btn onClick={onClose}>Назад</Btn>
      </div>
    </Win>
  );
}

function HudView({ hud, onMenu, hub }: { hud: Hud; onMenu: () => void; hub: boolean }) {
  const cols = Math.max(...hud.map.map((m) => m.gx)) + 1;
  return (
    <>
      <div className={s.hud}>
        <div className={s.hudL}>
          <div className={s.hearts} role="img" aria-label={`Здоровье ${hud.hp} из ${hud.maxHp}`}>{Array.from({ length: hud.maxHp }, (_, i) => <span key={i} className={hud.hp >= i + 1 ? s.full : hud.hp > i ? s.half : s.none}><Px src="heart" k={3} /></span>)}</div>
          <div className={s.res}><span><Px src="coin" k={2} />{hud.coins}</span><span><Px src="coffee" k={2} />{hud.coffee}</span></div>
        </div>
        {hud.boss || hud.prompt || hud.note ? <div className={s.mid}>{hud.boss && (
          <div className={s.boss}><b>{hud.boss.name}</b><small>{hud.boss.title}</small><div className={s.segs} role="img" aria-label={`Осталось щитов: ${hud.boss.left}`}>{Array.from({ length: hud.boss.total }, (_, i) => <i key={i} data-on={i < hud.boss!.left} data-hot={hud.boss!.stun && i === hud.boss!.left - 1} />)}</div></div>
        )}
          {hud.prompt && <div className={s.ask} data-focus={hud.focus} role="status">{hud.prompt}</div>}
          {hud.note && <div className={s.note} role="alert">{hud.note}</div>}
        </div> : <span />}
        <div className={s.hudR}>
          {!hub && <div className={s.map} style={{ gridTemplateColumns: `repeat(${cols}, 14px)` }} aria-hidden="true">{hud.map.map((m, i) => <i key={i} style={{ gridColumn: m.gx + 1, gridRow: m.gy + 1 }} data-k={m.kind} data-seen={m.seen} data-ok={m.cleared} data-cur={m.cur} />)}</div>}
          <button className={s.menu} onClick={onMenu} aria-label="Пауза"><i /><i /></button>
        </div>
      </div>
      {hud.goal && <div className={s.goal} data-ask={!!hud.prompt || !!hud.note} role="status">{hud.goal}</div>}
      {hud.act && <div className={s.act}><kbd>E</kbd>{hud.act}</div>}
    </>
  );
}

/** Плавающий джойстик слева и кнопки справа; видны только на сенсорных экранах. */
function Touch({ game, hud }: { game: React.RefObject<Game | null>; hud: Hud }) {
  const [base, setBase] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null), id = useRef(-1);
  const mv = (e: React.PointerEvent) => { if (e.pointerId !== id.current || !base) return; const x = e.clientX - base.x, y = e.clientY - base.y, l = Math.hypot(x, y), k = l > 46 ? 46 / l : 1; setBase({ ...base, dx: x * k, dy: y * k }); game.current?.stick(l < 8 ? 0 : x * k / 46, l < 8 ? 0 : y * k / 46); };
  const up = (e: React.PointerEvent) => { if (e.pointerId !== id.current) return; id.current = -1; setBase(null); game.current?.stick(0, 0); };
  const hold = (k: "attack" | "shot") => ({ onPointerDown: (e: React.PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); chip.unlock(); game.current?.hold(k, true); }, onPointerUp: () => game.current?.hold(k, false), onPointerCancel: () => game.current?.hold(k, false) });
  const tap = (k: "dash" | "act" | "coffee") => ({ onPointerDown: () => { chip.unlock(); game.current?.press(k); } });
  return (
    <div className={s.touch}>
      <div className={s.pad} onPointerDown={(e) => { if (id.current >= 0) return; chip.unlock(); id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); setBase({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); }} onPointerMove={mv} onPointerUp={up} onPointerCancel={up}>
        {base ? <span className={s.stick} style={{ left: base.x, top: base.y }}><i style={{ transform: `translate(${base.dx}px, ${base.dy}px)` }} /></span> : <span className={s.stick + " " + s.idle}><i /></span>}
      </div>
      <div className={s.btns}>
        {hud.act && <button className={s.bAct} {...tap("act")}>{hud.act}</button>}
        <button className={s.bCof} {...tap("coffee")} aria-label="Выпить кофе" disabled={!hud.coffee}><Px src="coffee" k={3} /></button>
        {hud.ranged && <button className={s.bShot} {...hold("shot")}>Залп</button>}
        <button className={s.bDash} {...tap("dash")}>Рывок</button>
        <button className={s.bHit} {...hold("attack")}>Удар</button>
      </div>
    </div>
  );
}

function Help({ onClose }: { onClose: () => void }) {
  return (
    <Win title="Управление" onClose={onClose}>
      <dl className={s.keys}>
        <div><dt><kbd>WASD</kbd> <kbd>стрелки</kbd></dt><dd>Идти</dd></div>
        <div><dt><kbd>Пробел</kbd> <kbd>J</kbd> <kbd>ЛКМ</kbd></dt><dd>Удар мечом, он же отбивает пули</dd></div>
        <div><dt><kbd>Shift</kbd> <kbd>K</kbd></dt><dd>Рывок сквозь пули и волны</dd></div>
        <div><dt><kbd>E</kbd> <kbd>Enter</kbd></dt><dd>Читать, говорить, брать</dd></div>
        <div><dt><kbd>Q</kbd></dt><dd>Кофе: +2 сердца</dd></div>
        <div><dt><kbd>F</kbd> <kbd>ПКМ</kbd></dt><dd>Assert-бластер, после главы 3</dd></div>
        <div><dt><kbd>Esc</kbd></dt><dd>Пауза, кодекс, отчёт</dd></div>
      </dl>
      <p className={s.lead}>Над врагами термины, сверху определение. Урон проходит только по тому, о ком речь. Пока читаешь, мир замедлен.</p>
      <p className={s.dim}>На телефоне: веди пальцем слева, кнопки справа.</p>
      <Btn main autoFocus onClick={onClose}>Понятно</Btn>
    </Win>
  );
}

/** Титул: герой идёт по кампусу, баги за ним. */
function TitleArt() {
  const ref = useRef<HTMLCanvasElement>(null);
  const hoodie = useSqatGame((v) => v.hoodie);
  useEffect(() => {
    const c = ref.current!, g = c.getContext("2d")!; let raf = 0, stop = false;
    void import("./engine/bosses").then(({ DRAW, BW, BH }) => import("./engine/pixel").then(({ box, foeSprite, ell, mix, canvas, slab }) => {
      if (stop) return;
      const hero = human({ ...LOOKS.hero, jacket: HOODIES.find((h) => h.id === hoodie)?.jacket ?? LOOKS.hero.jacket }), foes = ["beetle", "slime", "splitter", "wasp"], [bb, bg] = canvas(BW, BH);
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches; let last = 0;
      const draw = (ms: number) => {
        if (!still) raf = requestAnimationFrame(draw); if (ms - last < 33) return; last = ms;
        const t = still ? 1 : ms / 1000, r = c.getBoundingClientRect(), k = Math.max(2, Math.round(Math.min(r.width / 260, r.height / 170))), W = Math.ceil(r.width / k), H = Math.ceil(r.height / k);
        if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } g.imageSmoothingEnabled = false;
        for (let y = 0; y < H; y += 6) box(g, 0, y, W, 6, mix("#0a0a18", "#2b1a3a", Math.min(1, y / H)));
        for (let i = 0; i < 70; i++) { const n = (a: number) => { const v = Math.sin(i * a) * 43758.5453; return v - Math.floor(v); }, x = Math.floor(n(12.9898) * W), y = Math.floor(n(78.233) * H * 0.6); if (Math.sin(t * 2 + i) > -0.4) box(g, x, y, i % 9 ? 1 : 2, i % 9 ? 1 : 2, i % 4 ? "#6b6f9a" : "#ffffff"); }
        const gr = Math.floor(H * 0.8);
        for (let l = 0; l < 2; l++) for (let i = 0; i < W / 26 + 3; i++) { const j = i - Math.floor(t * (6 + l * 8) / 26) + 9999, h = 26 + ((j * 37 + l * 19) % 5) * 11 - l * 8, x = (i - 1) * 26 + (t * (6 + l * 8)) % 26; box(g, x, gr - h, 25, h, l ? "#1d1b33" : "#15132a"); for (let a = 0; a < 3; a++) for (let b = 0; b < h / 9 - 1; b++) if ((j * 7 + a * 3 + b * 5 + l) % 4 === 0) box(g, x + 4 + a * 7, gr - h + 4 + b * 9, 3, 4, (j + b) % 7 ? "#5a5f94" : "#ff5a5f"); }
        slab(g, 0, gr, W, H - gr, "#2e3150"); for (let i = 0; i < W / 16 + 2; i++) box(g, (i - 1) * 16 + (t * 46) % 16, gr + 6, 1, H, "#24273f");
        bg.clearRect(0, 0, BW, BH); DRAW.failure(bg, { t, stun: false, phase: 0, lx: -0.7, ly: 0.7, color: "#ff5a5f" }); g.globalAlpha = 0.9; const tall = H > W * 1.3; g.drawImage(bb, (tall ? (W - BW) / 2 : W - BW - 4) + Math.sin(t) * 5, (tall ? 4 : gr - BH - 6) + Math.sin(t * 1.6) * 5); g.globalAlpha = 1;
        const hx = Math.floor(W * (tall ? 0.1 : 0.36)); foes.forEach((f, i) => { const sp = foeSprite(f), x = hx + 42 + i * 24, y = gr + 8 - sp.h - Math.abs(Math.sin(t * 7 + i)) * 3; ell(g, x + sp.w / 2, gr + 8, 6, 2, "rgba(0,0,0,.4)"); g.drawImage(sp.img, Math.round(x), Math.round(y)); });
        ell(g, hx + 8, gr + 9, 7, 2, "rgba(0,0,0,.4)"); g.drawImage(hero["left" as Dir][1 + (Math.floor(t * 8) % 2)].img, hx, gr - 12);
      };
      draw(performance.now() + 40); if (still) window.addEventListener("resize", () => draw(performance.now() + 1e6), { once: true });
    }));
    return () => { stop = true; cancelAnimationFrame(raf); };
  }, [hoodie]);
  return <canvas ref={ref} className={s.titleArt} aria-hidden="true" />;
}
