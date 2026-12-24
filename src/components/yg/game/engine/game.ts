/**
 * Ядро SQAT Quest: цикл, игрок, враги, головоломки, босс и отрисовка.
 * Ничего не знает о React: открывает окна через emit(), а окно по закрытии
 * вызывает done() — до этого мир стоит на паузе.
 */
import { CHAPTERS, chapterOfQuestion, shuffle, termById, termOptions, TERMS, termsOfChapter, type Chapter, type Line, type Puzzle } from "@/lib/yg/game/sqat";
import { chip } from "./audio";
import { ATTACK, BH, BW, CX, CY, DRAW, type Fight } from "./bosses";
import { art, ball, box, canvas, dark, ell, foeSprite, FOE_COLOR, HOODIES, human, light, line, lite, LOOKS, mix, rgba, rng, slab, type Ctx, type Dir, type Human } from "./pixel";
import { buildWorld, drawDoor, RH, RW, T, type Room, type World } from "./world";

export interface Perks { maxHp: number; dmg: number; ranged: boolean; triple: boolean; dash: boolean; magnet: boolean; regen: boolean; hint: boolean; maxCoffee: number; freeCoffee: boolean }
export interface MapCell { gx: number; gy: number; kind: string; seen: boolean; cleared: boolean; cur: boolean }
export interface Hud {
  hp: number; maxHp: number; coffee: number; coins: number; ranged: boolean; act: string; goal: string;
  /** вопрос боя: определение термина или задание испытания */
  prompt: string; note: string; focus: boolean;
  boss: { name: string; title: string; left: number; total: number; stun: boolean; seg: number } | null; map: MapCell[];
}
export type UiEvent =
  | { t: "dialog"; lines: Line[]; boss?: string; done: () => void }
  | { t: "card"; id: string; done: () => void }
  | { t: "quiz"; ids: string[]; title: string; boss: boolean; hint: boolean; done: (wrong: number, usedHint: boolean) => void }
  | { t: "solved"; title: string; why: string; card: string; clean: boolean; done: () => void }
  | { t: "dead"; done: () => void }
  | { t: "win"; stats: RunStats }
  | { t: "portal"; n: number; done: () => void }
  | { t: "place"; place: "shop" | "dojo" | "codex"; done: () => void };
export interface RunStats { time: number; kills: number; hits: number; right: number; wrong: number; coins: number }

export interface Config {
  chapter: number; // 0 — кампус
  perks: Perks; coffee: number; coins: number; hoodie: string; calm: boolean;
  difficulty: 0 | 1 | 2;
  done: number[]; finalOpen: boolean;
  restore: number[] | null;
  emit: (e: UiEvent) => void;
  hud: (h: Hud) => void;
  /** вопросы по приоритету: сначала невыученные */
  rank: (ids: string[]) => string[];
  puzzle: (id: string, clean: boolean) => void;
  /** термины по приоритету: ошибки и низкие ступени вперёд */
  rankTerms: (ids: string[]) => string[];
  term: (id: string, ok: boolean) => void;
  /** сколько терминов пора повторить */
  due: () => number;
  progress: (cleared: number[]) => void;
  wallet: (coins: number, coffee: number) => void;
}

interface Foe { k: string; x: number; y: number; vx: number; vy: number; hp: number; max: number; t: number; st: number; hurt: number; room: number; small?: boolean; born: number; term?: string; rage?: number }
interface Shot { x: number; y: number; vx: number; vy: number; r: number; life: number; mine: boolean; homing: number; c: string }
interface Bit { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; s: number; g: number }
interface Drop { k: "coin" | "heart"; x: number; y: number; vx: number; vy: number; t: number }
interface Obj {
  k: "scroll" | "guard" | "chest" | "pillar" | "crate" | "bin" | "lever" | "npc" | "portal" | "core" | "rune" | "place" | "exit";
  x: number; y: number; room: number; label?: string; id?: string; n?: number; on?: boolean; idx?: number; bin?: number; ox?: number; oy?: number; look?: string; w?: number; c?: string; used?: boolean; decision?: boolean;
}
interface Haz { k: "mark" | "zone" | "beam" | "ring"; x: number; y: number; r: number; w: number; h: number; a: number; spin: number; t: number; delay: number; dur: number; hit?: boolean }
interface Boss { f: Fight; room: number; hp: number; seg: number; state: "wait" | "fight" | "stun" | "dead"; t: number; st: number; script: Generator<number, void, void> | null; wait: number; n: number; order: number; hurt: number; core: number; queue: string[]; terms: string[]; cur: string; miss: boolean; at: number }
/** Бой терминами: определение на экране, термины над врагами, урон проходит только по верному. */
interface Duel { room: number; queue: string[]; pool: string[]; cur: string; miss: number; gap: number; total: number }

const SEG = 6;
const PHASE = { term: "Фаза 1. Термины", quiz: "Фаза 2. Понимание", trial: "Фаза 3. Испытание" };
const FOE_STAT: Record<string, [hp: number, speed: number, r: number]> = { beetle: [3, 36, 7], moth: [2, 46, 7], slime: [4, 70, 7], ghost: [3, 40, 7], wasp: [3, 34, 7], cube: [6, 16, 8], splitter: [4, 32, 8], turret: [5, 0, 7] };
const NPC_LINES: Record<string, Line[][]> = {
  dev: [[{ who: "dev", text: "Я тестирую бережно. Вдруг сломается." }, { who: "hero", text: "Для этого и тестируют." }], [{ who: "dev", text: "Unit-тест — это миллисекунды. Я проверял. Дважды. За миллисекунды." }]],
  sm: [[{ who: "sm", text: "Definition of Done — это exit criteria истории. А не «я вроде закончил»." }], [{ who: "sm", text: "Ретро — это маленький test cycle closure. Поэтому на нём все и плачут." }]],
  po: [[{ who: "po", text: "Priority ставлю я. Severity ставит QA. Спорим мы вместе." }], [{ who: "po", text: "Я переписал требование: теперь там есть число. Аналитик прослезился." }]],
  customer: [[{ who: "customer", text: "Acceptance провожу я. Alpha у вас, beta у меня." }]],
  finance: [[{ who: "finance", text: "Pass rate делят на выполненные, а не на запланированные. Меня за это уже били." }]],
  sponsor: [[{ who: "sponsor", text: "E равно O плюс четыре M плюс P, всё делить на шесть. Видишь, я учусь." }]],
};

export class Game {
  hud: Hud; paused = false; dead = false;
  private g: Ctx; private buf!: HTMLCanvasElement; private b!: Ctx; private lb!: HTMLCanvasElement; private lg!: Ctx;
  private bossBuf = canvas(BW, BH); private bossSil = canvas(BW, BH);
  private w: World; private ch: Chapter | null; private raf = 0; private last = 0; private time = 0; private scale = 3; private vw = 320; private vh = 180; private dpr = 1;
  private p = { x: 0, y: 0, dir: "down" as Dir, fx: 0, fy: 1, hp: 5, inv: 0, dash: 0, dashCd: 0, dx: 0, dy: 0, sw: 0, swA: 0, swCd: 0, shotCd: 0, walk: 0, carry: null as Obj | null, hitIds: new Set<object>(), struck: false };
  private cam = { x: 0, y: 0 }; private shake = 0; private stop = 0; private flash = 0;
  private foes: Foe[] = []; private shots: Shot[] = []; private bits: Bit[] = []; private drops: Drop[] = []; private objs: Obj[] = []; private haz: Haz[] = [];
  private floats: { x: number; y: number; t: number; s: string; c: string }[] = [];
  private doorK: number[] = []; private room = 0; private duel: Duel | null = null; private read = 0; private note = { s: "", t: 0 }; private boss: Boss | null = null;
  private pz: { p: Puzzle; at: number; wrong: number; room: number; solved: boolean }[] = [];
  private usedQ = new Set<string>(); private readCards = new Set<string>();
  private coins: number; private coffee: number; private stats: RunStats = { time: 0, kills: 0, hits: 0, right: 0, wrong: 0, coins: 0 };
  private hero: Human; private npcs = new Map<string, Human>(); private r = Math.random; private act: Obj | null = null; private hudKey = ""; private hintUsed = false; private quizOpen = false; private metBoss = false;
  private labels: { x: number; y: number; s: string; c: string; z: number; w: number; bg?: string; key?: boolean }[] = []; private wrapC = new Map<string, string[]>();
  private font = "monospace"; private theme = "#7088ff";
  private keys = new Set<string>(); private touch = { x: 0, y: 0 }; private held = { attack: false, shot: false }; private mouse: { x: number; y: number } | null = null; private off: (() => void)[] = [];

  constructor(private cv: HTMLCanvasElement, private cfg: Config) {
    this.g = cv.getContext("2d", { alpha: false })!;
    this.ch = cfg.chapter ? CHAPTERS[cfg.chapter - 1] : null;
    this.coins = cfg.coins; this.coffee = cfg.coffee;
    if (this.ch && cfg.perks.freeCoffee && !cfg.restore) this.coffee = Math.min(cfg.perks.maxCoffee, this.coffee + 1);
    this.hero = human({ ...LOOKS.hero, jacket: HOODIES.find((h) => h.id === cfg.hoodie)?.jacket ?? LOOKS.hero.jacket });
    const taken = this.plan();
    this.w = this.ch
      ? buildWorld(this.ch.plan, this.ch.vaults, this.ch.theme, this.ch.n * 977, taken)
      : buildWorld("H>H>H", [], "campus", 4242, taken);
    this.theme = this.ch?.color ?? "#7088ff";
    this.fill();
    this.doorK = this.w.doors.map(() => 0);
    const start = this.ch ? 0 : 1;
    if (cfg.restore?.length) { for (const i of cfg.restore) if (this.w.rooms[i]) { this.w.rooms[i].cleared = this.w.rooms[i].seen = true; } this.objs = this.objs.filter((o) => !this.w.rooms[o.room].cleared || o.k === "npc"); this.pz.forEach((z) => { if (this.w.rooms[z.room].cleared) z.solved = true; }); }
    this.room = cfg.restore?.length ? Math.max(...cfg.restore.filter((i) => this.w.rooms[i] && this.w.rooms[i].kind !== "V")) : start;
    this.w.doors.forEach((_, i) => { this.doorK[i] = this.locked(i) ? 1 : 0; });
    this.spawnAt(this.room);
    this.p.hp = cfg.perks.maxHp;
    this.hud = this.makeHud();
    this.resize();
    this.snapCam();
    this.bind();
  }

  /* ── наполнение ── */

  /** Места, где не должно быть декора: рядом с объектами комнаты. */
  private plan() {
    const hub = !this.ch;
    return (q: Room, tx: number, ty: number) => {
      if (hub) return !(q.i === 1 ? [[4, 2], [15, 2], [9, 2]] : [[4, 2], [10, 2], [15, 2]]).some(([x, y]) => Math.abs(x - tx) < 2 && Math.abs(y - ty) < 2) && ty !== 12;
      if (q.kind === "P") return (tx === 1 || tx === 18) && (ty === 2 || ty === 12);
      if (q.kind === "Q" || q.kind === "S" || q.kind === "V") return !(tx > 5 && tx < 14 && ty < 6);
      return true;
    };
  }
  private rx(q: Room, tx: number) { return (q.gx * RW + tx) * T + 8; }
  private ry(q: Room, ty: number) { return (q.gy * RH + ty) * T + 8; }

  private fill() {
    const { rooms } = this.w, add = (q: Room, k: Obj["k"], tx: number, ty: number, o: Partial<Obj> = {}) => { const v: Obj = { k, x: this.rx(q, tx), y: this.ry(q, ty), room: q.i, ...o }; v.ox = v.x; v.oy = v.y; this.objs.push(v); return v; };
    if (!this.ch) {
      const [L, M, R] = rooms;
      rooms.forEach((q) => { q.cleared = true; });
      M.seen = true;
      const portal = (q: Room, n: number, x: number, y: number) => add(q, "portal", x, y, { n, label: `${n}. ${CHAPTERS[n - 1].title}`, on: this.open(n), used: this.cfg.done.includes(n), c: CHAPTERS[n - 1].color });
      for (let i = 0; i < 6; i++) portal(L, i + 1, 3.5 + (i % 3) * 6, i < 3 ? 4 : 9.6);
      for (let i = 0; i < 5; i++) portal(R, i + 7, i < 3 ? 3.5 + i * 6 : 6.5 + (i - 3) * 6, i < 3 ? 4 : 9.6);
      portal(M, 12, 9.5, 3.8);
      add(M, "npc", 7, 7.5, { look: "mentor", label: "Наставник" });
      add(M, "place", 3.5, 4.4, { id: "codex", label: "Кодекс", c: "#5ee6d0" });
      add(M, "place", 15.5, 4.4, { id: "dojo", label: "Додзё", c: "#ff7aa8" });
      add(M, "npc", 14.5, 10, { look: "tester", id: "shop", label: "Кофе и апгрейды" });
      const crowd: [Room, string, number, number][] = [[M, "dev", 4, 10], [L, "po", 6.5, 8.4], [R, "sm", 9.5, 8.4]];
      if (this.cfg.done.includes(8)) crowd.push([R, "sponsor", 3, 11]);
      if (this.cfg.done.includes(10)) crowd.push([R, "finance", 16.5, 11]);
      if (this.cfg.done.includes(11)) crowd.push([M, "customer", 12, 11.4]);
      for (const [q, look, x, y] of crowd) add(q, "npc", x, y, { look, label: { dev: "Разработчик", po: "Product Owner", sm: "Scrum Master", sponsor: "Спонсор", finance: "Финансы", customer: "Заказчик" }[look] });
      return;
    }
    const ch = this.ch, ls = rooms.filter((q) => q.kind === "L"), per = ch.cards.length / Math.max(1, ls.length);
    for (const q of rooms) {
      if (q.kind === "S") { add(q, "npc", 9.5, 5.4, { look: ch.intro[0].who.split("-")[0] in LOOKS ? ch.intro[0].who.split("-")[0] : "mentor", label: "" }); q.cleared = true; }
      if (q.kind === "L") { const cs = ch.cards.slice(Math.round(q.ref * per), Math.round((q.ref + 1) * per)); cs.forEach((c, i) => add(q, "scroll", cs.length === 1 ? 9.5 : 4.5 + i * (10 / (cs.length - 1)), i % 2 ? 8.8 : 5, { id: c.id, label: c.title })); if (!cs.length) q.cleared = true; }
      if (q.kind === "Q") add(q, "guard", 9.5, 4.6, { label: "Страж ворот" });
      if (q.kind === "V") add(q, "chest", 9.5, 6);
      if (q.kind === "P") this.fillPuzzle(q, ch.puzzles[q.ref % ch.puzzles.length], add);
    }
  }
  private fillPuzzle(q: Room, p: Puzzle | undefined, add: (q: Room, k: Obj["k"], x: number, y: number, o?: Partial<Obj>) => Obj) {
    if (!p) { q.cleared = true; return; }
    this.pz.push({ p, at: 0, wrong: 0, room: q.i, solved: false });
    const grid = (n: number): [number, number][] => { const top = Math.ceil(n / 2), out: [number, number][] = []; for (let i = 0; i < n; i++) { const row = i < top ? 0 : 1, c = row ? n - top : top, k = row ? i - top : i; out.push([c === 1 ? 9.5 : 3 + k * (13 / (c - 1)), row ? 10.4 : 4.6]); } return out; };
    if (p.kind === "order") { const s = shuffle(grid(p.items.length)); p.items.forEach((x, i) => add(q, "pillar", s[i][0], s[i][1], { label: x, idx: i })); }
    if (p.kind === "set") { const all = shuffle([...p.right.map((x) => [x, 1] as const), ...p.wrong.map((x) => [x, 0] as const)]), s = grid(all.length); all.forEach(([x, ok], i) => add(q, "pillar", s[i][0], s[i][1], { label: x, idx: ok })); add(q, "lever", 9.5, 7.4, { label: "Проверить" }); }
    if (p.kind === "path") p.nodes.forEach((n) => add(q, "pillar", n.x, n.y, { label: n.id, id: n.id, decision: n.decision }));
    if (p.kind === "sort") {
      const n = p.bins.length; p.bins.forEach((b, i) => add(q, "bin", n === 1 ? 9.5 : 3.6 + i * (11.8 / (n - 1)), 3.4, { label: b.name, idx: i, w: n > 3 ? 56 : 66 }));
      const cr = shuffle(p.bins.flatMap((b, i) => b.items.map((x) => [x, i] as const))), top = Math.ceil(cr.length / 2);
      cr.forEach(([x, bin], i) => { const row = i < top ? 0 : 1, c = row ? cr.length - top : top, k = row ? i - top : i; add(q, "crate", c === 1 ? 9.5 : 3 + k * (13 / (c - 1)), row ? 11 : 7.8, { label: x, bin }); });
    }
  }
  private open(n: number) { return n === 12 ? this.cfg.finalOpen : n === 1 || this.cfg.done.includes(n - 1); }

  /* ── управление ── */
  private bind() {
    const on = <K extends keyof WindowEventMap>(k: K, f: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions) => { window.addEventListener(k, f, o); this.off.push(() => window.removeEventListener(k, f, o)); };
    on("keydown", (e) => {
      chip.unlock();
      if (this.paused || e.metaKey || e.ctrlKey || e.altKey) return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Tab"].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === "KeyJ" || e.code === "Space") this.held.attack = true;
      if (e.code === "KeyF" || e.code === "KeyL") this.held.shot = true;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyK") this.press("dash");
      if (e.code === "KeyE" || e.code === "Enter") this.press("act");
      if (e.code === "KeyQ") this.press("coffee");
    });
    on("keyup", (e) => { this.keys.delete(e.code); if (e.code === "KeyJ" || e.code === "Space") this.held.attack = false; if (e.code === "KeyF" || e.code === "KeyL") this.held.shot = false; });
    on("blur", () => this.release());
    on("resize", () => { this.resize(); this.snapCam(); });
    const md = (e: PointerEvent) => { chip.unlock(); if (e.pointerType !== "mouse" || this.paused) return; const b = this.cv.getBoundingClientRect(); this.mouse = { x: e.clientX - b.left, y: e.clientY - b.top }; if (e.button === 0) this.held.attack = true; if (e.button === 2) this.held.shot = true; };
    const mm = (e: PointerEvent) => { if (e.pointerType === "mouse" && this.mouse) { const b = this.cv.getBoundingClientRect(); this.mouse = { x: e.clientX - b.left, y: e.clientY - b.top }; } };
    const mu = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; if (e.button === 0) this.held.attack = false; if (e.button === 2) this.held.shot = false; this.mouse = null; };
    const cm = (e: Event) => e.preventDefault();
    this.cv.addEventListener("pointerdown", md); this.cv.addEventListener("contextmenu", cm);
    this.off.push(() => { this.cv.removeEventListener("pointerdown", md); this.cv.removeEventListener("contextmenu", cm); });
    on("pointermove", mm); on("pointerup", mu);
  }
  private release() { this.keys.clear(); this.held.attack = this.held.shot = false; this.touch.x = this.touch.y = 0; }
  stick(x: number, y: number) { this.touch.x = x; this.touch.y = y; }
  hold(k: "attack" | "shot", v: boolean) { this.held[k] = v; }
  press(k: "dash" | "act" | "coffee") {
    if (this.paused || this.dead) return;
    const p = this.p;
    if (k === "dash" && p.dashCd <= 0) { const [mx, my] = this.move(); const l = Math.hypot(mx, my); p.dx = l ? mx / l : p.fx; p.dy = l ? my / l : p.fy; p.dash = 0.17; p.dashCd = this.cfg.perks.dash ? 0.42 : 0.8; p.inv = Math.max(p.inv, 0.26); chip.play("dash"); this.burst(p.x, p.y + 6, 5, "#c9ccd6", 30); }
    if (k === "coffee" && this.coffee > 0 && p.hp < this.cfg.perks.maxHp) { this.coffee--; p.hp = Math.min(this.cfg.perks.maxHp, p.hp + 2); chip.play("heal"); this.float(p.x, p.y - 16, "+2", "#4ade80"); this.cfg.wallet(this.coins, this.coffee); }
    if (k === "act") this.interact();
  }
  private move(): [number, number] {
    const k = this.keys, h = (a: string, b: string) => (k.has(a) || k.has(b) ? 1 : 0);
    const x = h("KeyD", "ArrowRight") - h("KeyA", "ArrowLeft"), y = h("KeyS", "ArrowDown") - h("KeyW", "ArrowUp");
    return x || y ? [x, y] : [this.touch.x, this.touch.y];
  }

  /* ── жизнь цикла ── */
  setFont(f: string) { this.font = f; this.wrapC.clear(); }
  start() { this.last = performance.now(); const loop = (t: number) => { this.raf = requestAnimationFrame(loop); const dt = Math.min(0.034, (t - this.last) / 1000); this.last = t; this.frame(dt); }; this.raf = requestAnimationFrame(loop); chip.music(this.ch ? "d" + this.ch.n : "hub"); }
  destroy() { cancelAnimationFrame(this.raf); this.off.forEach((f) => f()); this.off = []; }
  setPaused(v: boolean) { this.paused = v; if (v) this.release(); }
  /** Окно открыто — мир стоит; done возвращает управление. */
  private ui(make: (done: (f?: () => void) => void) => UiEvent) { this.setPaused(true); this.cfg.emit(make((f) => { this.setPaused(false); f?.(); })); }
  say(lines: Line[], boss?: string, then?: () => void) { this.ui((d) => ({ t: "dialog", lines, boss, done: () => d(then) })); }
  sync(perks: Perks, coins: number, coffee: number, hoodie: string) { const more = perks.maxHp - this.cfg.perks.maxHp; this.cfg.perks = perks; this.coins = coins; this.coffee = coffee; if (more > 0) this.p.hp += more; if (hoodie !== this.cfg.hoodie) { this.cfg.hoodie = hoodie; this.hero = human({ ...LOOKS.hero, jacket: HOODIES.find((h) => h.id === hoodie)!.jacket }); } this.pushHud(); }

  resize() {
    const r = this.cv.getBoundingClientRect(); this.dpr = Math.min(3, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(r.width * this.dpr)), H = Math.max(1, Math.round(r.height * this.dpr));
    this.cv.width = W; this.cv.height = H;
    const small = Math.min(r.width, r.height) < 560;
    // телефон стоя: арена должна влезать по ширине целиком, иначе термины остаются за краем экрана
    this.scale = small && r.width < r.height ? Math.max(1, Math.round(W / 288)) : Math.max(1, Math.floor(Math.min(W / 300, H / (small ? 176 : 200))));
    this.vw = Math.ceil(W / this.scale); this.vh = Math.ceil(H / this.scale);
    [this.buf, this.b] = canvas(this.vw, this.vh); [this.lb, this.lg] = canvas(this.vw, this.vh);
  }

  private frame(dt: number) {
    if (!this.paused && !this.dead) {
      if (this.stop > 0) this.stop -= dt; else this.update(dt);
    } else if (this.dead) this.fxStep(dt);
    this.time += dt;
    this.render();
    this.pushHud();
  }

  private spawnAt(i: number) {
    const q = this.w.rooms[i], p = this.p;
    if (!this.ch) { p.x = this.rx(q, 9.5); p.y = this.ry(q, 9.5); return; }
    // у двери, через которую сюда пришли
    const d = this.w.doors.find((v) => v.b === i), a = d && this.w.rooms[d.a];
    p.x = this.rx(q, 9.5); p.y = this.ry(q, 8);
    if (a) { if (a.gx < q.gx) { p.x = this.rx(q, 2); p.y = this.ry(q, 7.5); } else if (a.gx > q.gx) { p.x = this.rx(q, 17); p.y = this.ry(q, 7.5); } else if (a.gy < q.gy) { p.x = this.rx(q, 9.5); p.y = this.ry(q, 3); } else { p.x = this.rx(q, 9.5); p.y = this.ry(q, 11); } }
  }
  private snapCam() { const [x, y] = this.camTo(); this.cam.x = x; this.cam.y = y; }
  private camTo(): [number, number] {
    const q = this.w.rooms[this.room], x0 = q.gx * RW * T, y0 = q.gy * RH * T, w = RW * T, h = RH * T;
    const f = (c: number, a: number, len: number, v: number) => (v >= len ? a + len / 2 - v / 2 : Math.max(a, Math.min(a + len - v, c - v / 2)));
    // на высоком экране сдвигаем вверх, чтобы кнопки не закрывали героя
    return [f(this.p.x, x0, w, this.vw), f(this.p.y, y0, h, this.vh) + (this.vh > h * 1.25 ? (this.vh - h) * 0.18 : 0)];
  }

  /* ── шаг мира ── */
  private update(dt: number) {
    const p = this.p; this.stats.time += dt;
    p.inv -= dt; p.dashCd -= dt; p.swCd -= dt; p.shotCd -= dt; this.flash -= dt;
    const [mx, my] = this.move(), l = Math.hypot(mx, my);
    if (p.dash > 0) { p.dash -= dt; this.slide(p, p.dx * 250 * dt, p.dy * 250 * dt, 5, 4); if (Math.random() < 0.6) this.bits.push({ x: p.x, y: p.y + 4, vx: 0, vy: 0, life: 0.2, max: 0.2, c: "#c9ccd6", s: 3, g: 0 }); }
    else if (l > 0.15) {
      const k = Math.min(1, l), sp = (p.carry ? 72 : 90) * (p.sw > 0 ? 0.6 : 1);
      p.fx = mx / l; p.fy = my / l;
      if (p.sw <= 0) p.dir = Math.abs(mx) > Math.abs(my) * 0.9 ? (mx > 0 ? "right" : "left") : my > 0 ? "down" : "up";
      this.slide(p, p.fx * sp * k * dt, p.fy * sp * k * dt, 5, 4);
      const was = Math.floor(p.walk); p.walk += dt * 8 * k; if (Math.floor(p.walk) !== was && Math.floor(p.walk) % 2) chip.play("step");
    } else p.walk = 0;
    if (this.held.attack && p.swCd <= 0 && !p.carry) this.swing();
    if (p.sw > 0) { p.sw -= dt; this.swingHits(); }
    if (this.held.shot && this.cfg.perks.ranged && p.shotCd <= 0 && !p.carry) this.blast();

    this.read = Math.max(0, this.read - dt); this.note.t -= dt; const slow = this.read > 0 ? dt * 0.16 : dt;
    this.enterRooms(); this.stepDuel(dt); this.stepFoes(slow); this.stepShots(slow); this.stepHaz(slow); this.stepBoss(slow); this.fxStep(dt);
    // двери
    this.w.doors.forEach((_, i) => { const want = this.locked(i) ? 1 : 0; this.doorK[i] += Math.sign(want - this.doorK[i]) * Math.min(Math.abs(want - this.doorK[i]), dt * 4); });
    // подобрать
    for (const d of this.drops) { d.t += dt; d.vx *= 0.9; d.vy *= 0.9; d.x += d.vx * dt; d.y += d.vy * dt; const q = Math.hypot(p.x - d.x, p.y - d.y); if (d.t > 0.35 && q < (this.cfg.perks.magnet ? 90 : 34)) { d.x += (p.x - d.x) / q * 150 * dt; d.y += (p.y - d.y) / q * 150 * dt; } if (d.t > 0.25 && q < 11) { d.t = -1; if (d.k === "coin") { this.gain(1); chip.play("coin"); } else { p.hp = Math.min(this.cfg.perks.maxHp, p.hp + 1); chip.play("heal"); } } }
    this.drops = this.drops.filter((d) => d.t >= 0);
    if (p.carry) { p.carry.x = p.x; p.carry.y = p.y; }
    this.act = this.nearest();
    const [cx, cy] = this.camTo(), k = 1 - Math.pow(0.0008, dt); this.cam.x += (cx - this.cam.x) * k; this.cam.y += (cy - this.cam.y) * k;
  }
  private fxStep(dt: number) {
    this.shake = Math.max(0, this.shake - dt * 14);
    for (const b of this.bits) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; b.vx *= 0.96; }
    this.bits = this.bits.filter((b) => b.life > 0); if (this.bits.length > 400) this.bits.splice(0, this.bits.length - 400);
    for (const f of this.floats) f.t += dt; this.floats = this.floats.filter((f) => f.t < 1.1);
  }
  private gain(n: number) { this.coins += n; this.stats.coins += n; this.cfg.wallet(this.coins, this.coffee); }
  private burst(x: number, y: number, n: number, c: string, v = 70) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = v * (0.3 + Math.random()); this.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.3 + Math.random() * 0.35, max: 0.6, c, s: Math.random() < 0.4 ? 3 : 2, g: 0 }); } }
  private float(x: number, y: number, s: string, c: string) { this.floats.push({ x, y, t: 0, s, c }); }

  /* ── столкновения ── */
  private wall(x: number, y: number): boolean {
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (tx < 0 || ty < 0 || tx >= this.w.cols || ty >= this.w.rows || this.w.solid[ty * this.w.cols + tx]) return true;
    return this.w.doors.some((d, i) => this.doorK[i] > 0.3 && x >= d.x + (d.vertical ? 0 : 10) && x < d.x + d.w - (d.vertical ? 0 : 10) && y >= d.y + (d.vertical ? 8 : 0) && y < d.y + d.h - (d.vertical ? 22 : 0));
  }
  private free(x: number, y: number, hw: number, hh: number) { return !this.wall(x - hw, y - hh) && !this.wall(x + hw, y - hh) && !this.wall(x - hw, y + hh) && !this.wall(x + hw, y + hh); }
  /** Точка опоры героя — ноги, на 6 пикселей ниже центра. */
  private slide(o: { x: number; y: number }, dx: number, dy: number, hw: number, hh: number) { if (this.free(o.x + dx, o.y + 6, hw, hh)) o.x += dx; if (this.free(o.x, o.y + 6 + dy, hw, hh)) o.y += dy; }
  private inside(q: Room, x: number, y: number, m = 0) { const x0 = (q.gx * RW + 1) * T, y0 = (q.gy * RH + 2) * T; return x > x0 + m && x < x0 + 18 * T - m && y > y0 + m && y < y0 + 11 * T - m; }

  /* ── комнаты ── */
  private locked(i: number) {
    const d = this.w.doors[i], A = this.w.rooms[d.a], B = this.w.rooms[d.b];
    if (this.fighting() && (d.a === this.room || d.b === this.room)) return true;
    return !A.cleared && !(B.cleared);
  }
  private fighting() { return !!this.duel || (!!this.boss && this.boss.state !== "dead" && this.boss.state !== "wait"); }
  private enterRooms() {
    const p = this.p, q = this.w.rooms.find((r) => this.inside(r, p.x, p.y + 6, 5));
    if (!q) return;
    if (q.i !== this.room) { this.room = q.i; this.shots = []; }
    if (!q.seen) {
      q.seen = true;
      if (q.kind === "F" && !q.cleared) { this.startDuel(q); chip.play("door"); }
      if (q.kind === "L" && this.ch!.n > 1 && !q.cleared) this.spawnFoes(q, 2);
      if (q.kind === "S") this.say(this.ch!.intro);
    }
    if (q.kind === "B" && !this.boss && !q.cleared) this.startBoss(q);
    if (this.duel?.room === q.i && !this.duel.queue.length && this.duel.gap <= 0) { this.duel = null; this.reward(q, 6); this.clear(q); }
    if (q.kind === "Q" && !q.cleared && this.objs.some((o) => o.k === "guard" && o.room === q.i && o.used) && !this.foes.some((f) => f.room === q.i)) this.clear(q);
  }
  /** Карточки, которые игрок уже прочитал: в этой вылазке или до продолжения. */
  private seenCards() {
    const ls = this.w.rooms.filter((r) => r.kind === "L"), per = this.ch!.cards.length / Math.max(1, ls.length);
    return new Set([...this.readCards, ...ls.filter((r) => r.cleared).flatMap((r) => this.ch!.cards.slice(Math.round(r.ref * per), Math.round((r.ref + 1) * per)).map((c) => c.id))]);
  }
  private startDuel(q: Room) {
    const n = this.ch!.n, seen = this.seenCards();
    const here = this.cfg.rankTerms(n === 12 ? TERMS.map((t) => t.id) : termsOfChapter(n).filter((t) => seen.has(t.card)).map((t) => t.id)), old = n === 12 ? [] : this.cfg.rankTerms(TERMS.filter((t) => t.ch < n).map((t) => t.id));
    // пять из этой главы и два из прошлых: старое держится, только если его вспоминать вперемешку с новым
    const queue = shuffle([...here.slice(0, old.length ? 5 : 7), ...old.slice(0, 2)]);
    this.duel = { room: q.i, queue, pool: [...here, ...old.slice(0, 12)], cur: "", miss: 0, gap: 0.4, total: queue.length };
    this.refill(q);
  }
  /** На арене всегда четыре разных термина, пока есть что спрашивать. */
  private refill(q: Room) {
    const d = this.duel!, on = new Set(this.foes.filter((f) => f.hp > 0).map((f) => f.term));
    for (const id of [...d.queue, ...shuffle(d.pool.filter((x) => !d.queue.includes(x)))]) { if (on.size >= 4) break; if (on.has(id)) continue; on.add(id); this.spawnFoes(q, 1, this.ch!.foes, id); }
  }
  private stepDuel(dt: number) {
    const d = this.duel; if (!d || d.cur || d.gap <= 0) return;
    d.gap -= dt; if (d.gap > 0) return;
    const alive = this.foes.filter((f) => f.hp > 0 && f.term && d.queue.includes(f.term)); if (!d.queue.length || !alive.length) return;
    d.cur = alive[Math.floor(Math.random() * alive.length)].term!; d.miss = 0; this.focus(termById(d.cur)!.def); chip.play("pick");
  }
  /** Мир замедляется, пока читаешь вопрос: иначе проверяется реакция, а не память. */
  private focus(text: string) { this.read = Math.min(4, 0.8 + text.length / 28) * [1.5, 1, 0.7][this.cfg.difficulty]; }
  private tell(id: string) { const t = termById(id)!; this.note = { s: `${t.en}: ${t.def[0].toLowerCase()}${t.def.slice(1)}`, t: 5 }; }
  private duelMiss(f: Foe, a: number) {
    const d = this.duel!; chip.play("bad"); this.burst(f.x, f.y, 6, "#ffffff", 60); f.vx = Math.cos(a) * 120; f.vy = Math.sin(a) * 120; if (!d.cur) return;
    if (!d.miss) { this.cfg.term(d.cur, false); this.stats.wrong++; } d.miss++; this.tell(f.term!); this.float(f.x, f.y - 14, "Не тот", "#ff9a9d");
    this.foes.forEach((x) => { x.rage = 2.5; }); this.shake = this.cfg.calm ? 0 : 3;
  }
  private duelKill() {
    const d = this.duel!; if (!d.miss) { this.cfg.term(d.cur, true); this.stats.right++; chip.play("ok"); }
    // после ошибки термин вернётся ещё раз в этом же бою, но не бесконечно
    d.queue = d.queue.filter((x) => x !== d.cur); if (d.miss && d.total < 11) { d.total++; d.queue.push(d.cur); }
    d.cur = ""; d.gap = 0.55;
    if (d.queue.length) this.refill(this.w.rooms[d.room]);
    else { d.gap = 0.01; this.foes.forEach((f) => { f.hp = 0; this.burst(f.x, f.y, 14, FOE_COLOR[f.k], 110); }); d.gap = 0; }
  }
  private spawnFoes(q: Room, n: number, kinds = this.ch!.foes, term?: string) {
    for (let i = 0; i < n; i++) {
      let x = 0, y = 0;
      for (let k = 0; k < 30; k++) { x = this.rx(q, 2 + Math.random() * 15); y = this.ry(q, 3 + Math.random() * 8); if (Math.hypot(x - this.p.x, y - this.p.y) > 70 && this.free(x, y, 7, 7)) break; }
      this.addFoe(kinds[Math.floor(Math.random() * kinds.length)], x, y, q.i, false, term);
    }
  }
  private addFoe(k: string, x: number, y: number, room: number, small = false, term?: string) {
    const hp = small ? 1 : term ? 2 + (this.cfg.difficulty === 2 ? 1 : 0) : FOE_STAT[k][0] + Math.floor((this.ch?.n ?? 1) / 5) + (this.cfg.difficulty === 2 ? 1 : 0);
    this.foes.push({ k, x, y, vx: 0, vy: 0, hp, max: hp, t: Math.random() * 3, st: 0, hurt: 0, room, small, born: 0.5, term }); this.burst(x, y, 8, FOE_COLOR[k], 40);
  }
  private reward(q: Room, n: number) { const x = this.rx(q, 9.5), y = this.ry(q, 7); for (let i = 0; i < n; i++) this.drop("coin", x, y); if (this.p.hp < this.cfg.perks.maxHp) this.drop("heart", x, y); }
  private drop(k: Drop["k"], x: number, y: number) { const a = Math.random() * 6.3; this.drops.push({ k, x, y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, t: 0 }); }
  private clear(q: Room) {
    q.cleared = true; chip.play("door"); this.float(this.p.x, this.p.y - 20, "Комната пройдена", this.theme);
    if (this.cfg.perks.regen) this.p.hp = Math.min(this.cfg.perks.maxHp, this.p.hp + 1);
    this.cfg.progress(this.w.rooms.filter((r) => r.cleared).map((r) => r.i));
  }

  /* ── бой ── */
  private aim(range: number): number | null {
    if (this.mouse) return Math.atan2(this.mouse.y * this.dpr / this.scale + this.cam.y - this.p.y, this.mouse.x * this.dpr / this.scale + this.cam.x - this.p.x);
    let best: number | null = null, d = range;
    const t: { x: number; y: number }[] = this.foes.filter((f) => f.room === this.room); if (this.boss && this.boss.state !== "dead") t.push({ x: this.boss.f.x, y: this.boss.f.y });
    for (const f of t) { const q = Math.hypot(f.x - this.p.x, f.y - this.p.y); if (q < d) { d = q; best = Math.atan2(f.y - this.p.y, f.x - this.p.x); } }
    return best;
  }
  private face(a: number) { const c = Math.cos(a), s = Math.sin(a); this.p.dir = Math.abs(c) > Math.abs(s) ? (c > 0 ? "right" : "left") : s > 0 ? "down" : "up"; }
  private swing() { const p = this.p; p.swA = this.aim(46) ?? Math.atan2(p.fy, p.fx); this.face(p.swA); p.sw = 0.16; p.swCd = 0.29; p.hitIds.clear(); p.struck = false; chip.play("swing"); }
  private swingHits() {
    const p = this.p, reach = 27;
    const hit = (x: number, y: number, r: number) => { const d = Math.hypot(x - p.x, y - p.y); if (d > reach + r) return false; let a = Math.atan2(y - p.y, x - p.x) - p.swA; a = Math.atan2(Math.sin(a), Math.cos(a)); return d < r + 7 || Math.abs(a) < 1.25; };
    const lab = this.duel && !p.struck ? this.foes.filter((f) => f.term && f.born <= 0 && hit(f.x, f.y, 7)) : [];
    if (lab.length) {
      // один взмах — один ответ: если верный попал под удар, соседей не засчитываем
      p.struck = true; const d2 = (f: Foe) => Math.hypot(f.x - p.x, f.y - p.y), ok = lab.find((f) => f.term === this.duel!.cur), f = ok ?? lab.sort((a, b) => d2(a) - d2(b))[0];
      if (ok) this.hurtFoe(ok, this.cfg.perks.dmg, p.swA, 90); else this.duelMiss(f, p.swA);
    }
    for (const f of this.foes) if (!f.term && !p.hitIds.has(f) && hit(f.x, f.y, 7)) { p.hitIds.add(f); this.hurtFoe(f, this.cfg.perks.dmg, p.swA, 150); }
    const b = this.boss; if (b && !p.hitIds.has(b) && hit(b.f.x, b.f.y, 27)) { p.hitIds.add(b); this.hurtBoss(this.cfg.perks.dmg, p.swA); }
    for (const s of this.shots) if (!s.mine && hit(s.x, s.y, 2)) { s.life = 0; this.burst(s.x, s.y, 3, s.c, 30); }
  }
  private blast() {
    const p = this.p, a = this.aim(190) ?? Math.atan2(p.fy, p.fx); this.face(a); p.shotCd = 0.42; chip.play("shoot");
    for (const d of this.cfg.perks.triple ? [-0.2, 0, 0.2] : [0]) this.shots.push({ x: p.x, y: p.y, vx: Math.cos(a + d) * 190, vy: Math.sin(a + d) * 190, r: 3, life: 1.1, mine: true, homing: 0, c: "#8be9fd" });
  }
  private hurtFoe(f: Foe, d: number, a: number, push: number) {
    if (f.born > 0) return;
    f.hp -= d; f.hurt = 0.14; if (f.k !== "turret") { f.vx = Math.cos(a) * push; f.vy = Math.sin(a) * push; }
    chip.play("hit"); this.stop = this.cfg.calm ? 0 : 0.03; this.burst(f.x, f.y, 5, FOE_COLOR[f.k]);
    if (f.hp > 0) return;
    if (f.term && this.duel) this.duelKill();
    this.stats.kills++; this.burst(f.x, f.y, 14, FOE_COLOR[f.k], 110); chip.play("crack");
    const n = (this.cfg.perks.magnet ? 2 : 1) * (Math.random() < 0.75 ? 1 : 2); for (let i = 0; i < n; i++) this.drop("coin", f.x, f.y);
    if (Math.random() < 0.13 && this.p.hp < this.cfg.perks.maxHp) this.drop("heart", f.x, f.y);
    if (f.k === "splitter" && !f.small && !f.term) { this.addFoe("splitter", f.x - 8, f.y, f.room, true); this.addFoe("splitter", f.x + 8, f.y, f.room, true); }
  }
  private hurt(a: number) {
    const p = this.p; if (p.inv > 0 || this.dead) return;
    p.hp -= this.cfg.difficulty === 0 ? 0.5 : 1; p.inv = 1.1; this.stats.hits++; chip.play("hurt"); this.shake = this.cfg.calm ? 0 : 5; this.stop = 0.05; this.flash = 0.12; this.burst(p.x, p.y, 10, "#ff5a5f");
    this.slide(p, Math.cos(a) * 9, Math.sin(a) * 9, 5, 4);
    if (p.hp <= 0) this.die();
  }
  private die() {
    this.dead = true; this.release(); if (this.p.carry) this.dropCarry(); chip.play("die"); this.burst(this.p.x, this.p.y, 40, "#c9ccd6", 130);
    window.setTimeout(() => this.cfg.emit({ t: "dead", done: () => this.respawn() }), 700);
  }
  private respawn() {
    const q = this.w.rooms[this.room]; this.dead = false; this.p.hp = this.cfg.perks.maxHp; this.p.inv = 1.5; this.shots = []; this.haz = []; this.foes = []; this.duel = null; this.read = 0; this.note.t = 0; this.drops = [];
    if (this.boss) { this.boss = null; this.objs = this.objs.filter((o) => o.k !== "core" && o.k !== "rune"); chip.music("d" + this.ch!.n); }
    if (!q.cleared && q.kind !== "Q" && q.kind !== "P") q.seen = q.kind === "L";
    // отступаем в предыдущую пройденную комнату
    const prev = q.cleared || q.i === 0 ? q.i : this.w.doors.find((d) => d.b === q.i)?.a ?? 0; this.room = prev; this.spawnAt(prev); this.snapCam(); this.setPaused(false);
  }

  private stepFoes(dt: number) {
    const p = this.p;
    for (const f of this.foes) {
      f.t += dt; f.hurt -= dt; if (f.born > 0) { f.born -= dt; continue; }
      const q = this.w.rooms[f.room], dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, near = this.room === f.room, sp = FOE_STAT[f.k][1] * (this.cfg.difficulty === 2 ? 1.2 : 1) * (f.small ? 1.5 : 1) * (f.term ? ((f.rage ?? 0) > 0 ? 1.25 : 0.72) : 1); if (f.rage) f.rage = Math.max(0, f.rage - dt);
      let mx = 0, my = 0; f.st -= dt;
      if (near && f.hurt <= 0) switch (f.k) {
        case "beetle": case "splitter": { const w = Math.sin(f.t * 3) * 0.6; mx = (ux - uy * w) * sp; my = (uy + ux * w) * sp; break; }
        case "moth": mx = (ux * 0.7 - uy * Math.sin(f.t * 5) * 1.3) * sp; my = (uy * 0.7 + ux * Math.sin(f.t * 5) * 1.3) * sp; break;
        case "slime": if (f.t % 1.2 > 0.75) { mx = ux * sp * 1.4; my = uy * sp * 1.4; } break;
        case "ghost": { const looks = p.fx * -ux + p.fy * -uy > 0.5; if (!looks) { mx = ux * sp * 1.25; my = uy * sp * 1.25; } else { mx = -uy * sp * 0.6; my = ux * sp * 0.6; } break; }
        case "wasp": if (f.st < -1.6) { f.st = 0.42; f.vx = 0; f.vy = 0; } else if (f.st > 0) { if (f.st - dt <= 0) { f.vx = ux * 240; f.vy = uy * 240; chip.play("dash"); } } else { mx = (ux * Math.sign(d - 60) + -uy * 0.8) * sp; my = (uy * Math.sign(d - 60) + ux * 0.8) * sp; } break;
        case "cube": mx = ux * sp; my = uy * sp; if (f.st < -2.2) { f.st = 0; chip.play("shoot"); for (let i = 0; i < 4; i++) this.foeShot(f, i * Math.PI / 2 + (Math.floor(f.t) % 2) * Math.PI / 4, 62); } break;
        case "turret": if (f.st < -1.9) { f.st = 0; chip.play("shoot"); this.foeShot(f, Math.atan2(dy, dx), 84); } break;
      }
      const nx = f.x + (mx + f.vx) * dt, ny = f.y + (my + f.vy) * dt; f.vx *= 0.88; f.vy *= 0.88;
      if (this.inside(q, nx, f.y, 5) && !this.wall(nx, f.y)) f.x = nx; if (this.inside(q, f.x, ny, 5) && !this.wall(f.x, ny)) f.y = ny;
      for (const o of this.foes) if (o !== f) { const ox = f.x - o.x, oy = f.y - o.y, od = Math.hypot(ox, oy); if (od > 0 && od < 13) { f.x += ox / od * 0.5; f.y += oy / od * 0.5; } }
      if (d < FOE_STAT[f.k][2] + 5 && p.dash <= 0) this.hurt(Math.atan2(dy, dx));
    }
    this.foes = this.foes.filter((f) => f.hp > 0);
  }
  private foeShot(f: Foe, a: number, v: number) { this.shots.push({ x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 3, life: 3.5, mine: false, homing: 0, c: FOE_COLOR[f.k] }); }
  private stepShots(dt: number) {
    const p = this.p;
    for (const s of this.shots) {
      s.life -= dt;
      if (s.homing) { const a = Math.atan2(s.vy, s.vx), w = Math.atan2(p.y - s.y, p.x - s.x); let d = w - a; d = Math.atan2(Math.sin(d), Math.cos(d)); const n = a + Math.max(-s.homing * dt, Math.min(s.homing * dt, d)), v = Math.hypot(s.vx, s.vy); s.vx = Math.cos(n) * v; s.vy = Math.sin(n) * v; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (this.wall(s.x, s.y)) { s.life = 0; this.burst(s.x, s.y, 2, s.c, 25); continue; }
      if (s.mine) {
        const f = this.foes.find((q) => Math.hypot(q.x - s.x, q.y - s.y) < 10 && q.born <= 0); if (f?.term && f.term !== this.duel?.cur) { s.life = 0; chip.play("ting"); this.burst(s.x, s.y, 3, "#ffffff", 40); continue; } if (f) { s.life = 0; this.hurtFoe(f, f.term ? 0.5 : 1, Math.atan2(s.vy, s.vx), 60); continue; }
        const b = this.boss; if (b && b.state !== "dead" && Math.hypot(b.f.x - s.x, b.f.y - s.y) < 27) { s.life = 0; this.hurtBoss(0.5, Math.atan2(s.vy, s.vx)); }
      } else if (Math.hypot(p.x - s.x, p.y + 1 - s.y) < s.r + 4) { if (p.dash > 0) continue; s.life = 0; this.hurt(Math.atan2(s.vy, s.vx)); }
    }
    this.shots = this.shots.filter((s) => s.life > 0);
  }
  private stepHaz(dt: number) {
    const p = this.p;
    for (const h of this.haz) {
      h.t += dt; const on = h.t > h.delay && h.t < h.delay + h.dur;
      if (h.k === "beam") { if (h.t > h.delay) h.a += h.spin * dt; if (this.boss) { h.x = this.boss.f.x; h.y = this.boss.f.y; } }
      if (h.k === "ring") h.r += h.w * dt;
      if (h.k === "mark" && on && !h.hit) { h.hit = true; chip.play("boom"); this.burst(h.x, h.y, 12, this.theme, 90); this.shake = Math.max(this.shake, this.cfg.calm ? 0 : 2); }
      if (h.k === "zone" && on && !h.hit) { h.hit = true; chip.play("boom"); }
      if (!on || p.dash > 0) continue;
      const py = p.y + 4;
      if (h.k === "mark" && Math.hypot(p.x - h.x, py - h.y) < h.r) this.hurt(Math.atan2(py - h.y, p.x - h.x));
      if (h.k === "zone" && p.x > h.x + 3 && p.x < h.x + h.w - 3 && py > h.y + 3 && py < h.y + h.h - 3) this.hurt(-Math.PI / 2);
      if (h.k === "beam") { const dx = p.x - h.x, dy = py - h.y, along = dx * Math.cos(h.a) + dy * Math.sin(h.a), off = Math.abs(-dx * Math.sin(h.a) + dy * Math.cos(h.a)); if (along > 8 && off < 6) this.hurt(h.a + Math.PI / 2 * Math.sign(h.spin)); }
      if (h.k === "ring" && Math.abs(Math.hypot(p.x - h.x, py - h.y) - h.r) < 5) this.hurt(Math.atan2(py - h.y, p.x - h.x));
    }
    this.haz = this.haz.filter((h) => h.t < h.delay + h.dur);
  }

  /* ── босс ── */
  private startBoss(q: Room) {
    const def = this.ch!.boss, x0 = (q.gx * RW + 1) * T + 4, y0 = (q.gy * RH + 2) * T + 4;
    const x = this.rx(q, 9.5), y = this.ry(q, 5);
    const f: Fight = {
      x, y, hx: x, hy: y, phase: 0, arena: { x0, y0, x1: x0 + 18 * T - 8, y1: y0 + 11 * T - 8 }, color: this.ch!.color, foes: 0, beamless: null,
      px: () => this.p.x, py: () => this.p.y, rnd: Math.random,
      shoot: (sx, sy, a, v, o) => this.shots.push({ x: sx, y: sy, vx: Math.cos(a) * v * this.pace(), vy: Math.sin(a) * v * this.pace(), r: o?.r ?? 3, life: o?.life ?? 5, mine: false, homing: o?.homing ?? 0, c: this.ch!.color === "#EDEDEF" ? "#c9ccff" : this.ch!.color }),
      mark: (mx, my, r, delay) => this.haz.push({ k: "mark", x: mx, y: my, r, w: 0, h: 0, a: 0, spin: 0, t: 0, delay, dur: 0.18 }),
      zone: (zx, zy, w, h, delay, dur) => this.haz.push({ k: "zone", x: zx, y: zy, r: 0, w, h, a: 0, spin: 0, t: 0, delay, dur }),
      beam: (a, spin, delay, dur) => this.haz.push({ k: "beam", x: f.x, y: f.y, r: 0, w: 0, h: 0, a, spin, t: 0, delay, dur }),
      ring: (v) => this.haz.push({ k: "ring", x: f.x, y: f.y, r: 12, w: v, h: 0, a: 0, spin: 0, t: 0, delay: 0.01, dur: 330 / v }),
      summon: (n) => this.spawnFoes(q, n, ["beetle"]), fx: (s) => chip.play(s), puff: (a, b) => this.burst(a, b, 8, this.ch!.color, 60),
    };
    this.boss = { f, room: q.i, hp: def.shields, seg: SEG, state: "wait", t: 0, st: 0, script: null, wait: 0.8, n: 0, order: 0, hurt: 0, core: 0, queue: this.bossQueue(), terms: this.bossTerms(), cur: "", miss: false, at: 0 };
    chip.music("boss" + this.ch!.n);
    // после поражения вступление не повторяем
    if (this.metBoss) { this.boss.state = "fight"; return; }
    this.metBoss = true;
    this.say(def.intro, def.key, () => { if (this.boss) this.boss.state = "fight"; });
  }
  private bossTerms() { const n = this.ch!.n, ids = this.cfg.rankTerms((n === 12 ? TERMS : termsOfChapter(n)).map((t) => t.id)); return n === 12 ? this.spread(ids, (i) => termById(i)!.ch) : ids; }
  /** Три фазы: термины → вопросы на понимание → испытание по теме босса. */
  private mode(): "term" | "quiz" | "trial" { const b = this.boss!, total = this.ch!.boss.shields, done = total - b.hp; return done < (total >= 10 ? 4 : 2) ? "term" : b.hp <= this.ch!.trials.length ? "trial" : "quiz"; }
  private trial() { return this.ch!.trials[this.ch!.trials.length - this.boss!.hp]; }
  private runes() { return this.objs.filter((o) => o.k === "rune"); }
  private offer(q: Room) {
    const b = this.boss!; if (this.objs.some((o) => o.k === "core" || o.k === "rune")) return;
    const m = this.mode(); if (m === "quiz") { this.addCore(q); return; }
    const put = (list: { label: string; id?: string; idx: number }[]) => {
      const n = list.length, top = n > 3 ? Math.ceil(n / 2) : 0; shuffle(list).forEach((o, i) => { const row = i < top ? 0 : 1, c = row ? n - top : top, k = row ? i - top : i, x = this.rx(q, c === 1 ? 9.5 : 3.2 + k * (12.6 / (c - 1))), y = this.ry(q, row ? 11.5 : 9); this.objs.push({ k: "rune", x, y, room: q.i, ...o }); this.burst(x, y, 8, "#ffffff", 40); });
      chip.play("pick");
    };
    if (m === "term") {
      if (!b.cur) { if (!b.terms.length) b.terms = this.bossTerms(); b.cur = b.terms.shift()!; b.miss = false; }
      put(termOptions(b.cur, 4).map((id) => ({ id, label: termById(id)!.en, idx: +(id === b.cur) }))); this.focus(termById(b.cur)!.def); return;
    }
    const t = this.trial(); b.at = 0; b.miss = false; put(t.kind === "order" ? t.items.map((label, idx) => ({ label, idx })) : [...t.right.map((label) => ({ label, idx: 1 })), ...t.wrong.map((label) => ({ label, idx: 0 }))]); this.focus(t.ask + t.ask);
  }
  private takeRune(o: Obj) {
    const b = this.boss!; if (b.state !== "fight" || o.on) return; const m = this.mode();
    const boom = () => { chip.play("bad"); this.burst(o.x, o.y, 20, "#ff5a5f", 120); this.hurt(Math.atan2(this.p.y - o.y, this.p.x - o.x)); this.shake = this.cfg.calm ? 0 : 5; };
    if (m === "term") {
      this.objs = this.objs.filter((x) => x.k !== "rune"); const ok = o.id === b.cur; if (!b.miss) { this.cfg.term(b.cur, ok); this.stats[ok ? "right" : "wrong"]++; }
      if (ok) { b.cur = ""; this.breakShield(); } else { b.miss = true; b.n = 0; this.tell(o.id!); boom(); } return;
    }
    const t = this.trial(), ok = t.kind === "order" ? o.idx === b.at : !!o.idx;
    if (!ok) {
      const need = t.kind === "order" ? t.items[b.at] : ""; if (!b.miss) this.stats.wrong++; b.miss = true; b.at = 0; this.runes().forEach((x) => { x.on = false; });
      this.note = { s: need ? `Сейчас нужно было «${need}». Собирай заново` : `«${o.label}» лишнее. Собирай заново`, t: 5 }; boom(); return;
    }
    o.on = true; b.at++; chip.play("ok"); this.burst(o.x, o.y, 12, "#4ade80", 70);
    if (b.at === (t.kind === "order" ? t.items.length : t.right.length)) { if (!b.miss) this.stats.right++; this.objs = this.objs.filter((x) => x.k !== "rune"); this.breakShield(); }
  }
  private breakShield() {
    const b = this.boss!; this.p.hp = Math.min(this.cfg.perks.maxHp, this.p.hp + 1); this.note.t = 0; this.read = 0;
    b.state = "stun"; b.st = 7.5; b.script = null; b.f.beamless = null; this.haz = []; this.shots = this.shots.filter((s) => s.mine); chip.play("crack"); this.shake = this.cfg.calm ? 0 : 6; this.burst(b.f.x, b.f.y, 40, "#ffffff", 150); this.float(b.f.x, b.f.y - 40, "Щит разбит! Бей!", "#4ade80");
  }
  private pace() { return [0.8, 1, 1.15][this.cfg.difficulty]; }
  private pool() { return this.ch!.n === 12 ? CHAPTERS.flatMap((c) => c.questions.map((q) => q.id)) : this.ch!.questions.map((q) => q.id); }
  /** Сначала то, чего в этой вылазке ещё не спрашивали, затем слабые места. */
  private bossQueue(): string[] {
    const all = this.cfg.rank(this.pool()), fresh = all.filter((i) => !this.usedQ.has(i));
    if (this.ch!.n !== 12) return [...fresh, ...all.filter((i) => this.usedQ.has(i))];
    return this.spread(fresh);
  }
  /** Финал: по кругу из всех глав. */
  private spread(ids: string[], of = chapterOfQuestion) { const by = new Map<number, string[]>(); ids.forEach((i) => { const n = of(i); by.set(n, [...(by.get(n) ?? []), i]); }); const g = shuffle([...by.values()]), out: string[] = []; for (let k = 0; out.length < ids.length; k++) for (const l of g) if (l[k]) out.push(l[k]); return out; }
  private stepBoss(dt: number) {
    const b = this.boss; if (!b || b.state === "wait" || b.state === "dead") return;
    const f = b.f, q = this.w.rooms[b.room], total = this.ch!.boss.shields; b.t += dt; b.hurt -= dt; f.foes = this.foes.length;
    f.phase = Math.min(2, Math.floor((1 - b.hp / total) * 3));
    if (b.state === "stun") {
      b.st -= dt; f.x += Math.sin(b.t * 40) * 0.2;
      if (b.st <= 0) { b.state = "fight"; b.wait = 0.6; b.n = 0; chip.play("ting"); this.float(f.x, f.y - 40, "Щит вернулся", "#ff9a9d"); }
      return;
    }
    if (!b.script) { f.x += (f.hx + Math.sin(b.t * 0.9) * 48 - f.x) * dt * 1.6; f.y += (f.hy + Math.sin(b.t * 1.7) * 9 - f.y) * dt * 1.6; }
    b.wait -= dt;
    while (b.wait <= 0) {
      if (!b.script) { const at = this.ch!.boss.attacks; b.script = ATTACK[at[b.order++ % at.length]](f); }
      const r = b.script.next();
      if (r.done) { b.script = null; b.n++; b.wait = 0.9 - f.phase * 0.15 + (this.runes().length ? 0.8 : 0); this.offer(q); } else b.wait += r.value;
    }
    if (Math.hypot(this.p.x - f.x, this.p.y - f.y) < 25 && this.p.dash <= 0) this.hurt(Math.atan2(this.p.y - f.y, this.p.x - f.x));
  }
  private addCore(q: Room) {
    let x = 0, y = 0; for (let k = 0; k < 40; k++) { x = this.rx(q, 2 + Math.random() * 15); y = this.ry(q, 6 + Math.random() * 5.5); if (this.free(x, y, 8, 8) && Math.hypot(x - this.boss!.f.x, y - this.boss!.f.y) > 60 && Math.hypot(x - this.p.x, y - this.p.y) > 40) break; }
    this.objs.push({ k: "core", x, y, room: q.i, label: "Ядро знания" }); chip.play("pick"); this.burst(x, y, 12, "#ffffff", 50);
  }
  private takeCore(o: Obj) {
    const b = this.boss!; if (b.state !== "fight") return;
    this.objs = this.objs.filter((x) => x !== o);
    if (!b.queue.length) b.queue = shuffle(this.pool());
    const id = b.queue.shift()!; this.usedQ.add(id); this.quizOpen = true;
    this.ui((d) => ({ t: "quiz", ids: [id], title: this.ch!.boss.name, boss: true, hint: this.cfg.perks.hint && !this.hintUsed, done: (wrong, used) => d(() => {
      this.quizOpen = false; if (used) this.hintUsed = true; if (!this.boss) return;
      this.p.inv = Math.max(this.p.inv, 0.9);
      if (wrong) { this.stats.wrong++; b.queue.splice(Math.min(2, b.queue.length), 0, id); b.n = 0; this.float(b.f.x, b.f.y - 40, "Щит держится", "#ff9a9d"); return; }
      this.stats.right++; this.breakShield();
    }) }));
  }
  private hurtBoss(d: number, a: number) {
    const b = this.boss!; if (b.state === "dead" || b.state === "wait") return;
    if (b.state !== "stun") { chip.play("ting"); this.burst(b.f.x - Math.cos(a) * 26, b.f.y - Math.sin(a) * 26, 4, "#ffffff", 50); if (Math.random() < 0.25) this.float(b.f.x, b.f.y - 40, "Щит! Нужен ответ", "#a1a1aa"); return; }
    b.seg -= d; b.hurt = 0.1; chip.play("hit"); this.burst(b.f.x, b.f.y, 7, this.ch!.color, 100); this.shake = Math.max(this.shake, this.cfg.calm ? 0 : 2);
    if (b.seg > 0) return;
    b.hp--; b.seg = SEG; this.burst(b.f.x, b.f.y, 30, this.ch!.color, 160); chip.play("boom");
    if (b.hp > 0) { b.state = "fight"; b.wait = 1; b.n = 0; b.order = 0; const m = this.mode(), first = this.ch!.boss.shields - b.hp; if (first === (this.ch!.boss.shields >= 10 ? 4 : 2) || b.hp === this.ch!.trials.length) { this.float(this.p.x, this.p.y - 26, PHASE[m] + "!", "#ffd166"); chip.play("door"); } return; }
    b.state = "dead"; this.foes = []; this.shots = []; this.haz = []; this.objs = this.objs.filter((o) => o.k !== "core" && o.k !== "rune"); this.shake = this.cfg.calm ? 0 : 10; chip.stop();
    for (let i = 0; i < 8; i++) window.setTimeout(() => { this.burst(b.f.x + (Math.random() - 0.5) * 60, b.f.y + (Math.random() - 0.5) * 60, 24, i % 2 ? "#ffffff" : this.ch!.color, 150); chip.play("boom"); }, i * 170);
    window.setTimeout(() => { chip.play("win"); this.say(this.ch!.boss.outro, this.ch!.boss.key, () => { this.w.rooms[b.room].cleared = true; this.setPaused(true); this.cfg.emit({ t: "win", stats: this.stats }); }); }, 1700);
  }

  /* ── взаимодействие ── */
  private nearest(): Obj | null {
    const p = this.p; if (p.carry) { const b = this.objs.find((o) => o.k === "bin" && o.room === this.room && Math.abs(o.x - p.x) < o.w! / 2 + 4 && Math.abs(o.y - p.y) < 30); return b ?? p.carry; }
    let best: Obj | null = null, d = 23;
    for (const o of this.objs) { if (o.room !== this.room || o.k === "bin" || (o.used && o.k !== "portal") || (o.k === "rune" && o.on)) continue; const q = Math.hypot(o.x - p.x, o.y - p.y - 2); if (q < d) { d = q; best = o; } }
    return best;
  }
  private actName(o: Obj | null): string {
    if (!o) return ""; const p = this.p; if (p.carry) return o.k === "bin" ? "Положить" : "Поставить";
    const z = this.pz.find((x) => x.room === o.room);
    return { scroll: "Читать", guard: "Ответить стражу", chest: "Открыть", pillar: z?.solved ? "" : z?.p.kind === "set" ? "Переключить" : "Активировать", crate: "Взять", lever: "Дёрнуть рычаг", npc: o.id === "shop" ? "Магазин" : "Говорить", portal: o.on ? "Войти" : "Закрыто", core: "Взять ядро", rune: "Взять руну", place: "Открыть", bin: "", exit: "Выйти" }[o.k];
  }
  private interact() {
    const o = this.nearest(), p = this.p; if (!o) return;
    if (p.carry) { this.place(o); return; }
    switch (o.k) {
      case "scroll": chip.play("read"); this.ui((d) => ({ t: "card", id: o.id!, done: () => d(() => { o.used = true; this.readCards.add(o.id!); this.burst(o.x, o.y, 16, "#f4e6c0", 60); const q = this.w.rooms[o.room]; if (!this.objs.some((x) => x.k === "scroll" && x.room === o.room && !x.used)) this.clear(q); }) })); break;
      case "guard": this.guard(o); break;
      case "chest": { o.used = true; chip.play("win"); const n = 12 + this.ch!.n; for (let i = 0; i < n; i++) this.drop("coin", o.x, o.y + 8); this.p.hp = this.cfg.perks.maxHp; if (this.coffee < this.cfg.perks.maxCoffee) { this.coffee++; this.float(o.x, o.y - 14, "Кофе +1", "#ffd166"); } this.cfg.wallet(this.coins, this.coffee); this.w.rooms[o.room].cleared = true; this.cfg.progress(this.w.rooms.filter((r) => r.cleared).map((r) => r.i)); break; }
      case "npc":
        if (o.id === "shop") { this.ui((d) => ({ t: "place", place: "shop", done: () => d() })); break; }
        if (this.ch) { this.say(this.ch.intro); break; }
        if (o.look === "mentor") { this.say(this.mentorLines()); break; }
        { const l = NPC_LINES[o.look!]; this.say(l[Math.floor(Math.random() * l.length)]); } break;
      case "place": this.ui((d) => ({ t: "place", place: o.id as "dojo" | "codex", done: () => d() })); break;
      case "portal": if (!o.on) { chip.play("bad"); this.say([{ who: "mentor", text: o.n === 12 ? "В прод рано. Нужно пройти все одиннадцать глав и освоить хотя бы 80% вопросов и терминов. Додзё справа от меня, там добьёшь слабые места." : `Сначала глава ${o.n! - 1}. Выход одной фазы — вход следующей.` }]); break; } chip.play("door"); this.ui((d) => ({ t: "portal", n: o.n!, done: () => d() })); break;
      case "core": this.takeCore(o); break;
      case "rune": this.takeRune(o); break;
      case "crate": p.carry = o; chip.play("pick"); break;
      case "pillar": this.pillar(o); break;
      case "lever": this.lever(o); break;
    }
  }
  private mentorLines(): Line[] {
    const n = this.cfg.done.filter((x) => x < 12).length;
    if (this.cfg.done.includes(12)) return [{ who: "mentor-cheer", text: "Прод стоит, отчёт подписан. Загляни в кодекс: если какая-то карточка не горит, она ещё не твоя." }];
    if (n === 11) return [{ who: "mentor", text: this.cfg.finalOpen ? "Портал в прод открыт. Он за моей спиной. Свитков там не будет." : "Все боссы побеждены, но в прод рано: освой в додзё 80% вопросов и терминов." }];
    if (n === 0) return [{ who: "mentor", text: "Слева порталы первой лекции, справа второй. Начни с первого слева. В каждом свитки, головоломка, страж и босс." }];
    return [{ who: n < 6 ? "mentor" : "mentor-think", text: `Пройдено глав: ${n} из 11. Следующий портал ${n < 6 ? "слева" : "справа"}. Ошибки не страшны: вопрос вернётся, пока не ответишь.` }];
  }
  private guard(o: Obj) {
    const seen = this.seenCards();
    const fin = this.ch!.n === 12, base = fin ? this.spread(this.cfg.rank(this.pool())) : this.cfg.rank(this.ch!.questions.filter((q) => seen.has(q.card)).map((q) => q.id)).filter((i) => !this.usedQ.has(i));
    const ids = (fin ? base.filter((i) => !this.usedQ.has(i)) : base).slice(0, fin ? 6 : 5); ids.forEach((i) => this.usedQ.add(i));
    if (!ids.length) { o.used = true; return; }
    this.ui((d) => ({ t: "quiz", ids, title: "Страж ворот", boss: false, hint: false, done: (wrong) => d(() => {
      o.used = true; this.stats.right += ids.length; this.stats.wrong += wrong; this.burst(o.x, o.y, 24, this.theme, 90);
      if (wrong) { this.float(o.x, o.y - 20, `Ошибок: ${wrong}. Лови баги`, "#ff9a9d"); this.spawnFoes(this.w.rooms[o.room], Math.min(4, wrong)); } else this.reward(this.w.rooms[o.room], 6);
    }) }));
  }
  private dropCarry() { const c = this.p.carry!; c.x = this.p.x; c.y = this.p.y + 6; this.p.carry = null; }
  private place(o: Obj) {
    const p = this.p, c = p.carry!; if (o.k !== "bin") { this.dropCarry(); chip.play("pick"); return; }
    const z = this.pz.find((x) => x.room === c.room)!; p.carry = null;
    if (c.bin === o.idx) { const k = this.objs.filter((x) => x.k === "crate" && x.used && x.room === c.room && x.bin === c.bin).length; c.used = true; c.x = o.x - 14 + (k % 3) * 14; c.y = o.y + 3 + Math.floor(k / 3) * 7; chip.play("ok"); this.burst(o.x, o.y, 10, "#4ade80", 60); if (!this.objs.some((x) => x.k === "crate" && x.room === c.room && !x.used)) this.solve(z); }
    else { c.x = c.ox!; c.y = c.oy!; this.float(o.x, o.y - 12, "Не сюда", "#ff9a9d"); this.miss(z); }
  }
  private pillar(o: Obj) {
    const z = this.pz.find((x) => x.room === o.room)!; if (z.solved) return; const p = z.p;
    if (p.kind === "set") { o.on = !o.on; chip.play("pick"); return; }
    if (p.kind === "order") { if (o.on) return; if (o.idx === z.at) { o.on = true; z.at++; chip.play("ok"); this.burst(o.x, o.y, 10, "#4ade80", 60); if (z.at === p.items.length) this.solve(z); } else { this.objs.forEach((x) => { if (x.k === "pillar" && x.room === o.room) x.on = false; }); z.at = 0; this.float(o.x, o.y - 14, "Порядок сбит", "#ff9a9d"); this.miss(z); } return; }
    if (p.kind === "path") {
      if (o.id === p.path[z.at]) { this.objs.forEach((x) => { if (x.k === "pillar" && x.room === o.room) x.n = undefined; }); o.on = true; o.n = 1; z.at++; chip.play("ok"); if (z.at === p.path.length) this.solve(z); }
      else if (z.at && o.id === p.path[z.at - 1]) return;
      else { this.objs.forEach((x) => { if (x.k === "pillar" && x.room === o.room) { x.on = false; x.n = undefined; } }); z.at = 0; this.float(o.x, o.y - 14, "Программа туда не пойдёт", "#ff9a9d"); this.miss(z); }
    }
  }
  private lever(o: Obj) {
    const z = this.pz.find((x) => x.room === o.room)!, ps = this.objs.filter((x) => x.k === "pillar" && x.room === o.room), need = ps.filter((x) => x.idx).length, ok = ps.filter((x) => x.idx && x.on).length, extra = ps.filter((x) => !x.idx && x.on).length;
    if (ok === need && !extra) { this.solve(z); return; }
    this.float(o.x, o.y - 16, `Верно ${ok} из ${need}${extra ? `, лишних ${extra}` : ""}`, "#ffb86b"); this.miss(z);
  }
  private miss(z: Game["pz"][number]) { z.wrong++; chip.play("bad"); this.shake = this.cfg.calm ? 0 : 3; if (this.foes.length < 4 && z.wrong % 2 === 1) this.spawnFoes(this.w.rooms[z.room], 1); }
  private solve(z: Game["pz"][number]) {
    z.solved = true; this.foes = this.foes.filter((f) => f.room !== z.room); this.cfg.puzzle(z.p.id, z.wrong === 0); chip.play("win"); const q = this.w.rooms[z.room];
    window.setTimeout(() => this.ui((d) => ({ t: "solved", title: z.p.title, why: z.p.why, card: z.p.card, clean: z.wrong === 0, done: () => d(() => { this.reward(q, z.wrong ? 4 : 8); this.clear(q); }) })), 450);
  }

  /* ── HUD ── */
  private goal(): string {
    if (!this.ch) { const n = this.cfg.due(); return n >= 6 ? `Пора повторить термины: ${n}. Додзё справа` : ""; } const q = this.w.rooms[this.room], z = this.pz.find((x) => x.room === q.i);
    if (q.cleared) return q.kind === "V" ? "Тайник" : "Иди к следующей двери";
    if (q.kind === "L") { const l = this.objs.filter((o) => o.k === "scroll" && o.room === q.i); return `Свитки: ${l.filter((o) => o.used).length} из ${l.length}`; }
    if (q.kind === "P" && z) return z.p.ask + (z.p.kind === "path" ? ` · ${z.p.path.slice(0, z.at).join("-") || "S…"}` : "");
    if (q.kind === "Q") return "Поговори со стражем ворот"; if (q.kind === "F") return this.duel ? `Бей того, о ком речь · осталось ${this.duel.queue.length}` : ""; if (q.kind === "V") return "Открой сундук";
    if (q.kind === "B") return !this.boss ? "" : this.boss.state === "stun" ? "Бей, пока щит разбит!" : this.objs.some((o) => o.k === "core") ? "Возьми ядро знания" : this.runes().length ? (this.mode() === "term" ? "Возьми руну с этим термином" : this.trial().kind === "order" ? "Бери руны по порядку" : `Бери только верные · ${this.boss.at} из ${(this.trial() as { right: string[] }).right.length}`) : "Уклоняйся";
    return "";
  }
  private prompt(): string {
    if (this.duel?.room === this.room && this.duel.cur) return termById(this.duel.cur)!.def;
    if (this.boss?.state === "fight" && this.runes().length) return this.mode() === "term" ? termById(this.boss.cur)!.def : this.trial().ask;
    return "";
  }
  private makeHud(): Hud {
    const b = this.boss;
    return { hp: this.p.hp, maxHp: this.cfg.perks.maxHp, coffee: this.coffee, coins: this.coins, ranged: this.cfg.perks.ranged, act: this.paused ? "" : this.actName(this.act), goal: this.goal(), prompt: this.prompt(), note: this.note.t > 0 ? this.note.s : "", focus: this.read > 0,
      boss: b && b.state !== "dead" ? { name: this.ch!.boss.name, title: b.state === "wait" ? this.ch!.boss.title : PHASE[this.mode()], left: b.hp, total: this.ch!.boss.shields, stun: b.state === "stun", seg: Math.ceil(b.seg) } : null,
      map: this.w.rooms.map((r) => ({ gx: r.gx, gy: r.gy, kind: r.kind, seen: r.seen || r.cleared, cleared: r.cleared, cur: r.i === this.room })) };
  }
  private pushHud() { const h = this.makeHud(), k = JSON.stringify(h); if (k === this.hudKey) return; this.hudKey = k; this.hud = h; this.cfg.hud(h); }

  /* ── отрисовка ── */
  private spr(s: HTMLCanvasElement, x: number, y: number, flip = false) { const g = this.b; if (!flip) { g.drawImage(s, Math.round(x), Math.round(y)); return; } g.save(); g.translate(Math.round(x) + s.width, Math.round(y)); g.scale(-1, 1); g.drawImage(s, 0, 0); g.restore(); }
  private label(x: number, y: number, s: string, c = "#EDEDEF", z = 1, w = 84, bg?: string, key?: boolean) { this.labels.push({ x, y, s, c, z, w, bg, key }); }
  private render() {
    const g = this.b, t = this.time, sh = this.shake > 0 ? [(Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake] : [0, 0];
    const ox = Math.round(this.cam.x + sh[0]), oy = Math.round(this.cam.y + sh[1]), W = this.vw, H = this.vh;
    this.labels = [];
    box(g, 0, 0, W, H, "#08080d"); g.drawImage(this.w.img, -ox, -oy);
    this.w.doors.forEach((d, i) => drawDoor(g, d, ox, oy, this.doorK[i], this.theme, t));
    this.decals(g, ox, oy, t);
    const vis = (x: number, y: number, m = 50) => x > ox - m && x < ox + W + m && y > oy - m && y < oy + H + m;
    const q: { y: number; d: () => void }[] = [];
    for (const o of this.objs) if (vis(o.x, o.y) && o !== this.p.carry && o.k !== "bin" && o.k !== "pillar") q.push({ y: o.y + (o.used && o.k === "crate" ? 20 : 0), d: () => this.drawObj(g, o, ox, oy, t) });
    for (const o of this.drops) q.push({ y: o.y, d: () => { const s = art(o.k); ell(g, o.x - ox, o.y - oy + 5, 3, 1, "rgba(0,0,0,.3)"); this.spr(s.img, o.x - ox - 3, o.y - oy - 4 + Math.sin(t * 6 + o.x) * 1.5); } });
    for (const f of this.foes) if (vis(f.x, f.y)) q.push({ y: f.y, d: () => this.drawFoe(g, f, ox, oy) });
    if (this.boss && (this.boss.state !== "dead" || Math.sin(t * 40) > 0)) q.push({ y: this.boss.f.y + 24, d: () => this.drawBoss(g, ox, oy, t) });
    if (!this.dead) q.push({ y: this.p.y + 4, d: () => this.drawHero(g, ox, oy) });
    q.sort((a, b) => a.y - b.y).forEach((x) => x.d());
    this.lights(ox, oy, t);
    // яркое поверх темноты
    for (const h of this.haz) this.drawHaz(g, h, ox, oy, t);
    for (const s of this.shots) { ell(g, s.x - ox, s.y - oy, s.r + 1.5, s.r + 1.5, dark(s.c, 0.35)); ell(g, s.x - ox, s.y - oy, s.r, s.r, s.c); ell(g, s.x - ox, s.y - oy, s.r * 0.5, s.r * 0.5, "#ffffff"); }
    for (const b of this.bits) box(g, b.x - ox, b.y - oy, b.life / b.max > 0.4 ? b.s : 1, b.life / b.max > 0.4 ? b.s : 1, b.c);
    if (this.read > 0) box(g, 0, 0, W, H, `rgba(60,80,190,${Math.min(0.13, this.read * 0.2)})`);
    if (this.flash > 0) box(g, 0, 0, W, H, "rgba(255,60,70,.28)");
    const G = this.g; G.imageSmoothingEnabled = false; G.drawImage(this.buf, 0, 0, W * this.scale, H * this.scale);
    this.text(ox, oy);
  }
  /** Напольная часть головоломок: рёбра графа, корзины, плиты. */
  private decals(g: Ctx, ox: number, oy: number, t: number) {
    for (const z of this.pz) if (z.p.kind === "path") {
      const at = (id: string) => this.objs.find((o) => o.k === "pillar" && o.room === z.room && o.id === id);
      for (const [a, b, l] of z.p.edges) { const A = at(a), B = at(b); if (!A || !B) continue; const an = Math.atan2(B.y - A.y, B.x - A.x), x0 = A.x + Math.cos(an) * 10 - ox, y0 = A.y + Math.sin(an) * 10 - oy, x1 = B.x - Math.cos(an) * 11 - ox, y1 = B.y - Math.sin(an) * 11 - oy; line(g, x0, y0, x1, y1, "#9a9ab0", 1); for (const s of [2.6, -2.6]) line(g, x1, y1, x1 + Math.cos(an + s) * 5, y1 + Math.sin(an + s) * 5, "#dcdce8", 1); if (l && this.room === z.room) this.label((A.x + B.x) / 2 + (Math.abs(Math.cos(an)) < 0.4 ? 6 : 0), (A.y + B.y) / 2 - 5, l, "#FFD166", 0.85, 20); }
    }
    for (const o of this.objs) {
      if (o.k === "bin") { const w = o.w!, x = o.x - ox - w / 2, y = o.y - oy - 11, near = this.act === o; box(g, x, y, w, 24, near ? rgba(this.theme, 0.4) : "rgba(10,10,18,.5)"); for (let i = 0; i < w; i += 6) { box(g, x + i, y, 3, 1, this.theme); box(g, x + i, y + 23, 3, 1, this.theme); } box(g, x, y, 1, 24, this.theme); box(g, x + w - 1, y, 1, 24, this.theme); if (o.room === this.room) this.label(o.x, o.y - 21, o.label!, "#ffffff", 1.05, w + 6, rgba("#0b0b12", 0.8)); }
      if (o.k === "pillar") {
        const z = this.pz.find((p) => p.room === o.room)!, path = z.p.kind === "path", c = o.on ? (path && !o.n ? mix("#4ade80", "#3a3a4a", 0.45) : "#4ade80") : path && o.decision ? "#ffb86b" : "#8b8ba0", x = o.x - ox, y = o.y - oy;
        const tip = z.wrong > 2 && !z.solved && (z.p.kind === "order" ? o.idx === z.at : z.p.kind === "path" && o.id === z.p.path[z.at]) && Math.sin(t * 7) > 0;
        ell(g, x, y + 2, 10, 7, "#12121b"); ell(g, x, y, 10, 7, tip ? "#ffffff" : c); ell(g, x, y - 1, 7, 4.5, dark(c, 0.55)); if (!path) { const s = o.on ? Math.sin(t * 4 + o.x) * 1.5 - 5 : -2; slab(g, x - 3, y - 6 + s, 6, 7, o.on ? "#b6ffd0" : lite(c, 0.2)); }
        if (o.room === this.room) path ? this.label(o.x, o.y - 5, o.label!, "#ffffff", 1.1, 30) : this.label(o.x, o.y - 25, o.label!, o.on ? "#9dffbf" : "#ffffff", 0.95, 80, rgba("#0b0b12", 0.78));
      }
    }
  }
  private drawObj(g: Ctx, o: Obj, ox: number, oy: number, t: number) {
    const x = o.x - ox, y = o.y - oy, here = o.room === this.room, near = this.act === o;
    switch (o.k) {
      case "scroll": { slab(g, x - 7, y + 3, 14, 8, "#5a5f7d"); slab(g, x - 9, y + 9, 18, 4, "#474b66"); if (!o.used) { this.spr(art("scroll").img, x - 5, y - 11 + Math.sin(t * 3 + o.x) * 2); if (here) this.label(o.x, o.y - 25, o.label!, "#F4E6C0", 0.95, 92, rgba("#0b0b12", 0.78)); } break; }
      case "guard": if (!o.used) { const b = Math.sin(t * 2) * 2; ell(g, x, y + 16, 12, 3, "rgba(0,0,0,.4)"); slab(g, x - 11, y - 8 + b, 22, 20, dark(this.theme, 0.45)); slab(g, x - 8, y - 20 + b, 16, 14, mix(this.theme, "#8a8a9a", 0.4)); box(g, x - 5, y - 15 + b, 10, 4, "#0b0b12"); box(g, x - 4 + Math.round(Math.sin(t) * 2), y - 14 + b, 2, 2, "#fff"); box(g, x + 2 + Math.round(Math.sin(t) * 2), y - 14 + b, 2, 2, "#fff"); box(g, x - 2, y - 2 + b, 4, 6, "#ffd166"); if (here) this.label(o.x, o.y - 34, "?", "#FFD166", 1.7, 40); } break;
      case "chest": { ell(g, x, y + 8, 9, 3, "rgba(0,0,0,.35)"); this.spr(art(o.used ? "chestOpen" : "chest").img, x - 7, y); break; }
      case "crate": { slab(g, x - 7, y - 7, 14, 13, o.used ? "#5f8f6a" : "#a9713f"); line(g, x - 5, y - 4, x + 4, y + 3, o.used ? "#3f6d4c" : "#7a4d28"); line(g, x + 4, y - 4, x - 5, y + 3, o.used ? "#3f6d4c" : "#7a4d28"); if (here && !o.used) this.label(o.x, o.y - 19, o.label!, near ? "#FFD166" : "#ffffff", 0.88, 74, rgba("#0b0b12", 0.78)); break; }
      case "lever": { slab(g, x - 8, y + 2, 16, 7, "#4a4d63"); line(g, x, y + 3, x + (near ? 5 : -5), y - 9, "#c9ccd6", 2); ball(g, x + (near ? 5 : -5), y - 10, 3, "#ff5a5f"); if (here) this.label(o.x, o.y - 22, o.label!, "#FFB86B", 0.9, 80); break; }
      case "npc": { const k = o.look!; if (!this.npcs.has(k)) this.npcs.set(k, human(LOOKS[k] ?? LOOKS.mentor)); const h = this.npcs.get(k)!, dx = this.p.x - o.x, dy = this.p.y - o.y, d: Dir = Math.hypot(dx, dy) < 60 ? (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up") : "down"; ell(g, x, y + 10, 6, 2, "rgba(0,0,0,.35)"); this.spr(h[d][0].img, x - 8, y - 11 + (Math.sin(t * 2.4 + o.x) > 0.6 ? 1 : 0)); if (o.id === "shop") this.spr(art("coffee").img, x + 8, y - 4); if (here && o.label) this.label(o.x, o.y - 23, o.label, "#D4D4D8", 0.85, 110); break; }
      case "portal": {
        const c = o.on ? o.c! : "#4a4d63"; ell(g, x, y + 13, 16, 4, "rgba(0,0,0,.4)");
        for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 9; slab(g, x + Math.cos(a) * 15 - 3, y + 2 + Math.sin(a) * 18 - 3, 6, 6, "#5b6080"); } slab(g, x - 18, y + 2, 6, 12, "#5b6080"); slab(g, x + 12, y + 2, 6, 12, "#5b6080");
        ell(g, x, y, 12, 14, dark(c, 0.6)); if (o.on) for (let i = 0; i < 4; i++) { const k = (t * 0.6 + i / 4) % 1; ell(g, x + Math.sin(t * 3 + i * 1.6) * 3 * (1 - k), y, 11 * (1 - k), 13 * (1 - k), i % 2 ? c : mix(c, "#0b0b12", 0.45)); } else { slab(g, x - 5, y - 2, 10, 9, "#8b8ba0"); box(g, x - 3, y - 6, 1, 4, "#8b8ba0"); box(g, x + 2, y - 6, 1, 4, "#8b8ba0"); box(g, x - 3, y - 6, 6, 1, "#8b8ba0"); }
        if (o.used) { ball(g, x + 14, y - 14, 5, "#4ade80"); line(g, x + 12, y - 14, x + 14, y - 12, "#0b2a17"); line(g, x + 14, y - 12, x + 17, y - 16, "#0b2a17"); }
        if (here) this.label(o.x, o.y + 25, o.label!, o.on ? "#ffffff" : "#8B8B93", 0.95, 96); break;
      }
      case "place": { const dj = o.id === "dojo"; if (dj) { slab(g, x - 14, y - 12, 28, 4, "#c93f4c"); slab(g, x - 11, y - 6, 22, 3, "#a83240"); slab(g, x - 10, y - 10, 4, 24, "#c93f4c"); slab(g, x + 6, y - 10, 4, 24, "#c93f4c"); } else { slab(g, x - 14, y - 16, 28, 30, "#6b4a31"); for (let k = 0; k < 3; k++) { box(g, x - 11, y - 13 + k * 9, 22, 7, "#2a1c12"); for (let i = 0; i < 8; i++) box(g, x - 10 + i * 2.7, y - 12 + k * 9 + (i * 3 + k) % 2, 2, 6, ["#ff8a8d", "#8fa3ff", "#ffd166", "#5ee6d0"][(i + k) % 4]); } } if (here) this.label(o.x, o.y + 24, o.label!, o.c, 0.95, 90); break; }
      case "rune": { const b = o.on ? 0 : Math.sin(t * 4 + o.x) * 1.5, c = o.on ? "#4ade80" : "#ffd166"; ell(g, x, y + 7, 10, 4, "rgba(0,0,0,.45)"); slab(g, x - 8, y + 2, 16, 5, "#474b66"); slab(g, x - 4, y - 9 + b, 8, 11, c); box(g, x - 2, y - 7 + b, 4, 7, near ? "#ffffff" : lite(c, 0.45)); this.label(o.x, o.y - 21, o.label!, o.on ? "#9dffbf" : near ? "#ffffff" : "#FFE9B0", 1, 76, rgba("#0b0b12", 0.86)); break; }
      case "core": { const b = Math.sin(t * 5) * 2; for (let i = 0; i < 5; i++) { const a = t * 3 + i * 1.257; box(g, x + Math.cos(a) * 13, y + Math.sin(a) * 8 + b, 2, 2, "#ffffff"); } ball(g, x, y + b, 7, "#ffd166"); ell(g, x, y + b, 3, 3, "#ffffff"); this.label(o.x, o.y - 22, o.label!, "#FFD166", 1, 100); break; }
    }
  }
  private drawFoe(g: Ctx, f: Foe, ox: number, oy: number) {
    const s = foeSprite(f.k), t = f.t; let sx = 1, sy = 1, lift = 0, al = 1;
    if (f.k === "moth" || f.k === "wasp") { sx = 0.72 + Math.abs(Math.sin(t * 18)) * 0.28; lift = 5 + Math.sin(t * 5) * 2; }
    if (f.k === "slime") { const q = t % 1.2; sy = q > 0.75 ? 1.2 : 0.85 + Math.sin(t * 6) * 0.08; sx = 2 - sy; lift = q > 0.75 ? Math.sin((q - 0.75) / 0.45 * Math.PI) * 7 : 0; }
    if (f.k === "ghost") { const u = Math.hypot(this.p.x - f.x, this.p.y - f.y) || 1, looks = this.p.fx * (f.x - this.p.x) / u + this.p.fy * (f.y - this.p.y) / u > 0.5; al = looks && f.hurt <= 0 ? 0.22 : 0.92; lift = 3 + Math.sin(t * 3) * 2; }
    if (f.k === "beetle" || f.k === "splitter") lift = Math.abs(Math.sin(t * 11)) * 1.5;
    if (f.k === "wasp" && f.st > 0) sy = 0.75; if (f.small) { sx *= 0.65; sy *= 0.65; } if (f.born > 0) { sx *= 1 - f.born * 1.6; sy *= 1 - f.born * 1.6; }
    const w = Math.max(1, Math.round(s.w * sx)), h = Math.max(1, Math.round(s.h * sy)), x = Math.round(f.x - ox - w / 2), y = Math.round(f.y - oy + s.h / 2 - h - lift);
    ell(g, f.x - ox, f.y - oy + s.h / 2, w * 0.38, 2, "rgba(0,0,0,.35)"); g.globalAlpha = al; g.drawImage(f.hurt > 0 ? s.flash : s.img, x, y, w, h); g.globalAlpha = 1;
    if (f.term && f.room === this.room) { const tip = this.duel?.cur === f.term && this.duel.miss > 1 && Math.sin(this.time * 8) > 0; this.label(f.x, f.y - 20, termById(f.term)!.en, tip ? "#4ade80" : (f.rage ?? 0) > 0 ? "#ffb3b5" : "#ffffff", 1, 82, rgba("#0b0b12", 0.84)); }
    if (f.hp < f.max && f.hp > 0) { box(g, f.x - ox - 7, y - 4, 14, 2, "#12121b"); box(g, f.x - ox - 7, y - 4, 14 * f.hp / f.max, 2, "#ff5a5f"); }
  }
  private drawHero(g: Ctx, ox: number, oy: number) {
    const p = this.p, x = Math.round(p.x - ox), y = Math.round(p.y - oy), f = p.walk ? 1 + (Math.floor(p.walk) % 2) : 0, s = this.hero[p.dir][f];
    ell(g, x, y + 10, 6, 2, "rgba(0,0,0,.4)"); const blade = () => {
      if (p.sw <= 0) return; const k = 1 - p.sw / 0.16, a = p.swA - 1.3 + k * 2.6;
      for (let i = 0; i < 7; i++) { const q = a - i * 0.17; if (q < p.swA - 1.4) break; for (const r of [19, 22, 25]) box(g, x + Math.cos(q) * r, y + Math.sin(q) * r, 2, 2, i < 2 ? "#ffffff" : rgba("#8fa3ff", 1 - i * 0.13)); }
      line(g, x + Math.cos(a) * 7, y + Math.sin(a) * 7, x + Math.cos(a) * 24, y + Math.sin(a) * 24, "#dfe5ff", 2); line(g, x + Math.cos(a) * 6, y + Math.sin(a) * 6, x + Math.cos(a) * 9, y + Math.sin(a) * 9, "#7088ff", 3);
    };
    if (p.dir === "up") blade(); if (p.inv > 0 && p.dash <= 0 && Math.floor(p.inv * 14) % 2 && p.inv < 1.2) g.globalAlpha = 0.45; this.spr(s.img, x - 8, y - 11); g.globalAlpha = 1; if (p.dir !== "up") blade();
    if (p.carry) { slab(g, x - 7, y - 25, 14, 13, "#a9713f"); this.label(p.x, p.y - 38, p.carry.label!, "#FFD166", 0.95, 90, rgba("#0b0b12", 0.85)); }
  }
  private drawBoss(g: Ctx, ox: number, oy: number, t: number) {
    const b = this.boss!, [c, k] = this.bossBuf, [sc, sg] = this.bossSil, f = b.f, d = Math.hypot(this.p.x - f.x, this.p.y - f.y) || 1;
    k.clearRect(0, 0, BW, BH); DRAW[this.ch!.boss.key](k, { t, stun: b.state === "stun" || b.state === "dead", phase: f.phase, lx: (this.p.x - f.x) / d, ly: (this.p.y - f.y) / d, color: this.ch!.color });
    sg.globalCompositeOperation = "source-over"; sg.clearRect(0, 0, BW, BH); sg.drawImage(c, 0, 0); sg.globalCompositeOperation = "source-in"; sg.fillStyle = b.hurt > 0 ? "#ffffff" : "#0b0b12"; sg.fillRect(0, 0, BW, BH);
    const x = Math.round(f.x - ox - CX), y = Math.round(f.y - oy - CY); ell(g, f.x - ox, f.y - oy + 46, 32, 5, "rgba(0,0,0,.4)");
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(sc, x + i, y + j); g.drawImage(b.hurt > 0 ? sc : c, x, y);
    if (b.state === "fight") { const n = 26; for (let i = 0; i < n; i++) { const a = i * 6.283 / n + t * 0.8, r = 53 + Math.sin(t * 3 + i) * 1.5; box(g, f.x - ox + Math.cos(a) * r, f.y - oy + Math.sin(a) * r * 0.92, 2, 2, i % 3 ? rgba(lite(this.ch!.color, 0.3), 0.55) : "#ffffff"); } }
    if (b.state === "stun") for (let i = 0; i < 4; i++) { const a = t * 4 + i * 1.57; box(g, f.x - ox + Math.cos(a) * 26, f.y - oy - 50 + Math.sin(a) * 5, 3, 3, "#ffd166"); }
    if (f.beamless != null) for (let i = 3; i < 26; i++) if ((i + Math.floor(t * 20)) % 3) box(g, f.x - ox + Math.cos(f.beamless) * i * 7, f.y - oy + Math.sin(f.beamless) * i * 7, 3, 3, "#ff5a5f");
  }
  private drawHaz(g: Ctx, h: Haz, ox: number, oy: number, t: number) {
    const x = h.x - ox, y = h.y - oy, on = h.t > h.delay, k = Math.min(1, h.t / h.delay), c = "#ff5a5f";
    if (h.k === "mark") { if (on) { ell(g, x, y, h.r + 3, h.r, "#ffffff"); ell(g, x, y, h.r, h.r - 3, this.theme); } else { ell(g, x, y, h.r, h.r, rgba(c, 0.16)); ell(g, x, y, h.r * k, h.r * k, rgba(c, 0.3)); for (let i = 0; i < 18; i++) box(g, x + Math.cos(i * 0.349 + t) * h.r, y + Math.sin(i * 0.349 + t) * h.r, 2, 1, c); } }
    if (h.k === "zone") { box(g, x, y, h.w, h.h, on ? rgba(this.theme, 0.75) : rgba(c, 0.08 + k * 0.2)); if (!on) { for (let i = (t * 20) % 8; i < h.w; i += 8) { box(g, x + i, y, 4, 1, c); box(g, x + i, y + h.h - 1, 4, 1, c); } } else for (let i = 0; i < 9; i++) box(g, x + Math.random() * h.w, y + Math.random() * h.h, 3, 3, "#ffffff"); }
    if (h.k === "beam") { const n = 46; for (let i = 3; i < n; i++) { const px = x + Math.cos(h.a) * i * 6, py = y + Math.sin(h.a) * i * 6; if (this.wall(px + ox, py + oy)) break; if (on) { ell(g, px, py, 5, 5, this.theme); ell(g, px, py, 2, 2, "#ffffff"); } else if (i % 2) box(g, px, py, 2, 2, c); } }
    if (h.k === "ring") { const n = Math.max(20, Math.floor(h.r * 1.4)); for (let i = 0; i < n; i++) { const a = i * 6.283 / n; if (this.wall(h.x + Math.cos(a) * h.r, h.y + Math.sin(a) * h.r)) continue; box(g, x + Math.cos(a) * h.r - 1, y + Math.sin(a) * h.r - 1, 4, 4, this.theme); box(g, x + Math.cos(a) * h.r, y + Math.sin(a) * h.r, 2, 2, "#ffffff"); } }
  }
  private lights(ox: number, oy: number, t: number) {
    const l = this.lg, W = this.vw, H = this.vh; l.globalCompositeOperation = "source-over"; l.fillStyle = mix(this.w.theme.amb, "#ffffff", 0.34); l.fillRect(0, 0, W, H); l.globalCompositeOperation = "lighter";
    const put = (x: number, y: number, r: number, c: string) => { if (x + r < ox || x - r > ox + W || y + r < oy || y - r > oy + H) return; l.drawImage(light(r, c), Math.round(x - ox - r), Math.round(y - oy - r)); };
    put(this.p.x, this.p.y, 72, "#8a8494"); for (const q of this.w.props) if (q.light) put(q.x, q.y, 34 + Math.round(Math.sin(t * 5 + q.x) * 1), mix(q.light, "#55555f", 0.35));
    for (const o of this.objs) { if (o.k === "scroll" && !o.used) put(o.x, o.y - 5, 34, "#a08a5a"); if (o.k === "portal" && o.on) put(o.x, o.y, 44, mix(o.c!, "#444450", 0.4)); if (o.k === "core") put(o.x, o.y, 50, "#c9a45c"); if (o.k === "rune") put(o.x, o.y, 32, "#a08a5a"); if (o.k === "pillar" && o.on) put(o.x, o.y, 28, "#2f9d5a"); if (o.k === "guard" && !o.used) put(o.x, o.y, 46, mix(this.theme, "#444450", 0.4)); }
    for (const f of this.foes) put(f.x, f.y, 26, "#8a808c");
    if (this.boss) put(this.boss.f.x, this.boss.f.y, 90, mix(this.theme, "#55555f", 0.3)); for (const s of this.shots) put(s.x, s.y, 14, s.c);
    const g = this.b; g.globalCompositeOperation = "multiply"; g.drawImage(this.lb, 0, 0); g.globalCompositeOperation = "source-over";
  }
  private wrap(s: string, w: number, px: number): string[] {
    const k = s + "|" + Math.round(w) + "|" + px, c = this.wrapC.get(k); if (c) return c; const g = this.g, out: string[] = []; let cur = "";
    for (const word of s.split(" ")) { const n = cur ? cur + " " + word : word; if (cur && g.measureText(n).width > w) { out.push(cur); cur = word; } else cur = n; } out.push(cur); this.wrapC.set(k, out); return out;
  }
  private text(ox: number, oy: number) {
    const g = this.g, k = this.scale, base = Math.max(14.5 * this.dpr, 6 * k); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; const busy: [number, number, number, number][] = [];
    for (const f of this.floats) this.labels.push({ x: f.x, y: f.y - f.t * 16, s: f.s, c: f.c, z: 1.15, w: 200 });
    for (const l of this.labels) {
      const px = Math.round(base * l.z); g.font = `600 ${px}px ${this.font}`; const ls = this.wrap(l.s, l.w * k, px), lh = px * 1.12, w = Math.max(...ls.map((s) => g.measureText(s).width)), x = Math.round((l.x - ox) * k), H = ls.length * lh; let y = Math.round((l.y - oy) * k) - (ls.length - 1) * lh / 2;
      if (l.bg) {
        // подписи врагов и рун не должны закрывать друг друга
        const hw = w / 2 + px * 0.5; for (let k = 0; k < 5; k++) { const hit = busy.find(([a, b, c, d]) => Math.abs(a - x) < c + hw && y - lh * 0.55 < b + d && y - lh * 0.55 + H + lh * 0.2 > b); if (!hit) break; y = Math.round(hit[1] - H + lh * 0.3); }
        busy.push([x, y - lh * 0.55, hw, H + lh * 0.2]);
      }
      if (l.bg) { g.fillStyle = l.bg; g.fillRect(Math.round(x - w / 2 - px * 0.4), Math.round(y - lh * 0.55), Math.round(w + px * 0.8), Math.round(H + lh * 0.12)); }
      for (const s of ls) { if (!l.bg) { g.lineWidth = px * 0.24; g.strokeStyle = "rgba(8,8,13,.9)"; g.strokeText(s, x, y); } g.fillStyle = l.c; g.fillText(s, x, y); y += lh; }
    }
  }

  /** Только для проверок в dev: пройти комнату, встать в комнату, снять щит. */
  cheat = {
    rooms: () => this.w.rooms.map((r) => ({ i: r.i, kind: r.kind, cleared: r.cleared })),
    go: (i: number) => { this.room = i; this.spawnAt(i); this.snapCam(); },
    clear: () => { this.foes = []; this.duel = null; const q = this.w.rooms[this.room]; this.objs.forEach((o) => { if (o.room === q.i && o.k !== "npc" && o.k !== "chest") o.used = true; }); if (!q.cleared) this.clear(q); },
    state: () => ({ room: this.room, kind: this.w.rooms[this.room].kind, paused: this.paused, dead: this.dead, foes: this.foes.length, duel: this.duel && { cur: this.duel.cur, left: this.duel.queue.length }, prompt: this.prompt(), hp: this.p.hp, x: this.p.x, y: this.p.y, boss: this.boss && { state: this.boss.state, hp: this.boss.hp, seg: this.boss.seg }, objs: this.objs.filter((o) => o.room === this.room).map((o) => ({ k: o.k, x: o.x, y: o.y, label: o.label, idx: o.idx, bin: o.bin, id: o.id, used: o.used, on: o.on })), pz: this.pz.filter((z) => z.room === this.room).map((z) => ({ at: z.at, wrong: z.wrong, solved: z.solved, p: z.p })) }),
    tp: (x: number, y: number) => { this.p.x = x; this.p.y = y; },
    god: () => { this.p.inv = 1e9; }, shots: () => this.shots.length, fps: () => this.stats.time,
    core: () => { if (this.boss?.state === "fight") this.offer(this.w.rooms[this.boss.room]); },
  };
}
