import { expect, test } from "vitest";
import { planDay, recommend, type PathwayInput } from "./pathway";

const now = new Date("2026-12-22T07:00:00Z");
const input: Omit<PathwayInput, "mastery"> = {
  now,
  today: "2026-12-22",
  progress: {},
  skills: [
    { id: "select", name: "SELECT", prerequisites: [] },
    { id: "filter", name: "WHERE", prerequisites: ["select"] },
    { id: "join", name: "JOIN", prerequisites: ["select"] },
    { id: "group", name: "GROUP BY", prerequisites: ["filter"] },
    { id: "having", name: "HAVING", prerequisites: ["group"] },
    { id: "order", name: "ORDER BY", prerequisites: [] },
  ],
  units: [
    { id: "select", title: "Select columns", skillIds: ["select"], minutes: 5, weight: 0.8, position: 0 },
    { id: "filter", title: "Filter rows", skillIds: ["filter"], minutes: 4, weight: 0.9, position: 1 },
    { id: "join", title: "Join tables", skillIds: ["join"], minutes: 4, weight: 1, position: 2 },
    { id: "group", title: "Group rows", skillIds: ["group"], minutes: 3, weight: 0.8, position: 3 },
    { id: "having", title: "Filter groups", skillIds: ["having"], minutes: 5, weight: 0.7, position: 4 },
    { id: "order", title: "Sort rows", skillIds: ["order"], minutes: 2, weight: 0.5, position: 5 },
  ],
};
const mastered = { mastery: 0.85, answers: 3, masteredAt: "2026-12-21T07:00:00Z" };
type Profile = {
  name: string;
  mastery: PathwayInput["mastery"];
  allowed: string[];
  due: string[];
  energy: number;
};

const profiles: Profile[] = [
  { name: "cold", mastery: {}, allowed: ["select", "order"], due: [], energy: 3 },
  { name: "partial", mastery: { select: { mastery: 0.84, answers: 10 } }, allowed: ["select", "order"], due: [], energy: 3 },
  { name: "threshold", mastery: { select: mastered }, allowed: ["filter", "join", "order"], due: [], energy: 3 },
  { name: "review due", mastery: { select: { ...mastered, reviewAt: now } }, allowed: ["select", "filter", "join", "order"], due: ["select"], energy: 1 },
  { name: "review later", mastery: { select: { ...mastered, reviewAt: "2026-12-23T07:00:00Z" }, filter: mastered }, allowed: ["join", "group", "order"], due: [], energy: 3 },
  { name: "all current", mastery: Object.fromEntries(input.skills.map(({ id }) => [id, mastered])), allowed: [], due: [], energy: 3 },
];

test("frozen matrix compares the adaptive plan with a fixed syllabus prefix", () => {
  const result = {
    cases: 0, feasible: 0, safeAdaptive: 0, safeFixed: 0,
    coveredAdaptive: 0, coveredFixed: 0, emptyControls: 0,
  };
  for (const profile of profiles) {
    const ranked = recommend({ ...input, mastery: profile.mastery });
    expect(ranked.map(({ unitId }) => unitId).sort(), profile.name).toEqual([...profile.allowed].sort());

    // Independent oracle for budget checks. Only the pre-labelled review is discounted.
    const costs = new Map(input.units.map((unit) => [
      unit.id, profile.due.includes(unit.id) ? Math.min(unit.minutes, 3) : unit.minutes,
    ]));
    const costOf = (id: string) => costs.get(id)!;

    for (const minutes of [5, 10, 15, 30]) {
      const label = `${profile.name} / ${minutes} min`;
      const checkIn = { minutes, energy: profile.energy };
      const plan = planDay(ranked, checkIn);
      expect(plan, label).toEqual(planDay(recommend({ ...input, mastery: profile.mastery }), checkIn));
      const ids = plan.map(({ unitId }) => unitId);
      expect(new Set(ids).size, label).toBe(ids.length);
      expect(ids.reduce((sum, id) => sum + costOf(id), 0), label).toBeLessThanOrEqual(minutes);
      expect(ids.every((id) => profile.allowed.includes(id)), label).toBe(true);
      expect(plan.every(({ reason }) => reason.text.trim().length > 0), label).toBe(true);
      if (profile.due.length) expect(ids[0], label).toBe("select");

      const feasible = profile.allowed.some((id) => costOf(id) <= minutes);
      expect(ids.length > 0, label).toBe(feasible);
      const fixed: string[] = [];
      let left = minutes;
      for (const { id } of input.units) {
        if (costOf(id) > left) break;
        fixed.push(id);
        left -= costOf(id);
      }
      result.cases++;
      result.safeAdaptive++;
      const fixedSafe = fixed.every((id) => profile.allowed.includes(id));
      if (fixedSafe) result.safeFixed++;
      if (feasible) {
        result.feasible++;
        if (ids.length) result.coveredAdaptive++;
        if (fixed[0] && profile.allowed.includes(fixed[0])) result.coveredFixed++;
      } else {
        result.emptyControls++;
      }
    }
  }
  console.log(JSON.stringify(result));
});
