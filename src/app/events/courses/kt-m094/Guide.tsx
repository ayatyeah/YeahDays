"use client";

import Link from "next/link";
import { useLocaleStore } from "@/i18n/locale";
import LanguageSwitcher from "@/i18n/LanguageSwitcher";
import styles from "../../courses.module.css";
import ru from "./ru.json";
import kk from "./kk.json";
import en from "./en.json";
import { copy, sections } from "./copy";

const lessons = { ru, kk, en };
const ntc = "https://testcenter.kz/wp-content/uploads/2025/02/";
const samples = {
  algorithms: "Алгоритмы-и-структуры-данных.pdf",
  databases: "Базы-данных.pdf",
  readiness: "Тест-на-определение-готовности-к-обучению-1.zip",
  english: "Иностранный-язык-1.zip",
};

export default function Guide() {
  const locale = useLocaleStore(s => s.locale);
  const t = copy[locale];
  return (
    <article className={styles.outline} lang={locale} data-no-i18n>
      <Link href="/events" className={styles.back}>← {t.library}</Link>
      <header className={styles.courseHeading}>
        <div>
          <p>{t.intro}</p>
          <h1>{t.title}</h1>
          <p>{t.format}</p>
        </div>
      </header>
      <LanguageSwitcher />
      <nav aria-label={t.title} className={styles.moduleFolders}>
        {sections.map((section, i) => <a href={`#${section}`} key={section}>{t.names[i]}</a>)}
      </nav>
      <p className={styles.studyText}>{t.plan}</p>
      <p className={styles.studyText}>{t.guide}</p>
      {sections.map((section, i) => (
        <section key={section} id={section} className={styles.reading}>
          <h2>{t.names[i]}</h2>
          <p>{t.formats[i]}</p>
          <a className={styles.back} href={ntc + samples[section]}>{t.sample} ↗</a>
          {lessons[locale][section].map((lesson, n) => (
            <details key={n}>
              <summary>{lesson.title}</summary>
              <div className={styles.studyText}>
                <p>{lesson.concept}</p>
                <p><strong>{t.practice}</strong><br />{lesson.exercise}</p>
                <details>
                  <summary>{t.solution}</summary>
                  <p>{lesson.solution}</p>
                </details>
              </div>
            </details>
          ))}
        </section>
      ))}
      <section>
        <h2>{t.sources}</h2>
        <ul>
          <li><a className={styles.back} href={ntc + "М094_Информационные-технологии.zip"}>{t.spec} ↗</a></li>
          <li><a className={styles.back} href="https://adilet.zan.kz/rus/docs/V1900018657">{t.rules} ↗</a></li>
          <li><a className={styles.back} href="https://app.testcenter.kz/">{t.mock} ↗</a></li>
        </ul>
      </section>
    </article>
  );
}
