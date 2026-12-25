import { describe, expect, it } from "vitest";
import raw from "./c1.json";
import { BASE, ELECTIVES } from "../data";
import { ENTRIES, LIFTS, STAIRS, findRoom, findRoute, openCampus, placeById, placeOf, searchPlaces, turnsOf, type Pt, type RawCampus } from "./route";

const SCHEDULE_ROOMS = [...new Set([...BASE, ...Object.values(ELECTIVES).flat()].map((x) => x[6]).filter((r) => r.endsWith(" · Главный")))];
const c = openCampus(raw as unknown as RawCampus), atrium = placeById(c, "atrium")!;
/** Линия не проходит сквозь стены: все точки, кроме дверных концов, лежат на полу. */
const onFloor = (floor: number, path: Pt[]) => {
  let bad = 0;
  for (let i = 1; i < path.length; i++) for (let k = 0; k <= 20; k++) { const x = path[i - 1][0] + ((path[i][0] - path[i - 1][0]) * k) / 20, y = path[i - 1][1] + ((path[i][1] - path[i - 1][1]) * k) / 20; if (!c.grid[floor - 1].free[Math.floor(y) * c.w + Math.floor(x)] && Math.min(Math.hypot(x - path[0][0], y - path[0][1]), Math.hypot(x - path[path.length - 1][0], y - path[path.length - 1][1])) > 10) bad++; }
  return bad;
};

describe("карта главного корпуса", () => {
  it("знает каждый кабинет из расписания", () => {
    expect(SCHEDULE_ROOMS.length).toBeGreaterThan(5);
    for (const r of SCHEDULE_ROOMS) expect(findRoom(c, r), r).not.toBeNull();
  });
  it("номер узнаётся без буквы, с лишним словом и русской «С»", () => {
    for (const q of ["C1.3.340P · Главный", "C1.3.340", "С1.3.340p"]) expect(findRoom(c, q)?.id).toBe("C1.3.340");
    expect(findRoom(c, "C1.2.124 Cisco · Главный")?.id).toBe("C1.2.124K");
    expect(findRoom(c, "303L · Коркем")).toBeNull();
    expect(findRoom(c, "IEC-302 · IEC")).toBeNull();
  });
  it("ищет по короткому номеру и названию", () => {
    expect(searchPlaces(c, "370").map((p) => p.id)).toContain("C1.3.370L");
    expect(searchPlaces(c, "библ")[0].name).toBe("Библиотека");
    expect(searchPlaces(c, "стол")[0].name).toBe("Столовая"); // русская «С» в слове — не номер блока
    expect(searchPlaces(c, "с1.3.370")[0].id).toBe("C1.3.370L");
    expect(searchPlaces(c, "")).toEqual([]);
  });
  it("до каждого кабинета можно дойти от входа, и путь не идёт сквозь стены", () => {
    let n = 0;
    for (let f = 1; f <= 3; f++) for (const r of c.floors[f - 1].rooms) {
      if (f > 1 && n++ % 6) continue; // каждый шестой — иначе тест долгий
      const way = findRoute(c, atrium, placeOf(r, f)); expect(way, r.id).not.toBeNull();
      for (const l of way!.legs) expect(onFloor(l.floor, l.path), r.id).toBe(0);
      expect(way!.legs.at(-1)!.path.at(-1), r.id).toEqual(r.door);
    }
  }, 60_000);
  it("лестницы, лифты и входы стоят на полу на всех этажах", () => {
    for (const p of [...STAIRS, ...LIFTS]) for (let f = 1; f <= 3; f++) { let near = false; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) near ||= !!c.grid[f - 1].free[Math.floor(p[1] + y) * c.w + Math.floor(p[0] + x)]; expect(near, `${p} этаж ${f}`).toBe(true); }
    for (const e of ENTRIES) expect(c.grid[0].free[Math.floor(e.at[1]) * c.w + Math.floor(e.at[0])]).toBe(1);
  });
  it("с этажа на этаж — одна лестница, а по просьбе лифт", () => {
    const to = findRoom(c, "C1.3.370L")!, way = findRoute(c, atrium, to)!;
    expect(way.legs.map((l) => l.floor)).toEqual([1, 3]);
    expect(way.steps.filter((s) => s.kind === "climb")).toHaveLength(1);
    expect(findRoute(c, atrium, to, "lift")!.by).toBe("lift");
    expect(way.metres).toBeGreaterThan(60); expect(way.metres).toBeLessThan(260);
  });
  it("говорит, куда повернуть, выйдя с лестницы и из кабинета", () => {
    // Лестница между C1.2 и C1.3; 370L — в C1.3, то есть справа на плане, а выходят лицом вниз по плану.
    const up = findRoute(c, atrium, findRoom(c, "C1.3.370L")!)!.steps.filter((s) => s.kind === "go");
    expect(up.map((s) => [s.after, s.side])).toEqual([["entry", null], ["climb", "left"]]);
    // 239K: дверь слева от кабинета, столовая и лестницы — выше по коридору, то есть направо.
    expect(findRoute(c, findRoom(c, "C1.1.239K")!, findRoom(c, "C1.2.230P")!)!.steps[0]).toMatchObject({ kind: "go", after: "room", side: "right" });
  });
  it("повороты: направо и налево не путаются, плавный изгиб не считается", () => {
    expect(turnsOf([[0, 100], [100, 100], [100, 200]]).map((t) => t.side)).toEqual(["right"]);
    expect(turnsOf([[0, 100], [100, 100], [100, 0]]).map((t) => t.side)).toEqual(["left"]);
    expect(turnsOf([[0, 0], [100, 5], [200, 20], [300, 45]])).toEqual([]);
  });
});
