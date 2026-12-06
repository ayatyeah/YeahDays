import Image from "next/image";
import Link from "next/link";
import { EVENT_COURSES } from "@/lib/events/courses";
import type { FinalStudy } from "@/lib/finalStudy";
import { Icon as YgIcon } from "@/components/yg/Icon";

function PI({ name, size = 18 }: { name: string; size?: number }) {
  return <YgIcon name={name} style={{ width: size, height: size, flex: "none" }} />;
}

export function CourseShelf() {
  if (!EVENT_COURSES.length) return null;
  return (
    <section className="p-course-shelf" aria-labelledby="desk-courses-title">
      <div className="p-desk-section-title">
        <h2 id="desk-courses-title">Ваши курсы</h2>
        <Link href="/events">
          Библиотека
          <PI name="caret-right" size={17} />
        </Link>
      </div>
      <div className="p-folders">
        {EVENT_COURSES.map((course) => (
          <Link key={course.id} href={`/events/courses/${course.id}`} className="p-folder" data-course={course.id}>
            <span className="p-folder-tab" aria-hidden="true" />
            <Image src={course.logo} width={52} height={52} alt="" />
            <span>
              <strong>{course.title}</strong>
              <small>Подготовка к финалу</small>
            </span>
            <PI name="caret-right" size={18} />
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function StudyDesk({ study, onCreate }: { study: FinalStudy | null; onCreate: () => void }) {
  const next = study?.tasks.find((t) => !t.completedAt);
  const complete = Boolean(study && !next);
  const completed = study?.tasks.filter((t) => t.completedAt).length ?? 0;
  return (
    <div className="p-study-desk">
      <header className="p-desk-heading">
        <span className="p-desk-kicker">Учебный стол</span>
        <h1>{study ? "Продолжаем, где остановились" : "Один шаг за раз"}</h1>
        <p>{study ? "Следующее задание уже выбрано." : "Разбери одну идею и попробуй на практике."}</p>
      </header>
      <section className="p-next-session" aria-label="Следующее занятие">
        <div className="p-session-copy">
          <span className="p-session-label">
            <PI name={study?.source === "ai" ? "star-four" : "list-checks"} size={16} />
            {study ? (complete ? "План готов" : "Следующий шаг") : "Сначала план"}
          </span>
          <h2>{next?.title || (complete ? "Все задания выполнены" : "Начнём с того, что хочешь понять")}</h2>
          <p>
            {next
              ? next.instruction
              : complete
                ? "Итоги и выполненные задания можно открыть снова."
                : "Выбери небольшую цель и короткое занятие. Начни с пяти минут."}
          </p>
          {study ? (
            <Link href={complete ? "/progress" : "/learn"} className="f-button">
              {complete ? "Мой прогресс" : "Продолжить"}
              <PI name="arrow-right" size={19} />
            </Link>
          ) : (
            <button className="f-button" type="button" onClick={onCreate}>
              Создать план
              <PI name="arrow-right" size={19} />
            </button>
          )}
        </div>
        {study && (
          <aside className="p-session-progress" aria-label="Прогресс">
            <span className="p-session-label">Прогресс</span>
            <strong>{completed * 10} XP</strong>
            <p>
              {completed}/9 заданий
            </p>
            <progress value={completed} max={9} aria-label="Выполнено заданий" />
            <small>{Math.round((completed / 9) * 100)}% плана</small>
          </aside>
        )}
      </section>
      <CourseShelf />
    </div>
  );
}
