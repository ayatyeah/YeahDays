import Image from "next/image";
import Link from "next/link";
import { EVENT_COURSES, courseHref } from "@/lib/events/courses";
import { Icon } from "@/components/yg/Icon";
import CourseLink from "@/app/events/courses/kt-m094/CourseLink";
import styles from "./courses.module.css";

export const metadata = { title: "Экзамены и конспекты · YeahGrind" };

export default function EventsPage() {
  return (
    <section className={styles.libCatalog}>
      <header className={styles.libHeader}>
        <span className={styles.libKicker}>Библиотека</span>
        <h1>Экзамены и конспекты</h1>
      </header>
      {!EVENT_COURSES.length && (
        <Link className={styles.libCreate} href="/learn/new">
          Создать маршрут обучения
          <Icon name="caret-right" style={{ width: 18, height: 18, flex: "none" }} />
        </Link>
      )}
      <div className={styles.libGrid}>
        <CourseLink card />
        {EVENT_COURSES.map((course) => (
          <Link
            key={course.id}
            href={courseHref(course.id)}
            className={styles.libCourse}
            data-course={course.id}
          >
            <Image src={course.logo} width={72} height={72} alt="" className={styles.libLogo} />
            <div className={styles.libText}>
              <h2 lang="en">{course.title}</h2>
              <p lang="en">{course.description}</p>
              <span className={styles.libCount}>
                {course.id === "philosophy" ? "Лекции и эссе" : "Лекции и тесты"}
              </span>
            </div>
            <span className={styles.libArrow} aria-hidden="true">
              <Icon name="caret-right" style={{ width: 20, height: 20 }} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
