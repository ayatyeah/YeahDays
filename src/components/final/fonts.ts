import { Inter, Manrope, Source_Serif_4 } from "next/font/google";
const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-inter", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const reader = Source_Serif_4({ subsets: ["latin", "cyrillic"], variable: "--font-reader", display: "swap", preload: false });
export const legacyFonts = `${inter.variable} ${manrope.variable} ${reader.variable}`;
