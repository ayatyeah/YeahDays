/** Monotonic progress: offline devices may add reads and improve scores, not erase them. */
export interface StudyProgress {
  read: Record<string, number[]>;
  best: Record<string, number>;
  mockBest: Record<string, number>;
}
export const emptyStudyProgress = (): StudyProgress => ({ read: {}, best: {}, mockBest: {} });
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const keyOk = (s: string) => /^[a-z0-9_-]{1,60}(?::\d{1,4})?$/.test(s);
export function normalizeStudyProgress(raw: unknown): StudyProgress {
  const out = emptyStudyProgress();
  if (!record(raw)) return out;
  for (const kind of ["read", "best", "mockBest"] as const) {
    if (!record(raw[kind])) continue;
    for (const [key, value] of Object.entries(raw[kind]).sort(([a], [b]) => a.localeCompare(b)).slice(0, 500)) {
      if (!keyOk(key)) continue;
      if (kind === "read") {
        if (Array.isArray(value)) out.read[key] = [...new Set(value.filter((v): v is number => Number.isInteger(v) && v >= 0 && v < 1000))].sort((a, b) => a - b).slice(0, 256);
      } else if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100) out[kind][key] = Math.round(value);
    }
  }
  return out;
}
export function mergeStudyProgress(a: unknown, b: unknown): StudyProgress {
  const left = normalizeStudyProgress(a), right = normalizeStudyProgress(b);
  for (const [key, parts] of Object.entries(right.read)) left.read[key] = [...new Set([...(left.read[key] ?? []), ...parts])].sort((x, y) => x - y).slice(0, 256);
  for (const kind of ["best", "mockBest"] as const) for (const [key, score] of Object.entries(right[kind])) left[kind][key] = Math.max(score, left[kind][key] ?? 0);
  return normalizeStudyProgress(left);
}
