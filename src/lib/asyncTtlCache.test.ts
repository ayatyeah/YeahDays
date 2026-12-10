import { expect, it, vi } from "vitest";
import { AsyncTtlCache } from "./asyncTtlCache";
it("deduplicates work, expires entries, bounds keys and never caches failures", async () => {
 vi.useFakeTimers();
 try {
  const c=new AsyncTtlCache<number>(100,2);const load=vi.fn().mockResolvedValue(1);
  await Promise.all([c.get("a",load),c.get("a",load)]);expect(load).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(101);await c.get("a",load);expect(load).toHaveBeenCalledTimes(2);
  await c.get("b",load);await c.get("c",load);await c.get("a",load);expect(load).toHaveBeenCalledTimes(5);
  const bad=vi.fn().mockRejectedValue(new Error("offline"));await expect(c.get("x",bad)).rejects.toThrow();await expect(c.get("x",bad)).rejects.toThrow();expect(bad).toHaveBeenCalledTimes(2);
 }finally{vi.useRealTimers();}
});
