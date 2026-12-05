import { describe, expect, it } from "vitest";
import { dailyCounts } from "./ownerAnalytics";

const now = new Date("2026-10-10T06:00:00Z"); // 10 октября, 11:00 в Алматы

describe("dailyCounts", () => {
  it("раскладывает даты по дням владельца, а не по UTC", () => {
    // 20:30 UTC 9 октября — в Алматы уже 10-е.
    const counts = dailyCounts([new Date("2026-10-09T20:30:00Z"), new Date("2026-10-08T06:00:00Z"), new Date("2026-08-01T00:00:00Z")], 3, now);
    expect(counts).toEqual([{ day: "2026-10-08", count: 1 }, { day: "2026-10-09", count: 0 }, { day: "2026-10-10", count: 1 }]);
  });
});

describe("посещения", () => {
  it("посещения сводятся по дням и разделам, а путь страницы — к разделу", async () => {
    const { sectionOf, visitSummary, visitorHash } = await import("./visits");
    expect(sectionOf("/courses/cp")).toBe("/courses");
    expect(sectionOf("/schedule?view=week")).toBe("/schedule");
    expect(sectionOf("/community?profile=abc")).toBe("other");
    expect(sectionOf("/какой-то/мусор")).toBe("other");
    // Один и тот же человек в разные дни — разные хеши, и адрес из хеша не читается.
    expect(visitorHash("2026-10-10", "1.2.3.4", "UA")).not.toBe(visitorHash("2026-10-11", "1.2.3.4", "UA"));
    expect(visitorHash("2026-10-10", "1.2.3.4", "UA")).not.toContain("1.2.3.4");
    const summary = visitSummary(
      [{ day: "2026-10-10", path: "/schedule", views: 5 }, { day: "2026-10-10", path: "/", views: 3 }, { day: "2026-10-09", path: "/schedule", views: 2 }],
      [{ day: "2026-10-10", authed: true }, { day: "2026-10-10", authed: false }, { day: "2026-10-09", authed: true }],
      7, now,
    );
    expect(summary.today).toEqual({ day: "2026-10-10", visitors: 2, signedIn: 1, views: 8 });
    expect(summary.week).toEqual({ visitors: 3, views: 10 });
    expect(summary.sections[0]).toEqual({ path: "/schedule", name: "Расписание", views: 7 });
  });
});
