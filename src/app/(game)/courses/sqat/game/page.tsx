import type { Metadata, Viewport } from "next";
import { Handjet, Pixelify_Sans } from "next/font/google";
import localFont from "next/font/local";
import GameLoader from "@/components/yg/game/GameLoader";

// У Pixelify Sans кириллица нечитаемая («в» похожа на «э»), поэтому он только в латинском логотипе.
const logo = Pixelify_Sans({ subsets: ["latin"], variable: "--sq-logo", display: "swap" });
const pixel = Handjet({ subsets: ["latin", "cyrillic"], variable: "--sq-pixel", display: "swap" });
// Ноль у Handjet с точкой внутри и путается с восьмёркой. В zero.woff2 один знак: «0» с рисунком буквы «O» из того же Handjet (лицензия OFL).
const zero = localFont({ src: "./zero.woff2", weight: "400 700", variable: "--sq-zero", display: "swap", adjustFontFallback: false, declarations: [{ prop: "unicode-range", value: "U+30" }] });
export const metadata: Metadata = { title: "SQAT Quest · YeahGrind" };
export const viewport: Viewport = { themeColor: "#08080D", viewportFit: "cover", width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false };

/** /courses/sqat/game — игра по лекциям 1 и 2. Вне каркаса YgFrame: нужен весь экран и свои жесты. */
export default function Page() {
  return <div className={`${pixel.variable} ${logo.variable} ${zero.variable}`}><GameLoader /></div>;
}
