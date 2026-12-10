import { AsyncTtlCache } from "./asyncTtlCache";
type Counts = { itemId: string; _count: number }[];
export const feedCounts = new AsyncTtlCache<Counts>(10_000);
