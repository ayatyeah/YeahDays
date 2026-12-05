import { expect, it } from "vitest";
import { isLmsDeadline } from "./lmsEventKind";
import { newDeadlineNotice } from "./lmsCalendar";
import type { Todo } from "@/store/useUserStore";
const make = (title: string, source?: "lms"): Todo => ({ id: title, title, source, date: "2026-09-28", hour: 10, minute: 0, duration: 50, priority: "normal", done: false, doneDays: [], subtasks: [], createdAt: 0, completedAt: null });
it("separates imported and legacy assignments without treating manual lab sessions as deadlines", () => {
  expect(isLmsDeadline(make("Networks: Attendance", "lms"))).toBe(false);
  expect(isLmsDeadline(make("Networks: Посещаемость", "lms"))).toBe(false);
  expect(isLmsDeadline(make("Networks: lab 3 is due"))).toBe(true);
  expect(isLmsDeadline(make("Assignment", "lms"))).toBe(true);
  expect(isLmsDeadline(make("Networks — лабораторная работа"))).toBe(false);
});
it("does not announce attendance as a new deadline", () => {
  expect(newDeadlineNotice([make("Networks: Attendance", "lms")], "2026-09-28")).toBeNull();
  expect(newDeadlineNotice([make("Networks: Attendance", "lms"), make("Networks: lab 3 is due", "lms")], "2026-09-28")?.title).toBe("Новый дедлайн");
});
