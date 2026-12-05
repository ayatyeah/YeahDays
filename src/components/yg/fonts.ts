import { Geist, Geist_Mono } from "next/font/google";

const sans = Geist({ subsets: ["latin", "cyrillic"], variable: "--yg-sans", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin", "cyrillic"], variable: "--yg-mono", display: "swap" });

/** Классы с переменными --yg-sans и --yg-mono: ставятся на корень .yg. */
export const ygFonts = `${sans.variable} ${mono.variable}`;
