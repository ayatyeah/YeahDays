"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import MockScores from "./practice/MockScores";
import { practiceCopy } from "./practice/ui";
import practiceStyles from "./practice/practice.module.css";
import { useLocaleStore } from "@/i18n/locale";
import LanguageSwitcher from "@/i18n/LanguageSwitcher";
import styles from "../../courses.module.css";
import ru from "./ru.json";
import kk from "./kk.json";
import en from "./en.json";
import { copy, ktPath, sections } from "./copy";

import { resources } from "./resources";

const Practice = dynamic(() => import("./practice/Practice"));
const lessons = { ru, kk, en };
type Section = typeof sections[number];

export default function Guide({ section, topic, practice }: { section?: Section; topic?: number; practice: boolean }) {
  const locale = useLocaleStore(s => s.locale);
  const t = copy[locale];
  const subjectIndex = section ? sections.indexOf(section) : -1;
  const subjectName = t.names[subjectIndex];
  const topics = section ? lessons[locale][section] : [];
  const lesson = topic ? topics[topic - 1] : undefined;
  const subjectUrl = ktPath + "?subject=" + section;
  const pt = practiceCopy[locale];
  const isTraining = practice && (!section || Boolean(lesson));
  const topicUrl = subjectUrl + "&topic=" + topic;
  return (
    <article className={styles.outline} lang={locale} data-no-i18n>
      <nav className={styles.folderTrail} aria-label={t.title}>
        <Link href="/events">{t.library}</Link>
        {(section || isTraining) && <><span>›</span><Link href={ktPath}>{t.title}</Link></>}
        {lesson && <><span>›</span><Link href={subjectUrl}>{subjectName}</Link></>}
        {isTraining && lesson && <><span>›</span><Link href={topicUrl}>{lesson.title}</Link></>}
      </nav>
      <LanguageSwitcher />
      <header className={styles.courseHeading}>
        <div><p>{section ? t.title : t.intro}</p>
          <h1>{isTraining ? (lesson ? pt.topic : pt.title) : (lesson?.title ?? subjectName ?? t.title)}</h1>
          {!lesson && !isTraining && <p>{section ? t.formats[subjectIndex] : t.format}</p>}
        </div>
      </header>
      {isTraining ? <Practice locale={locale} section={section} topic={lesson ? topic : undefined} names={lessons[locale]} /> : <>
      {!section && <section className={practiceStyles.panel}>
        <h2>{pt.target}</h2><p>{pt.targetText}</p>
        <h3>{pt.title}</h3><p>{pt.intro}</p><Link className={practiceStyles.launch} href={ktPath + "?mode=practice"}>{pt.start}</Link>
      </section>}
      {!lesson && <nav aria-label={section ? subjectName : t.title} className={styles.ktFolders}>
        {section ? topics.map((item, i) => <Link key={i} href={subjectUrl + "&topic=" + (i + 1)}>
          {item.title}
        </Link>) : sections.map((key, i) => <Link key={key} href={ktPath + "?subject=" + key}>
          {t.names[i]}<small>{lessons[locale][key].length}</small>
        </Link>)}
      </nav>}
      {lesson && <section className={styles.reading}>
        <p>{lesson.concept}</p>
        <h2>{t.practice}</h2><p>{lesson.exercise}</p>
        <details key={section + "-" + topic}><summary>{t.solution}</summary><p>{lesson.solution}</p></details>
        <p><Link className={styles.back} href={topicUrl + "&mode=practice"}>{pt.topic} →</Link></p>
      </section>}
      {section && !lesson && <a className={styles.back} href={resources.samples[section]}>{t.sample} ↗</a>}
      {!section && <>
        <MockScores locale={locale} />
        <p className={styles.studyText}>{t.plan}</p>
        <p className={styles.studyText}>{t.guide}</p>
      <section>
        <h2>{t.sources}</h2>
        <ul>
          <li><a className={styles.back} href={resources.format}>{t.officialFormat} ↗</a></li>
          <li><a className={styles.back} href={resources.spec}>{t.spec} ↗</a></li>
          <li><a className={styles.back} href={resources.rules}>{t.rules} ↗</a></li>
          <li><a className={styles.back} href={resources.mock}>{t.mock} ↗</a></li>
        </ul>
      </section></>}
      </>}
    </article>
  );
}
