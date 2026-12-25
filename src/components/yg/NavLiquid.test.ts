import { describe, expect, it } from "vitest";
import { liquidPath } from "./NavLiquid";

const nums = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
describe("капля нижнего бара", () => {
  it("в покое — кружок по центру вкладки, в пределах бара", () => {
    const d = liquidPath(100, 100, 70);
    expect(d).toMatch(/^M100\.00 6\.00.*Z$/);
    expect(Math.min(...nums(d))).toBeGreaterThanOrEqual(0);
  });
  it("в движении контур цельный: без NaN и с перешейком уже половин", () => {
    for (const [a, b] of [[40, 320], [320, 40], [100, 130]]) { const d = liquidPath(a, b, 70); expect(d).not.toMatch(/NaN|Infinity/); expect(d.match(/M/g)).toHaveLength(1); }
    const neck = (d: string) => 33 - Number(/^M\S+ \S+C\S+ \S+ \S+ \S+ \S+ ([\d.]+)S/.exec(d)![1]);
    expect(neck(liquidPath(40, 320, 70))).toBeLessThan(neck(liquidPath(100, 130, 70)));
    expect(neck(liquidPath(40, 320, 70))).toBeGreaterThan(3);
  });
});
