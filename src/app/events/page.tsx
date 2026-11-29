import Image from "next/image";
import Link from "next/link";
import { EVENT_COURSES, courseHref } from "@/lib/events/courses";
import styles from "./courses.module.css";

export default function EventsPage() {
  return <section className={styles.catalog} lang="en" data-no-i18n>
    <header className={styles.header}><span className="f-section-kicker">Your learning library</span><h1>Your course library.</h1><p>{EVENT_COURSES.length ? 'Choose a course to explore its lessons.' : 'No courses are currently listed. Start a learning pathway with a subject of your choice.'}</p></header>
    {!EVENT_COURSES.length && <Link className="f-button" href="/learn/new">Create a learning pathway →</Link>}
    <div className={styles.grid}>{EVENT_COURSES.map(course => <Link key={course.id} href={courseHref(course.id)} className={styles.course} data-course={course.id}>
      <Image src={course.logo} width={72} height={72} alt="" className={styles.logo} />
      <div className={styles.text}><h2 lang="en">{course.title}</h2><p>{course.description}</p><span className={styles.count}>{course.id === 'philosophy' ? 'Lectures & essay practice' : 'Lectures & tests'}</span></div>
      <span className={styles.arrow} aria-hidden="true">→</span>
    </Link>)}</div>
  </section>;
}
