import algorithms from "./algorithms.json";
import databases from "./databases.json";
import readiness from "./readiness.json";
import english from "./english.json";
import type { Locale } from "@/i18n/locale";
import { sections } from "../copy";

export type Section = typeof sections[number];
type Text = { question: string; options: string[]; explanation: string };
type Item = Record<Locale, Text> & { topic: number; correct: number[]; audio?: string; transcript?: string };
export type Question = Item & { section: Section; id: string };

const bank: Record<Section, Item[]> = { algorithms, databases, readiness, english };
export const questions: Question[] = sections.flatMap(section =>
  bank[section].map((q, index) => ({ ...q, section, id: section + "-" + index })));
