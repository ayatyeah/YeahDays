/**
 * Данные нового интерфейса: курсы текущего семестра, расписание группы,
 * праздники и архив прошлых курсов.
 *
 * Расписание одно на каждую неделю (без чередования недель 1/2). По датам
 * меняются только события академического календаря — праздники и каникулы.
 * Пока это одна группа пользователя; когда появятся другие группы, этот
 * файл станет источником по умолчанию, а не единственным.
 */

export type CourseKey = "sqat" | "sa" | "isf" | "cp" | "ent" | "te";
export type ElectiveKey = "ent" | "te";

export interface Course {
  code: string;
  short: string;
  name: string;
  color: string;
  teachers: string;
  lec: string;
  prac: string;
}

export const COURSES: Record<CourseKey, Course> = {
  sqat: { code: "SQAT", short: "Software QA & Testing", name: "Software Quality Assurance and Testing", color: "#7AA2F7", teachers: "Kanatova Aliya", lec: "Kanatova Aliya", prac: "Kanatova Aliya" },
  sa: { code: "SA", short: "Software Architecture", name: "Software Architecture", color: "#B79CFF", teachers: "Abdullah Lili · Bekdaulet Shapigulin", lec: "Abdullah Lili", prac: "Bekdaulet Shapigulin" },
  isf: { code: "ISF", short: "Information Security", name: "Information Security Fundamentals", color: "#F0A35E", teachers: "Samat Kamshat", lec: "онлайн-курс в LMS", prac: "Samat Kamshat" },
  cp: { code: "CP", short: "Capstone Project", name: "Capstone Project", color: "#4FD1C5", teachers: "Ai- Sana · Zunimova Gulnaz", lec: "Ai- Sana", prac: "Zunimova Gulnaz" },
  ent: { code: "ENT", short: "Entrepreneurship", name: "Entrepreneurship", color: "#F38BB5", teachers: "Smagulova K. · Salykova L.", lec: "Smagulova K.", prac: "Salykova L." },
  te: { code: "TE", short: "Tech Entrepreneurship", name: "Technological Entrepreneurship", color: "#F38BB5", teachers: "Nurguzhina Assel · Shalabayeva Aikyn", lec: "Nurguzhina Assel", prac: "Shalabayeva Aikyn" },
};

export const CORE_COURSES: CourseKey[] = ["sa", "sqat", "isf", "cp"];
/** Порядок «по расписанию» на странице курсов. */
export const SCHEDULE_ORDER: CourseKey[] = ["sqat", "sa", "isf", "cp"];
export const ELECTIVE_KEYS: ElectiveKey[] = ["ent", "te"];

export const LECTURE = "Лекция";
export const PRACTICE = "Практика";
export const TEAMS = "Teams";
export const LMS = "LMS";

export type ClassKind = typeof LECTURE | typeof PRACTICE;

/** [день 0=Пн…5=Сб, начало, конец, курс, секция, вид, аудитория «кабинет · корпус» | Teams | LMS] */
export type Slot = readonly [number, string, string, CourseKey, string, ClassKind, string];

export const BASE: readonly Slot[] = [
  [0, "08:00", "08:50", "sqat", "P58", PRACTICE, "IEC-302 · IEC"], [0, "09:00", "09:50", "sqat", "P58", PRACTICE, "IEC-302 · IEC"],
  [0, "11:00", "11:50", "sa", "P72", PRACTICE, "C1.3.340P · Главный"],
  [0, "14:00", "14:50", "cp", "L32", LECTURE, LMS], [0, "15:00", "15:50", "cp", "L32", LECTURE, LMS],
  [1, "09:00", "09:50", "sa", "L39", LECTURE, TEAMS], [1, "10:00", "10:50", "sa", "L39", LECTURE, TEAMS],
  [1, "11:00", "11:50", "isf", "P84", PRACTICE, "208P · Коркем"], [1, "12:00", "12:50", "isf", "P84", PRACTICE, "208P · Коркем"],
  [1, "18:00", "18:50", "cp", "P65", PRACTICE, "C1.3.255L · Главный"], [1, "19:00", "19:50", "cp", "P65", PRACTICE, "C1.3.255L · Главный"],
  [3, "08:00", "08:50", "isf", "L51", LECTURE, LMS], [3, "09:00", "09:50", "isf", "L51", LECTURE, LMS],
  [4, "08:00", "08:50", "sqat", "L32", LECTURE, "303L · Коркем"], [4, "09:00", "09:50", "sqat", "L32", LECTURE, "303L · Коркем"],
  [4, "10:00", "10:50", "sa", "L39", LECTURE, TEAMS],
  [4, "12:00", "12:50", "sqat", "P58", PRACTICE, "C1.1.326 · Главный"],
  [4, "14:00", "14:50", "isf", "P84", PRACTICE, "C1.1.327 lab · Главный"],
  [4, "15:00", "15:50", "cp", "P65", PRACTICE, "C1.1.357K · Главный"],
  [5, "12:00", "12:50", "sa", "P72", PRACTICE, "C1.2.124 Cisco · Главный"], [5, "13:05", "13:55", "sa", "P72", PRACTICE, "C1.2.124 Cisco · Главный"],
];

export const ELECTIVES: Record<ElectiveKey, readonly Slot[]> = {
  ent: [
    [0, "12:00", "12:50", "ent", "P383", PRACTICE, "C1.3.235L · Главный"], [0, "13:05", "13:55", "ent", "P383", PRACTICE, "C1.3.235L · Главный"],
    [1, "15:00", "15:50", "ent", "P383", PRACTICE, "C1.1.239K · Главный"],
    [5, "10:00", "10:50", "ent", "L316", LECTURE, "C1.3.370L · Главный"], [5, "11:00", "11:50", "ent", "L316", LECTURE, "C1.3.370L · Главный"],
  ],
  te: [[0, "16:00", "16:50", "te", "P436", PRACTICE, "C1.2.230P · Главный"], [0, "17:00", "17:50", "te", "P436", PRACTICE, "C1.2.230P · Главный"]],
};

export type HolidayKey = "indep" | "ny" | "xmas" | "vac";

export interface Holiday {
  key: HolidayKey;
  name: string;
  /** включительно, YYYYMMDD */
  from: number;
  to: number;
  /** иконка Phosphor без суффикса -f */
  ic: string;
  hc: string;
}

/** Только настоящие выходные: контрольные недели и сессию не показываем. */
export const HOLIDAYS: readonly Holiday[] = [
  { key: "indep", name: "Independence Day", from: 20261216, to: 20261216, ic: "sun-horizon", hc: "#FFD23F" },
  { key: "ny", name: "New Year", from: 20270101, to: 20270102, ic: "tree-evergreen", hc: "#DCEBFF" },
  { key: "xmas", name: "Christmas", from: 20270107, to: 20270107, ic: "star-four", hc: "#FFC36B" },
  { key: "vac", name: "Vacation", from: 20270301, to: 20270306, ic: "island", hc: "#FFC36B" },
];

export const ACCENTS: readonly (readonly [string, string])[] = [
  ["#7088FF", "Ультрамарин"],
  ["#B8F25A", "Лайм"],
  ["#5EE6D0", "Мята"],
  ["#FFB86B", "Абрикос"],
];
