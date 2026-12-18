import type { CourseKey } from "@/lib/yg/data";
import {
  LMS_COURSES, LMS_COURSE_SNAPSHOT_DATE, lmsActivityUrl, lmsCourseUrl, lmsSectionUrl,
} from "@/lib/yg/lmsCourses";
import styles from "./course-lms.module.css";

const dateFormat = new Intl.DateTimeFormat("ru-KZ", { dateStyle: "medium", timeZone: "UTC" });

function formatDate(value: string) {
  return dateFormat.format(new Date(value + "T00:00:00Z"));
}

const typeLabel = {
  assignment: "Задание",
  attendance: "Посещаемость",
  file: "Файл",
  folder: "Папка",
  forum: "Форум",
  link: "Ссылка",
  quiz: "Тест",
};

export default function CourseLms({ id }: { id: CourseKey }) {
  const course = LMS_COURSES[id];
  if (!course) return null;

  return (
    <section className={styles.root} aria-labelledby="course-lms" lang="ru">
      <header className={styles.header}>
        <div>
          <h2 id="course-lms">Материалы LMS AITU</h2>
          <p>По состоянию на <time dateTime={LMS_COURSE_SNAPSHOT_DATE}>{formatDate(LMS_COURSE_SNAPSHOT_DATE)}</time></p>
        </div>
        <a href={lmsCourseUrl(course.moodleId)} target="_blank" rel="noreferrer">
          Открыть курс в LMS <span aria-hidden="true">↗</span>
        </a>
      </header>
      <div className={styles.sections}>
        {course.sections.map(([sectionId, items, note], week) => (
          <details key={sectionId} className={styles.section} open={week <= 1}>
            <summary>{week === 0 ? "Общие материалы" : "Неделя " + week}</summary>
            {note && <p className={styles.note} lang="en">{note}</p>}
            {week === 0 && course.onlineLectures && (
              <a className={styles.sectionLink} href={course.onlineLectures} target="_blank" rel="noreferrer">
                Видеолекции и квизы AITU <span aria-hidden="true">↗</span>
              </a>
            )}
            {items.length > 0 && (
              <ul className={styles.items}>
                {items.map(([type, activityId, title, info]) => (
                  <li key={activityId}>
                    <div className={styles.itemHeader}>
                      <a href={lmsActivityUrl(type, activityId)} target="_blank" rel="noreferrer" lang="en">
                        {title} <span aria-hidden="true">↗</span>
                      </a>
                      <span className={styles.type}>{typeLabel[type]}</span>
                    </div>
                    {info?.due && (
                      <p>Срок в LMS <time dateTime={info.due}>{formatDate(info.due.slice(0, 10))} · {info.due.slice(11)}</time></p>
                    )}
                    {info?.description && <p lang="en">{info.description}</p>}
                    {info?.files?.length ? <p lang="en">{info.files.join(" · ")}</p> : null}
                  </li>
                ))}
              </ul>
            )}
            {week === 0 && (
              <>
                <p className={styles.note}><strong>Доступ к финальным экзаменам</strong></p>
                <p className={styles.note} lang="en">{course.examAccess}</p>
              </>
            )}
            <a className={styles.sectionLink} href={lmsSectionUrl(sectionId)} target="_blank" rel="noreferrer">
              Открыть раздел в LMS <span aria-hidden="true">↗</span>
            </a>
          </details>
        ))}
      </div>
    </section>
  );
}
