import { describe, expect, it } from "vitest";
import { ICN } from "@/components/yg/icons";
import { FIGURES } from "@/components/yg/study/Figures";
import { getMaterials } from ".";
import { parseNotes, type Block } from "./blocks";

const m = getMaterials("sqat")!;
const lectures = m.lectures.filter((x) => x !== null);

describe("разбор конспекта", () => {
  it("узнаёт определения, номера и заметки", () => {
    expect(parseNotes("- **1. План**: как\n- **2. Точки** (checkpoints): когда")).toEqual([{ t: "defs", items: [
      { title: "План", num: "1", note: "", text: "Как", icon: "" }, { title: "Точки", num: "2", note: "checkpoints", text: "Когда", icon: "" }] }]);
    expect(parseNotes("- просто\n- **термин** в тексте")[0].t).toBe("ul");
    expect(parseNotes("> a\n> b\n>* c").map((b) => b.t === "note" && [b.kind, b.lines.length])).toEqual([["ex", 2], ["idea", 1]]);
  });
  it("код сохраняет отступы, незакрытый блок — ошибка", () => {
    expect(parseNotes("::code\na\n\n  b\n::")).toEqual([{ t: "code", s: "a\n\n  b" }]);
    expect(() => parseNotes("::cards\n- a")).toThrow();
  });
});

describe("материалы SQAT", () => {
  it("лекции 1 и 2 на месте, номера терминов верные", () => {
    expect(lectures.map((l) => l.title)).toEqual(m.planned!.slice(0, 2));
    expect(new Set(m.terms.map((t) => t.lecture))).toEqual(new Set([0, 1]));
  });
  it.each(lectures.flatMap((l, n) => l.parts.map((p, i) => [`${n + 1}.${i + 1} ${p.title.ru}`, p] as const)))("%s", (_, p) => {
    const ru = parseNotes(p.notes.ru), en = parseNotes(p.notes.en!);
    // оба языка устроены одинаково: те же блоки и столько же пунктов
    const size = (b: Block) => b.t + ("items" in b ? b.items.length : b.t === "table" ? b.rows.length : b.t === "ask" ? b.qa.length : b.t === "vs" ? b.cols.map((c) => c.items.length) : "");
    expect(en.map(size)).toEqual(ru.map(size));
    for (const b of [...ru, ...en]) {
      if (b.t === "fig") expect(FIGURES).toHaveProperty(b.name);
      if (b.t === "table") for (const r of b.rows) expect(r).toHaveLength(b.head.length);
      if (b.t === "matrix") expect([b.items.length, b.x.length, b.y.length]).toEqual([4, 2, 2]);
      if (b.t === "ask") for (const x of b.qa) expect(x.a.length).toBeGreaterThan(0);
      if ("items" in b) for (const x of b.items) if (typeof x !== "string" && x.icon) expect(ICN).toHaveProperty([x.icon]);
    }
    expect(JSON.stringify([ru, en].map((x) => x.filter((b) => b.t === "p")))).not.toMatch(/::|"s":"[-#=?]/);
    expect(p.short?.ru && p.short.en).toBeTruthy();
  });
  it("у каждого вопроса лекции 2 разобран каждый неверный вариант", () => {
    for (const q of lectures[1].questions) {
      expect(q.options).toHaveLength(4);
      expect(q.wrong!.map((w) => w === null).indexOf(true)).toBe(q.answer);
      expect(q.wrong!.filter(Boolean)).toHaveLength(3);
    }
  });
});
