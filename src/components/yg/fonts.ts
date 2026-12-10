import { Geist_Mono, Onest } from "next/font/google";

/** Onest сделан под кириллицу; cyrillic-ext — казахские буквы (ә ғ қ ң ө ұ ү һ і). */
const sans = Onest({ subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--yg-sans", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin", "cyrillic"], variable: "--yg-mono", display: "swap" });

/** Классы с переменными --yg-sans и --yg-mono: ставятся на корень .yg. */
export const ygFonts = `${sans.variable} ${mono.variable}`;
