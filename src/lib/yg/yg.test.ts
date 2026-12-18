import { describe, expect, it } from "vitest";
import { BASE, ELECTIVES } from "./data";
import { matchCourse, splitTitle, toDeadlines } from "./deadlines";
import { dayBlocks, nowLine, slotsFor, weekMonday } from "./schedule";
import { pairs } from "./time";

describe("schedule", () => {
  it("merges back-to-back pairs of one section only in week view", () => {
    expect(dayBlocks(0, BASE).map((b) => b.n)).toEqual([2, 1, 2]);
    expect(dayBlocks(0, BASE, true)).toHaveLength(5);
  });
  it("adds the chosen elective to the week", () => {
    expect(slotsFor("te").length).toBe(BASE.length + ELECTIVES.te.length);
    expect(slotsFor(null)).toBe(BASE);
  });
  it("shows the next week on Sunday", () => {
    expect(weekMonday(new Date(2026, 11, 6)).getDate()).toBe(7);
    expect(weekMonday(new Date(2026, 11, 9)).getDate()).toBe(7);
  });
  it("describes the current pair, a window and the end of the day", () => {
    const of = (d: number) => dayBlocks(d, BASE);
    expect(nowLine(0, 8 * 60 + 30, of, () => null).kind).toBe("class");
    expect(nowLine(0, 10 * 60 + 30, of, () => null)).toMatchObject({ kind: "window", t: "Свободно до 11:00" });
    expect(nowLine(0, 20 * 60, of, () => null).kind).toBe("after");
    expect(nowLine(6, 12 * 60, of, () => null)).toMatchObject({ kind: "off", target: [0, 480] });
  });
  it("opens the first pair of the next week, not of the week that has passed", () => {
    const of = (d: number) => dayBlocks(d % 7, BASE);
    expect(nowLine(5, 23 * 60, of, () => null).target).toEqual([7, 480]);
  });
  it("declines pairs in Russian", () => {
    expect([1, 2, 5, 11, 21, 22].map(pairs)).toEqual(["1 пара", "2 пары", "5 пар", "11 пар", "21 пара", "22 пары"]);
  });
});

describe("deadlines", () => {
  it("reads the course and title from an LMS task", () => {
    expect(splitTitle("Software Architecture: Assignment 2 is due")).toEqual({ course: "Software Architecture", title: "Assignment 2" });
    expect(matchCourse("Software Quality Assurance and Testing")).toBe("sqat");
    expect(matchCourse("Information Security Fundamentals")).toBe("isf");
    expect(matchCourse("Philosophy")).toBeNull();
  });
  it("keeps only LMS deadlines and defaults to the end of the day", () => {
    const list = toDeadlines([
      { id: "a", title: "Capstone Project: Sprint report is due", date: "2026-12-07", source: "lms", done: false },
      { id: "b", title: "Capstone Project: Attendance", date: "2026-12-07", hour: 9, source: "lms", done: false },
      { id: "c", title: "Купить хлеб", date: "2026-12-07", done: false },
    ]);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ course: "cp", title: "Sprint report" });
    expect(list[0].due.getHours()).toBe(23);
  });
});
