export const clockOf = (s: number) => { const t = Math.max(0, Math.floor(Number.isFinite(s) ? s : 0)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, x = String(t % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };
export const minutesOf = (s: number) => Math.max(1, Math.round(s / 60));
