"use client";

/** Схемы к конспектам. В тексте лекции вставляются строкой "::fig имя". */

import { useState, type ComponentType } from "react";

type P = { lang: "ru" | "en" };
type T2 = readonly [ru: string, en: string];
const L = (lang: P["lang"], t: T2) => t[lang === "en" ? 1 : 0];

/* ---------- лекция 1 ---------- */

const V: [string, string][] = [
  ["system requirements", "system integration"], ["software requirements", "acceptance test"], ["preliminary design", "software integration"],
  ["detailed design", "component test"], ["code & debug", "unit test"],
];
function VModel({ lang }: P) {
  return <>
    <div className="yg-fg-v">
      <div className="h"><span>{L(lang, ["Проектируем", "Analyze and design"])}</span><span>{L(lang, ["Проверяем", "Test and integrate"])}</span></div>
      {V.map(([a, b], i) => <div key={a} style={{ paddingInline: `${i * 5}%` }}><b>{a}</b><i /><b>{b}</b></div>)}
    </div>
    <figcaption>{L(lang, ["Слева вниз, справа вверх. На одной высоте: документ и проверка по нему.", "Down the left, up the right. At the same height: a document and the test against it."])}</figcaption>
  </>;
}

function Range({ lang }: P) {
  const S: [string, string, string][] = [["x ≤ -5", "-10", "out"], ["-4 … 4", "0", "in"], ["x ≥ 5", "10", "out"]];
  return <>
    <div className="yg-fg-range">{S.map(([k, t, c], i) => <div key={k} className={c}><small>{L(lang, ["класс", "class"])} {i + 1}</small><b>{k}</b><span>{L(lang, ["тест", "test"])} {t}</span></div>)}</div>
    <figcaption>if (x &gt; -5 &amp;&amp; x &lt; 5) · {L(lang, ["границы: -5, -4, 4, 5", "boundaries: -5, -4, 4, 5"])}</figcaption>
  </>;
}

/** FindMean: включаешь тест — видно его путь и общее покрытие. */
const EDGES: Record<string, [d: string, x: number, y: number]> = {
  s: ["M110 32V54", 0, 0], a: ["M110 86V108", 122, 100], b: ["M110 162V188", 122, 178], c: ["M142 135H238", 190, 127],
  d: ["M88 226 62 272", 62, 246], e: ["M132 226 158 272", 158, 246], f: ["M64 304 96 338", 66, 330], g: ["M156 304 124 338", 154, 330],
  h: ["M92 354H18V135H78", 28, 250], i: ["M252 150 232 214", 230, 184], j: ["M288 150 308 214", 312, 184], x8: ["M228 246 258 298", 0, 0], x9: ["M312 246 282 298", 0, 0],
};
const RUNS: [name: string, data: string, path: string][] = [
  ["T1", "[ ]", "s 1 a 2 c 7 j 9 x9"], ["T2", "[5]", "s 1 a 2 b 3 d 4 f 6 h c 7 i 8 x8"], ["T3", "[-3]", "s 1 a 2 b 3 e 5 g 6 h c 7 j 9 x9"], ["T4", "[5, -3, 7]", "s 1 a 2 b 3 d 4 f 6 h e 5 g c 7 i 8 x8"],
];
const NODES: [id: string, x: number, y: number, diamond?: boolean][] = [["1", 110, 70], ["2", 110, 135, true], ["3", 110, 215, true], ["4", 55, 288], ["5", 165, 288], ["6", 110, 354], ["7", 270, 135, true], ["8", 225, 230], ["9", 315, 230]];
function FindMean({ lang }: P) {
  const [on, setOn] = useState<string[]>(["T2"]);
  const hit = new Set(RUNS.filter(([n]) => on.includes(n)).flatMap(([, , p]) => p.split(" ")));
  const st = ["1", "2", "3", "4", "6", "7", "8", "9"].filter((x) => hit.has(x)).length, br = ["b", "c", "d", "e", "i", "j"].filter((x) => hit.has(x)).length;
  return <>
    <div className="yg-fg-fm">
      <svg viewBox="0 0 350 364" role="img" aria-label={L(lang, ["Граф функции FindMean", "FindMean flow graph"])}>
        <g transform="translate(0 -12)">
          <defs>{["", "on"].map((c) => <marker key={c} id={"fm" + c} className={c} viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 8 4 0 8z" /></marker>)}</defs>
          {Object.entries(EDGES).map(([k, [d, x, y]]) => { const c = hit.has(k) ? "on" : ""; return <g key={k} className={"e " + c}><path d={d} markerEnd={`url(#fm${c})`} />{x > 0 && <text x={x} y={y}>{k}</text>}</g>; })}
          <text className="cap" x="110" y="28">Start</text><text className="cap" x="270" y="316">Exit</text>
          {NODES.map(([id, x, y, dia]) => <g key={id} className={"n " + (hit.has(id) ? "on" : "")}>{dia ? <path d={`M${x} ${y - 27} ${x + 32} ${y} ${x} ${y + 27} ${x - 32} ${y}z`} /> : <circle cx={x} cy={y} r="16" />}<text x={x} y={y + 5}>{id}</text></g>)}
        </g>
      </svg>
      <div className="yg-fg-fmr">
        <div role="group" aria-label={L(lang, ["Тесты", "Tests"])}>{RUNS.map(([n, d]) => <button key={n} aria-pressed={on.includes(n)} onClick={() => setOn(on.includes(n) ? on.filter((x) => x !== n) : [...on, n])}><b>{n}</b><span>{d}</span></button>)}</div>
        <p><span>statement</span><b>{Math.round(st / 8 * 100)}%</b><i><i style={{ transform: `scaleX(${st / 8})` }} /></i></p>
        <p><span>branch</span><b>{Math.round(br / 6 * 100)}%</b><i><i style={{ transform: `scaleX(${br / 6})` }} /></i></p>
      </div>
    </div>
    <figcaption>{L(lang, ["Включай тесты и смотри, какие пути и ветки они проходят. Узел 5 пустой, в statement coverage он не считается.", "Toggle tests to see the paths and branches they take. Node 5 is empty, so it does not count towards statement coverage."])}</figcaption>
  </>;
}

function SmokeSanity({ lang }: P) {
  const w = [1, 1, 1, 1, 1, 1, 1];
  return <div className="yg-fg-ss">
    <div><b>Smoke</b><div className="g">{w.map((_, i) => <i key={i} style={{ height: 18 }} />)}</div><span>{L(lang, ["широко и неглубоко", "wide and shallow"])}</span></div>
    <div><b>Sanity</b><div className="g">{w.map((_, i) => <i key={i} className={i === 3 ? "" : "off"} style={{ height: i === 3 ? 58 : 18 }} />)}</div><span>{L(lang, ["узко и чуть глубже", "narrow and a bit deeper"])}</span></div>
  </div>;
}

/* ---------- лекция 2 ---------- */

const PAIRS: [string, string][] = [["Requirements", "Requirement analysis"], ["Design", "Test planning · test design"], ["Coding", "Test design · environment"], ["Testing", "Test execution"], ["Deployment", "Test cycle closure"]];
function Sdlc({ lang }: P) {
  return <>
    <div className="yg-fg-sdlc"><div className="k"><span>SDLC</span><span>STLC</span></div>{PAIRS.map(([a, b]) => <div key={a}><b>{a}</b><span>{b}</span></div>)}</div>
    <figcaption>{L(lang, ["Идут параллельно: пока один создаёт, другой уже проверяет.", "They run in parallel: while one side builds, the other already checks."])}</figcaption>
  </>;
}
function Cost({ lang }: P) {
  const S: [T2, number][] = [[["Требования", "Req."], 14], [["Код", "Code"], 30], [["Тест", "Test"], 55], [["Прод", "Production"], 100]];
  return <>
    <div className="yg-fg-cost">{S.map(([t, h], i) => <div key={i}><i style={{ height: h }} className={i === 3 ? "bad" : ""} /><span>{L(lang, t)}</span></div>)}</div>
    <figcaption>{L(lang, ["Цена исправления растёт с каждым этапом, который дефект пережил. Высота столбцов условная.", "The cost of a fix grows with every stage the defect survives. Bar heights are illustrative."])}</figcaption>
  </>;
}

function Risk({ lang }: P) {
  const C: (T2 | null)[] = [null, null, ["Оплата", "Payment"], null, ["Поиск", "Search"], null, ["Фото профиля", "Profile photo"], null, ["Вход", "Login"]];
  return <>
    <div className="yg-fg-risk"><i className="y">{L(lang, ["Вероятность", "Likelihood"])}</i><div>{C.map((c, i) => <span key={i} className={"r" + (2 - Math.floor(i / 3) + (i % 3))}>{c && L(lang, c)}</span>)}</div><i className="x">{L(lang, ["Последствия", "Impact"])}</i></div>
    <figcaption>{L(lang, ["Правый верхний угол тестируют первым и глубже всего, левый нижний первым вычёркивают.", "The top right corner is tested first and deepest, the bottom left is dropped first."])}</figcaption>
  </>;
}

function Pert({ lang }: P) {
  const [v, setV] = useState([4, 6, 14]);
  const [o, m, p] = v, e = (o + 4 * m + p) / 6, sd = (p - o) / 6;
  const f = (x: number) => String(Math.round(x * 10) / 10).replace(".", lang === "en" ? "." : ",");
  // порядок всегда O ≤ M ≤ P: сдвиг одного числа подвигает соседей
  const set = (i: number, d: number) => { const n = [...v]; n[i] = Math.min(60, Math.max(1, n[i] + d)); for (let k = i + 1; k < 3; k++) n[k] = Math.max(n[k], n[k - 1]); for (let k = i - 1; k >= 0; k--) n[k] = Math.min(n[k], n[k + 1]); setV(n); };
  const N: [string, T2][] = [["O", ["оптимистично", "optimistic"]], ["M", ["вероятно", "most likely"]], ["P", ["пессимистично", "pessimistic"]]];
  return <div className="yg-fg-pert">
    <div className="in">{N.map(([k, t], i) => <div key={k}><b>{k}</b><small>{L(lang, t)}</small><div><button onClick={() => set(i, -1)} aria-label={`${k} −1`}>−</button><output>{v[i]}</output><button onClick={() => set(i, 1)} aria-label={`${k} +1`}>+</button></div></div>)}</div>
    <p className="f">E = ({o} + 4 × {m} + {p}) / 6 = <b>{f(e)}</b> {L(lang, ["дн.", "days"])}</p>
    <p className="f">SD = ({p} − {o}) / 6 ≈ <b>{f(sd)}</b> · E + SD ≈ <b>{f(e + sd)}</b> {L(lang, ["дн.", "days"])}</p>
  </div>;
}

const Legend = ({ x }: { x: [string, string][] }) => <ul className="yg-fg-lg">{x.map(([c, t]) => <li key={t}><i className={c} />{t}</li>)}</ul>;
function Status({ lang }: P) {
  const S: [string, string, number][] = [["ok", "Passed", 84], ["bad", "Failed", 12], ["warn", "Blocked", 6], ["idle", "Not run", 18]];
  return <>
    <div className="yg-fg-bar big">{S.map(([c, t, n]) => <i key={t} className={c} style={{ flexGrow: n }} title={`${t}: ${n}`}>{n}</i>)}</div>
    <Legend x={S.map(([c, t]) => [c, t])} />
    <figcaption>{L(lang, ["120 тест-кейсов в середине цикла. 24 из них, пятая часть, ещё ничего не проверили.", "120 test cases mid-cycle. 24 of them, a fifth, have not checked anything yet."])}</figcaption>
  </>;
}
function Defects({ lang }: P) {
  const S: [string, number, number, number][] = [["Payment", 9, 6, 3], ["Search", 2, 4, 8], ["Cart", 3, 3, 2], ["Login", 1, 2, 1], ["Profile", 0, 1, 2]];
  return <>
    <div className="yg-fg-df">{S.map(([n, a, b, c]) => <div key={n}><span>{n}</span><div className="yg-fg-bar" style={{ width: `${(a + b + c) / 18 * 100}%` }}>{([["bad", a, "Critical / High"], ["warn", b, "Medium"], ["idle", c, "Low"]] as const).filter((x) => x[1]).map(([k, v, t]) => <i key={k} className={k} style={{ flexGrow: v }} title={`${n}, ${t}: ${v}`}>{v}</i>)}</div><b>{a + b + c}</b></div>)}</div>
    <Legend x={[["bad", "Critical / High"], ["warn", "Medium"], ["idle", "Low"]]} />
    <figcaption>{L(lang, ["Дефекты релиза 2.3 по модулям.", "Release 2.3 defects by module."])}</figcaption>
  </>;
}

type Layer = { n: string; w: number; tag: T2; d: T2; c?: string };
const SHAPES: Record<string, Layer[]> = {
  pyramid: [
    { n: "Manual exploratory", w: 40, c: "cloud", tag: ["вручную", "manual"], d: ["Облако над пирамидой. Человек ищет то, на что никто не догадался написать тест.", "The cloud above the pyramid. A person finds what nobody thought to write a test for."] },
    { n: "End-to-end / UI", w: 46, tag: ["~10%", "~10%"], d: ["Минуты. Весь путь пользователя. Дорого и хрупко, зато больше всего уверенности. Падение говорит лишь «что-то в сценарии сломалось».", "Minutes. The whole user journey. Expensive and brittle, but gives the most confidence. A failure only says that something in the journey is broken."] },
    { n: "Integration", w: 72, tag: ["~20%", "~20%"], d: ["Секунды. Несколько компонентов вместе. Падение показывает, какая связь сломана.", "Seconds. Several components together. A failure shows which connection is broken."] },
    { n: "Unit", w: 100, tag: ["~70%", "~70%"], d: ["Миллисекунды. Один метод или класс. Дёшево, а падение указывает точное место в коде.", "Milliseconds. One method or class. Cheap, and a failure points to the exact code."] },
  ],
  cone: [
    { n: "Manual tests", w: 100, c: "bad", tag: ["гора", "a mountain"], d: ["Регрессия занимает дни ручной работы, поэтому релизы медленные.", "Regression takes days of manual work, so releases are slow."] },
    { n: "Automated UI tests", w: 76, tag: ["много", "many"], d: ["Медленный и flaky набор, которому никто не верит.", "A slow, flaky suite that nobody trusts."] },
    { n: "Integration", w: 52, tag: ["мало", "few"], d: ["Связи между компонентами почти не проверены.", "Connections between components are barely checked."] },
    { n: "Unit", w: 32, tag: ["почти нет", "almost none"], d: ["Причину каждого падения ищут часами: ничто не указывает на точное место.", "Each failure takes hours to trace: nothing points to the exact place."] },
  ],
  honeycomb: [
    { n: "Integrated", w: 52, tag: ["минимум", "as few as possible"], d: ["Результат зависит от чужой системы, которой мы не управляем. Медленно и хрупко.", "Pass or fail depends on another system we do not control. Slow and fragile."] },
    { n: "Integration", w: 100, tag: ["больше всего", "most tests"], d: ["Один сервис через его API с настоящими зависимостями, например с базой в контейнере.", "One service through its API with real dependencies, such as a database in a container."] },
    { n: "Implementation detail", w: 52, tag: ["немного", "few"], d: ["Только изолированный код со сложной внутренней логикой.", "Only isolated code with complex internal logic."] },
  ],
};
function shape(key: string, first: number) {
  return function Shape({ lang }: P) {
    const [i, setI] = useState(first), S = SHAPES[key];
    return <div className="yg-fg-shape">
      <div>{S.map((l, k) => <button key={l.n} className={l.c} style={{ width: l.w + "%" }} aria-pressed={k === i} onClick={() => setI(k)}>{l.n}</button>)}</div>
      <p aria-live="polite"><b>{S[i].n}</b><span>{L(lang, S[i].tag)}</span>{L(lang, S[i].d)}</p>
    </div>;
  };
}

function Arrows({ lang }: P) {
  return <>
    <div className="yg-fg-ar"><b>OrderService</b><div><span><i>save / read order</i><b>Database</b></span><span><i>charge card</i><b>Payment API</b></span></div></div>
    <figcaption>{L(lang, ["Integration-тесты проверяют стрелки, а не коробки. Чужой Payment API в тестах заменяют на mock.", "Integration tests check the arrows, not the boxes. The external Payment API is mocked in tests."])}</figcaption>
  </>;
}

export const FIGURES: Record<string, ComponentType<P>> = {
  vmodel: VModel, range: Range, findmean: FindMean, smoke: SmokeSanity,
  sdlc: Sdlc, cost: Cost, risk: Risk, pert: Pert, status: Status, defects: Defects, arrows: Arrows,
  pyramid: shape("pyramid", 3), cone: shape("cone", 0), honeycomb: shape("honeycomb", 1),
};
