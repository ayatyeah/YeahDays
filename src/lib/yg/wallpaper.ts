import { COURSES, type ElectiveKey } from "./data";
import { dayBlocks, kindEn, roomText, slotsFor } from "./schedule";
import { DAYS_FULL, clock } from "./time";

/**
 * Обои на телефон с расписанием недели. Рисуем на холсте в браузере:
 * 1170×2532 (iPhone), сверху ~30% пусто под часы экрана блокировки,
 * снизу — под жесты/док. Если пар много, всё мельче, но влезает.
 */
export type WallTheme = "dark" | "light";
export type WallDevice = "phone" | "desktop";

const W = 1170, H = 2532, TOP = 760, BOTTOM = 230, PAD = 84;

export async function renderWallpaper(elective: ElectiveKey | null, theme: WallTheme, font: string, device: WallDevice = "phone"): Promise<Blob> {
  if (device === "desktop") return renderDesktop(elective, theme, font);
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d")!;
  const dark = theme === "dark";
  const ink = dark ? "#EDEDEF" : "#1B2030", muted = dark ? "#8E8E99" : "#5D667A", card = dark ? "#16161B" : "#FFFFFF";

  // фон: мягкий градиент + пятна света
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, dark ? "#101018" : "#EEF2FB"); bg.addColorStop(1, dark ? "#07070A" : "#F8F9FD");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of [[180, 420, 620, "#7088FF"], [1000, 1500, 700, "#B79CFF"], [300, 2300, 600, "#4FD1C5"]] as const) {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c + (dark ? "33" : "26")); rg.addColorStop(1, c + "00");
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
  }

  const slots = slotsFor(elective);
  const days = [0, 1, 2, 3, 4, 5].map((d) => ({ d, bl: dayBlocks(d, slots) })).filter((x) => x.bl.length);

  // масштаб: строка пары 100px, заголовок дня 70px, промежуток 34px — ужимаем, если не влезает
  const need = days.reduce((h, x) => h + 70 + x.bl.length * 100 + 34, 0) + 90;
  const k = Math.min(1, (H - TOP - BOTTOM) / need);
  const f = (px: number, w = 600) => `${w} ${Math.round(px * k)}px ${font}`;

  let y = TOP;
  g.fillStyle = muted; g.font = f(30, 600); g.fillText("РАСПИСАНИЕ НЕДЕЛИ", PAD, y); y += 90 * k;

  for (const { d, bl } of days) {
    g.fillStyle = ink; g.font = f(40, 700); g.fillText(DAYS_FULL[d], PAD, y + 40 * k); y += 70 * k;
    for (const b of bl) {
      const c = COURSES[b.c], h = 86 * k, x = PAD, w = W - PAD * 2;
      round(g, x, y, w, h, 22 * k); g.fillStyle = card + (dark ? "E6" : "F2"); g.fill();
      round(g, x, y, 10 * k, h, 5 * k); g.fillStyle = c.color; g.fill();
      g.fillStyle = ink; g.font = f(34, 700); g.fillText(clock(b.s), x + 36 * k, y + 54 * k);
      g.fillStyle = c.color; g.font = f(34, 700); g.fillText(c.code, x + 190 * k, y + 54 * k);
      const codeW = g.measureText(c.code).width;
      g.fillStyle = muted; g.font = f(27, 500);
      const tail = `${kindEn(b.kind)} · ${roomText(b.room)}`;
      g.fillText(clip(g, tail, w - (190 * k + codeW + 60 * k)), x + 190 * k + codeW + 22 * k, y + 53 * k);
      y += 100 * k;
    }
    y += 34 * k;
  }

  g.fillStyle = muted; g.font = f(24, 500); g.globalAlpha = .7;
  g.fillText("YeahGrind", PAD, H - BOTTOM + 40);
  g.globalAlpha = 1;
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("canvas"))), "image/png"));
}

/**
 * Обои на компьютер 2560×1440: неделя колонками Пн–Сб. Слева и снизу —
 * поля под ярлыки и панель задач/док, сетка по центру-справа.
 */
async function renderDesktop(elective: ElectiveKey | null, theme: WallTheme, font: string): Promise<Blob> {
  const DW = 2560, DH = 1440;
  const cv = document.createElement("canvas"); cv.width = DW; cv.height = DH;
  const g = cv.getContext("2d")!;
  const dark = theme === "dark";
  const ink = dark ? "#EDEDEF" : "#1B2030", muted = dark ? "#8E8E99" : "#5D667A", card = dark ? "#16161B" : "#FFFFFF";
  const bg = g.createLinearGradient(0, 0, DW, DH);
  bg.addColorStop(0, dark ? "#101018" : "#EEF2FB"); bg.addColorStop(1, dark ? "#07070A" : "#F8F9FD");
  g.fillStyle = bg; g.fillRect(0, 0, DW, DH);
  for (const [x, y, r, c] of [[500, 300, 900, "#7088FF"], [2200, 500, 900, "#B79CFF"], [1500, 1400, 800, "#4FD1C5"]] as const) {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c + (dark ? "30" : "22")); rg.addColorStop(1, c + "00");
    g.fillStyle = rg; g.fillRect(0, 0, DW, DH);
  }

  const slots = slotsFor(elective);
  const days = [0, 1, 2, 3, 4, 5].map((d) => ({ d, bl: dayBlocks(d, slots) }));
  const left = 300, right = DW - 160, top = 250, bottom = DH - 190, gap = 26;
  const colW = (right - left - gap * 5) / 6;
  const most = Math.max(1, ...days.map((x) => x.bl.length));
  const cardH = Math.min(170, (bottom - top - 90 - (most - 1) * 18) / most);
  const f = (px: number, w = 600) => `${w} ${Math.round(px)}px ${font}`;

  g.fillStyle = muted; g.font = f(28, 600); g.fillText("РАСПИСАНИЕ НЕДЕЛИ", left, top - 70);
  days.forEach(({ d, bl }, i) => {
    const x = left + i * (colW + gap);
    g.fillStyle = ink; g.font = f(38, 700); g.fillText(DAYS_FULL[d], x, top + 10);
    let y = top + 50;
    if (!bl.length) { g.fillStyle = muted; g.font = f(26, 500); g.fillText("Пар нет", x, y + 40); return; }
    for (const b of bl) {
      const c = COURSES[b.c];
      round(g, x, y, colW, cardH, 22); g.fillStyle = card + (dark ? "E6" : "F2"); g.fill();
      round(g, x, y, 9, cardH, 5); g.fillStyle = c.color; g.fill();
      const s = Math.min(1, cardH / 150);
      g.fillStyle = ink; g.font = f(34 * s, 700); g.fillText(`${clock(b.s)}–${clock(b.e)}`, x + 30, y + 50 * s);
      g.fillStyle = c.color; g.font = f(36 * s, 700); g.fillText(clip(g, c.code, colW - 50), x + 30, y + 96 * s);
      if (cardH > 120) { g.fillStyle = muted; g.font = f(24 * s, 500); g.fillText(clip(g, `${kindEn(b.kind)} · ${roomText(b.room)}`, colW - 50), x + 30, y + 134 * s); }
      y += cardH + 18;
    }
  });
  g.fillStyle = muted; g.globalAlpha = .7; g.font = f(24, 500); g.fillText("YeahGrind", left, DH - 110); g.globalAlpha = 1;
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("canvas"))), "image/png"));
}

function round(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
}
function clip(g: CanvasRenderingContext2D, s: string, max: number) {
  if (g.measureText(s).width <= max) return s;
  while (s.length > 1 && g.measureText(s + "…").width > max) s = s.slice(0, -1);
  return s + "…";
}

/** Сохранить: на телефоне — меню «Поделиться» (там «Сохранить изображение»), иначе — скачать файл. */
export async function saveWallpaper(blob: Blob, name = "yeahgrind-raspisanie.png") {
  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "Расписание" }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
