import { isLmsDeadline } from "@/lib/lmsEventKind";
import { COURSES, type CourseKey } from "./data";

/** Поля задачи, которые нужны дедлайнам (полная форма — Todo в useUserStore). */
export interface DeadlineTodo {
  id: string;
  title: string;
  date: string;
  hour?: number;
  minute?: number;
  source?: "lms";
  done: boolean;
  repeat?: unknown;
}

export interface Deadline {
  id: string;
  /** дата задачи, нужна для toggleTodo */
  date: string;
  title: string;
  /** ключ курса текущего семестра или null, если курс не узнали */
  course: CourseKey | null;
  courseLabel: string;
  color: string;
  due: Date;
  done: boolean;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9а-яё]+/g, " ").trim();

/** Название курса из Moodle → курс текущего семестра. */
export function matchCourse(raw: string): CourseKey | null {
  const n = norm(raw);
  if (!n) return null;
  for (const [key, c] of Object.entries(COURSES) as [CourseKey, (typeof COURSES)[CourseKey]][]) {
    const name = norm(c.name), short = norm(c.short);
    if (n === name || n.includes(name) || name.includes(n) || n.includes(short)) return key;
  }
  return null;
}

/**
 * «Software Architecture: Assignment 2 is due» → курс и короткое название.
 * Формат задаёт синк календаря LMS (todoTitle в lmsCalendar.ts).
 */
export function splitTitle(title: string): { course: string; title: string } {
  const i = title.indexOf(": ");
  const course = i > 0 ? title.slice(0, i).trim() : "";
  const rest = (i > 0 ? title.slice(i + 2) : title).trim();
  const clean = rest.replace(/\s+is due$/i, "").replace(/\s+should be completed$/i, "").trim();
  return { course, title: clean || rest || title };
}

/** Дедлайны из задач: только то, что пришло из LMS, без посещаемости. */
export function toDeadlines(todos: readonly DeadlineTodo[]): Deadline[] {
  return todos
    .filter((t) => !t.repeat && isLmsDeadline(t))
    .map((t) => {
      const parts = splitTitle(t.title);
      const course = matchCourse(parts.course);
      const [y, mo, d] = t.date.split("-").map(Number);
      const due = t.hour === undefined
        ? new Date(y, mo - 1, d, 23, 59)
        : new Date(y, mo - 1, d, t.hour, t.minute ?? 0);
      return {
        id: t.id,
        date: t.date,
        title: parts.title,
        course,
        courseLabel: course ? `${COURSES[course].code} · ${COURSES[course].short}` : parts.course || "LMS",
        color: course ? COURSES[course].color : "#A1A1AA",
        due,
        done: t.done,
      };
    })
    .filter((x) => !Number.isNaN(x.due.getTime()));
}
