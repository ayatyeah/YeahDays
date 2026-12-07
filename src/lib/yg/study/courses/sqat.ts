/**
 * SQAT (Software Quality Assurance and Testing): конспекты и тесты.
 * Лекция 1 собрана из трёх файлов в ./sqat/ по порядку слайдов.
 * planned — темы по неделям силлабуса.
 */

import type { CourseMaterials, Question } from "../types";
import * as basics from "./sqat/basics";
import * as typesBox from "./sqat/types-box";
import * as bugs from "./sqat/bugs";

// последняя часть basics (термины и роли, слайды 55–57) идёт в конце лекции
const PARTS = [...basics.PARTS.slice(0, -1), ...typesBox.PARTS, ...bugs.PARTS, ...basics.PARTS.slice(-1)];
const GROUPS: Question[][] = [basics.QUESTIONS, typesBox.QUESTIONS, bugs.QUESTIONS];

export const SQAT: CourseMaterials = {
  course: "sqat",
  lectures: [
    { title: "SQA Fundamentals & Testing Types", parts: PARTS, questions: GROUPS.flat() },
    null, null, null, null, null, null, null, null, null,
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
  terms: [...basics.TERMS, ...typesBox.TERMS, ...bugs.TERMS].filter((t, i, all) => all.findIndex((x) => x.term === t.term) === i),
  mock: {
    name: "Пробный тест по лекции 1",
    minutes: 30,
    // каждый второй вопрос из каждого блока: все темы поровну
    questions: GROUPS.flatMap((g) => g.filter((_, i) => i % 2 === 0)),
  },
};
