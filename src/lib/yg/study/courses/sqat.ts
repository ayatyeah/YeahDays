/**
 * SQAT (Software Quality Assurance and Testing): конспекты и тесты.
 * Лекция 1 собрана из трёх файлов в ./sqat/ по порядку слайдов, лекция 2 — из stlc.ts и strategies.ts.
 * planned — темы по неделям силлабуса.
 */

import type { CourseMaterials, Question } from "../types";
import * as basics from "./sqat/basics";
import * as typesBox from "./sqat/types-box";
import * as bugs from "./sqat/bugs";
import * as stlc from "./sqat/stlc";
import * as strategies from "./sqat/strategies";

// последняя часть basics (термины и роли, слайды 55–57) идёт в конце лекции
const PARTS = [...basics.PARTS.slice(0, -1), ...typesBox.PARTS, ...bugs.PARTS, ...basics.PARTS.slice(-1)];
const L1: Question[][] = [basics.QUESTIONS, typesBox.QUESTIONS, bugs.QUESTIONS];
const L2: Question[][] = [stlc.QUESTIONS, strategies.QUESTIONS];
const every = (n: number, from: number) => (g: Question[]) => g.filter((_, i) => i % n === from);

export const SQAT: CourseMaterials = {
  course: "sqat",
  lectures: [
    { title: "SQA Fundamentals & Testing Types", parts: PARTS, questions: L1.flat() },
    { title: "STLC & Testing Strategies", parts: [...stlc.PARTS, ...strategies.PARTS], questions: L2.flat() },
    null, null, null, null, null, null, null, null,
  ],
  planned: [
    "SQA Fundamentals & Testing Types",
    "STLC & Testing Strategies",
    "Selenium WebDriver",
    "Advanced Selenium",
    "TestNG, Logging & Reporting",
    "Cross-browser, Data-driven & Keyword-driven Testing",
    "Database & Performance Testing",
    "API Testing",
    "BDD & Cucumber",
    "Revision",
  ],
  // термин, встречающийся в двух блоках, берётся один раз
  terms: [...basics.TERMS, ...typesBox.TERMS, ...bugs.TERMS, ...stlc.TERMS, ...strategies.TERMS].filter((t, i, all) => all.findIndex((x) => x.term === t.term) === i),
  mock: {
    name: "Пробный тест по лекциям 1 и 2",
    minutes: 40,
    // каждый третий вопрос лекции 1 и каждый второй лекции 2: обеих примерно поровну
    questions: [...L1.flatMap(every(3, 0)), ...L2.flatMap(every(2, 1))],
  },
};
