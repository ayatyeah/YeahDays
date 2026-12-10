"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LOCALES, LOCALE_KEY, useLocaleStore, type Locale } from "@/i18n/locale";
import { YgMark } from "../yg/Icon";
import { ygFonts } from "../yg/fonts";
import { Brand, Icon } from "./Brand";
import HeroLogo from "./HeroLogo";
import LandingNav from "./LandingNav";
import MicroLessonDemo from "./MicroLessonDemo";
import { landingCopy } from "./landingCopy";
import styles from "./micro-landing.module.css";

export default function FinalLanding() {
  const [locale, setLocale] = useState<Locale>("ru");
  const [dark, setDark] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(LOCALE_KEY)) setLocale(useLocaleStore.getState().locale);
    } catch { /* Storage is optional. */ }
  }, []);

  function selectLanguage(next: Locale) {
    setLocale(next);
    useLocaleStore.getState().setLocale(next);
  }

  const t = landingCopy[locale];
  const sections: [string, string][] = [
    ["#how-it-works", t.how],
    ["#try-lesson", t.lessonTitle],
    ["#diploma-project", t.diploma],
  ];
  const steps = [
    [t.learn, t.learnText, "book"],
    [t.test, t.testText, "check"],
    [t.repeat, t.repeatText, "progress"],
  ];

  return <div className={`${styles.site} ${ygFonts}`} lang={locale} data-dark={dark} data-no-i18n>
    <a className={styles.skip} href="#main-content">{t.skip}</a>
    <header className={styles.header}>
      <div className={styles.masthead}>
        <Brand label={t.home} />
        <div className={styles.headerActions}>
          <select className={styles.language} aria-label={t.language} value={locale} onChange={e => selectLanguage(e.target.value as Locale)}>
            {LOCALES.map(item => <option key={item.id} value={item.id} lang={item.id}>{item.label}</option>)}
          </select>
          <button type="button" className={styles.theme} onClick={() => setDark(value => !value)} aria-label={dark ? t.light : t.dark}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
              {dark ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></> : <path d="M20.5 13.4A8.7 8.7 0 0 1 10.6 3.5 8.8 8.8 0 1 0 20.5 13.4Z" />}
            </svg>
          </button>
          <Link href="/login" className={styles.login}>{t.login}</Link>
          <LandingNav locale={locale} label={t.nav} sections={sections} />
        </div>
      </div>
    </header>
    <main id="main-content">
      <section id="top" className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.intro} aria-hidden="true">
          <span className={styles.introMark}><YgMark size={176} /></span>
        </div>
        <div className={styles.heroContent} data-hero-content>
          <div className={styles.heroCopy}>
            <h1 id="hero-title"><span>{t.headline}</span><span>{t.headlineEnd}</span></h1>
            <p>{t.tagline}</p>
            <a className={styles.primary} href="#try-lesson">{t.startLesson}<Icon name="arrow" size={19} /></a>
          </div>
          <div className={styles.stage}>
            <div className={styles.stageFrame} aria-hidden="true" />
            <div className={styles.stageDial} aria-hidden="true" />
            <HeroLogo locale={locale} />
          </div>
        </div>
        <div className={styles.heroFoot}>
          <a href="#how-it-works">{t.how}<span aria-hidden="true">↓</span></a>
          <a className={styles.lessonIndex} href="#try-lesson"><Icon name="book" size={17} /><span>{t.lessonTitle}</span><small>{t.duration}</small></a>
        </div>
      </section>
      <section id="how-it-works" className={styles.steps} aria-label={t.howLabel}>
        <header className={styles.sectionHead}><h2>{t.how}</h2></header>
        {steps.map(([title, description, icon], index) =>
          <article key={title}>
            <div className={styles.stepMarker} aria-hidden="true"><span>{String(index + 1).padStart(2, "0")}</span><Icon name={icon} size={23} /></div>
            <div><h3>{title}</h3><p>{description}</p></div>
          </article>
        )}
      </section>
      <div className={styles.lessonBand}><MicroLessonDemo t={t} /></div>
      <section id="diploma-project" className={styles.close} aria-labelledby="diploma-heading">
        <div className={styles.closeInner}>
          <div><h2 id="diploma-heading">{t.diploma}</h2><p>{t.projectText}</p><Link className={styles.primary} href="/learn/new">{t.pathway}<Icon name="arrow" size={18} /></Link></div>
          <span className={styles.closeMark} aria-hidden="true"><YgMark size={230} /></span>
        </div>
      </section>
    </main>
    <footer className={styles.footer}>
      <Brand label={t.home} /><span>{t.credit}</span>
      <nav aria-label={t.footer}><Link href="/research">{t.research}</Link><Link href="/privacy">{t.privacy}</Link><Link href="/terms">{t.terms}</Link></nav>
    </footer>
  </div>;
}
