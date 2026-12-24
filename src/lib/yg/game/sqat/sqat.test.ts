import { describe, expect, it } from "vitest";
import { parsePlan } from "@/components/yg/game/engine/world";
import { ALL_QUESTIONS, ask, cardById, CHAPTERS, type Rnd } from "./index";

const seeded = (n: number): Rnd => { let a = n; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };

describe("SQAT Quest: содержание", () => {
  it("план каждой главы — связное подземелье без наложений", () => {
    for (const c of CHAPTERS) {
      const { rooms, links } = parsePlan(c.plan, c.vaults), at = rooms.map((r) => r.gx + "," + r.gy);
      expect(new Set(at).size, `глава ${c.n}: ${at.join(" ")}`).toBe(rooms.length);
      for (const [a, b] of links) expect(Math.abs(rooms[a].gx - rooms[b].gx) + Math.abs(rooms[a].gy - rooms[b].gy)).toBe(1);
      expect(rooms.filter((r) => r.kind === "B")).toHaveLength(1);
      expect(rooms.filter((r) => r.kind === "P").length, `глава ${c.n}: комнаты и головоломки`).toBe(c.puzzles.length);
      if (c.n < 12) expect(rooms.filter((r) => r.kind === "L").length).toBeGreaterThan(1);
    }
  });
  it("у каждого вопроса четыре разных варианта, карточка и пояснение", () => {
    expect(new Set(ALL_QUESTIONS.map((q) => q.id)).size).toBe(ALL_QUESTIONS.length);
    for (const q of ALL_QUESTIONS) for (let s = 1; s < 40; s++) {
      const a = ask(q, seeded(s * 7919));
      expect(cardById(q.card), q.id).toBeTruthy(); expect(a.why.length, q.id).toBeGreaterThan(10);
      if (a.options.length) { expect(new Set(a.options).size, q.id).toBe(4); expect(a.answer).toBeGreaterThanOrEqual(0); }
      else expect(Number.isInteger(a.answer) && a.answer > 0, `${q.id}: ${a.q} → ${a.answer}`).toBe(true);
    }
  });
  it("каждую карточку проверяет хотя бы один вопрос", () => {
    const used = new Set(ALL_QUESTIONS.map((q) => q.card));
    expect(CHAPTERS.slice(0, 11).flatMap((c) => c.cards).filter((c) => !used.has(c.id)).map((c) => c.id + " " + c.title)).toEqual([]);
  });
  it("верный ответ нельзя угадать по длине", () => {
    const ch = ALL_QUESTIONS.map((q) => ({ id: q.id, o: q.make(seeded(5)).options })).filter((x) => x.o);
    const longest = ch.filter(({ o }) => o![0].length > Math.max(...o!.slice(1).map((x) => x.length)));
    expect(longest.length / ch.length, longest.map((x) => x.id).join(" ")).toBeLessThan(0.45);
  });
  it("головоломки решаемы и однозначны", () => {
    for (const p of CHAPTERS.flatMap((c) => c.puzzles)) {
      if (p.kind === "order") expect(new Set(p.items).size, p.id).toBe(p.items.length);
      if (p.kind === "sort") { const all = p.bins.flatMap((b) => b.items); expect(new Set(all).size, p.id).toBe(all.length); expect(all.length).toBeLessThanOrEqual(8); }
      if (p.kind === "set") expect(new Set([...p.right, ...p.wrong]).size, p.id).toBe(p.right.length + p.wrong.length);
      if (p.kind === "path") for (let i = 1; i < p.path.length; i++) expect(p.edges.some(([a, b]) => a === p.path[i - 1] && b === p.path[i]), `${p.id}: ${p.path[i - 1]}→${p.path[i]}`).toBe(true);
    }
  });
});
