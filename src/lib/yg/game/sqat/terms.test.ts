import { describe, expect, it } from "vitest";
import { cardById, CHAPTERS, dueTerms, grade, LEARNED, mask, PAUSE, TERMS, termOptions, termsOfChapter, typedRight, type TermStat } from "./index";

const plain = (s: string) => s.toLowerCase().replace(/[^a-zа-я0-9]/g, "");

describe("SQAT Quest: термины", () => {
  it("у каждого термина есть своя карточка, термины и определения не повторяются", () => {
    for (const t of TERMS) expect(cardById(t.card), `${t.en}: ${t.card}`).toBeTruthy();
    expect(new Set(TERMS.map((t) => plain(t.en))).size).toBe(TERMS.length);
    expect(new Set(TERMS.map((t) => t.def)).size).toBe(TERMS.length);
    for (const c of CHAPTERS.slice(0, 11)) expect(termsOfChapter(c.n).length, c.title).toBeGreaterThanOrEqual(9);
  });
  it("определение не выдаёт термин, подпись помещается над врагом", () => {
    for (const t of TERMS) {
      expect(plain(t.def).includes(plain(t.en)), `${t.en}: ${t.def}`).toBe(false);
      expect(t.en.length, t.en).toBeLessThanOrEqual(24);
      expect(t.def.length, t.en).toBeLessThanOrEqual(110);
    }
  });
  it("в вариантах есть верный и нет повторов", () => {
    for (const t of TERMS) { const o = termOptions(t.id); expect(o).toHaveLength(4); expect(new Set(o).size).toBe(4); expect(o).toContain(t.id); }
  });
  it("ввод прощает регистр и опечатку, но не путает соседние термины", () => {
    const by = (en: string) => TERMS.find((t) => t.en === en)!;
    expect(typedRight(by("Black-box"), "black box")).toBe(true);
    expect(typedRight(by("Cyclomatic complexity"), "ciclomatic complexity")).toBe(true);
    expect(typedRight(by("DRE"), "defect removal efficiency")).toBe(true);
    expect(typedRight(by("Alpha test"), "beta test")).toBe(false);
    expect(typedRight(by("SQA"), "SQAP")).toBe(false);
    expect(typedRight(by("Q1"), "Q2")).toBe(false);
    expect(typedRight(by("Failure"), "")).toBe(false);
    for (const a of TERMS) { expect(typedRight(a, a.en), a.en).toBe(true); for (const b of TERMS) if (a !== b) expect(typedRight(a, b.en) && !a.alt.some((x) => plain(x) === plain(b.en)), `${a.en} ≠ ${b.en}`).toBe(false); }
    expect(mask("Exit criteria")).toBe("E··· c·······");
  });
  it("закрепить термин можно только через паузы и без подсказки", () => {
    let s: TermStat | undefined, now = 1e6; const id = TERMS[0].id;
    s = grade(s, true, now); expect(s.l).toBe(2);
    s = grade(s, true, now + 1000); expect(s.l, "пауза не прошла").toBe(2);
    now += PAUSE[2]; s = grade(s, true, now, 3); expect(s.l).toBe(3);
    now += PAUSE[3]; s = grade(s, true, now, 3); expect(s.l, "выбором выше третьей не подняться").toBe(3);
    expect(dueTerms({ [id]: s }, now)).toEqual([id]);
    s = grade(s, true, now); expect(s.l).toBe(LEARNED);
    s = grade(s, true, now + 5, 3); expect(s.l, "потолок не роняет закреплённое").toBe(LEARNED);
    s = grade(s, false, now); expect(s.l).toBe(3); expect(s.w).toBe(1);
  });
  it("у каждого босса есть испытание, руны помещаются на арену", () => {
    for (const c of CHAPTERS) {
      expect(c.trials.length, c.title).toBeGreaterThan(0);
      for (const t of c.trials) { const r = t.kind === "order" ? t.items : [...t.right, ...t.wrong]; expect(r.length).toBeLessThanOrEqual(6); expect(new Set(r).size).toBe(r.length); for (const x of r) expect(x.length, x).toBeLessThanOrEqual(28); }
    }
  });
});
