import { expect, it } from "vitest";
import { mergeStudyProgress, normalizeStudyProgress } from "./studyProgress";
it("merges offline reads and keeps best scores, regardless of device order", () => {
  const a = { read: { "sqat:0": [1, 0] }, best: { "sqat:0": 80 } };
  const b = { read: { "sqat:0": [2, 1] }, best: { "sqat:0": 50 }, mockBest: { sqat: 90 } };
  expect(mergeStudyProgress(a,b)).toEqual(mergeStudyProgress(b,a));
  expect(mergeStudyProgress(a,b)).toEqual({ read: { "sqat:0": [0,1,2] }, best: { "sqat:0":80 }, mockBest: { sqat:90 } });
});
it("rejects malformed keys, invalid scores and unbounded part lists", () => {
  expect(normalizeStudyProgress({ best: { "bad/key": 100, sqat: Infinity, "sqat:1": -1 }, read: { sqat: [-1, 1000, "1", 0, 0] } })).toEqual({ best:{}, mockBest:{}, read:{sqat:[0]} });
});

it("canonicalizes key order so two devices cannot cause an endless sync loop", () => {
 const a={read:{"sqat:1":[2],"sqat:0":[0]}};const b={read:{"sqat:0":[1],"sqat:1":[1]}};
 expect(JSON.stringify(mergeStudyProgress(a,b))).toBe(JSON.stringify(mergeStudyProgress(b,a)));
});
