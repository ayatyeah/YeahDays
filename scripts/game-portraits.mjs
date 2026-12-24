/** Пиксельные портреты для игры SQAT из персонажей public/cast: голова → 56×56, 22 цвета. */
import sharp from "sharp";
const OUT = "public/games/sqat";
// [файл, имя, кроп головы в долях ширины: x, y, сторона]
const LIST = [
  ["mentor-explain", "mentor"], ["mentor-cheer", "mentor-cheer"], ["mentor-think", "mentor-think"], ["mentor-point", "mentor-point"],
  ["student-ask", "hero"], ["student-aha", "hero-aha"], ["student-confused", "hero-confused"],
  ["developer-talk", "dev"], ["tester-talk", "tester"], ["product-owner-talk", "po"], ["customer-talk", "customer"], ["scrum-master-talk", "sm"], ["sponsor-talk", "sponsor"], ["finance-talk", "finance"], ["functional-manager-talk", "fm"],
];
for (const [src, name] of LIST) {
  const trimmed = await sharp(`public/cast/${src}.webp`).trim().png().toBuffer();
  const { width: w, height: h } = await sharp(trimmed).metadata();
  // центр головы — центр масс непрозрачных пикселей в верхних 25%
  const raw = await sharp(trimmed).ensureAlpha().raw().toBuffer();
  let sx = 0, n = 0;
  for (let y = 0; y < h * 0.22; y += 3) for (let x = 0; x < w; x += 3) if (raw[(y * w + x) * 4 + 3] > 128) { sx += x; n++; }
  const cx = n ? sx / n : w / 2, side = Math.round(Math.min(w, h * 0.5));
  const left = Math.max(0, Math.min(w - side, Math.round(cx - side / 2)));
  const small = await sharp(trimmed).extract({ left, top: 0, width: side, height: side }).resize(56, 56, { kernel: "lanczos3" }).modulate({ saturation: 1.15 }).ensureAlpha().raw().toBuffer();
  for (let i = 3; i < small.length; i += 4) small[i] = small[i] > 120 ? 255 : 0;
  await sharp(small, { raw: { width: 56, height: 56, channels: 4 } }).png({ palette: true, colours: 22, dither: 0.35 }).toFile(`${OUT}/${name}.png`);
}
const cells = await Promise.all(LIST.map(async ([, n], i) => ({ input: await sharp(`${OUT}/${n}.png`).resize(168, 168, { kernel: "nearest" }).toBuffer(), left: (i % 5) * 172, top: Math.floor(i / 5) * 172 })));
await sharp({ create: { width: 860, height: 516, channels: 4, background: "#1c1c26" } }).composite(cells).png().toFile(process.argv[2] ?? "/dev/null");
