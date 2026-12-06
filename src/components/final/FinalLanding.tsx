"use client";
import { useEffect, useState } from "react";
import { LOCALES, LOCALE_KEY, useLocaleStore, type Locale } from "@/i18n/locale";
import { landingCopy } from "./landingCopy";
import LandingSpace from './LandingSpace';
import { ygFonts } from '../yg/fonts';
import { BtnTex } from '../yg/fx';
import Link from 'next/link';
import { Brand, Icon } from './Brand';
import ThemeSwitch from './ThemeSwitch';
import MicroLessonDemo from './MicroLessonDemo';
import styles from './micro-landing.module.css';
export default function FinalLanding() {
  const [locale, setLocale] = useState<Locale>("ru");
  useEffect(() => {
    // The rest of the app defaults to English. Only adopt an actual saved choice here.
    try {
      if (localStorage.getItem(LOCALE_KEY)) setLocale(useLocaleStore.getState().locale);
    } catch { /* Storage is optional. */ }
  }, []);
  function selectLanguage(next: Locale) {
    setLocale(next);
    useLocaleStore.getState().setLocale(next);
  }
  const t = landingCopy[locale];
  return <div className={`${styles.site} ${ygFonts}`} lang={locale} data-no-i18n>
    <a className="f-skip" href="#main-content">{t.skip}</a>
    <header className={styles.header}><Brand label={t.home}/><nav aria-label={t.nav}><a href="#how-it-works">{t.how}</a><a href="#diploma-project">{t.diploma}</a></nav><div className={styles.headerActions}><select className={styles.language} aria-label={t.language} value={locale} onChange={e => selectLanguage(e.target.value as Locale)}>
      {LOCALES.map(item => <option key={item.id} value={item.id} lang={item.id}>{item.label}</option>)}
    </select><ThemeSwitch lightLabel={t.light} darkLabel={t.dark}/><Link href="/login">{t.login}</Link><a className={styles.smallButton} href="#try-lesson">{t.start}</a></div></header>
    <main id="main-content">
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.scene}><LandingSpace/></div>
        <div className={styles.heroContent} data-hero-content><div className={styles.heroCopy}><h1 id="hero-title">{t.headline}<br/>{t.headlineEnd}</h1><p>{t.tagline}</p><div className={styles.actions}><a className={styles.primary} href="#try-lesson"><BtnTex/><span>{t.startLesson}</span><Icon name="arrow" size={18}/></a><a className={styles.textLink} href="#diploma-project">{t.about}</a></div></div>
      <a className={styles.lessonTile} href="#try-lesson"><span className={styles.tileIcon}><Icon name="book" size={30}/></span><div><strong>{t.course}</strong><span>{t.lessonTitle}</span></div><small><Icon name="clock" size={16}/>{t.duration}</small></a></div></section>
      <section id="how-it-works" className={styles.steps} aria-label={t.howLabel}>{[[t.learn,t.learnText],[t.test,t.testText],[t.repeat,t.repeatText]].map(([title,description],index) => <article key={title}><span><Icon name={["book","check","progress"][index]}/></span><div><h2>{title}</h2><p>{description}</p></div></article>)}</section>
      <MicroLessonDemo t={t}/>
      <section id="diploma-project" className={styles.close} aria-labelledby="diploma-heading">
        <h2 id="diploma-heading">{t.diploma}</h2>
        <p>{t.projectText}</p>
        <Link className={styles.primary} href="/learn/new">{t.pathway}</Link>
      </section>
    </main>
    <footer className={styles.footer}><Brand label={t.home}/><span>{t.credit}</span><nav aria-label={t.footer}><Link href="/research">{t.research}</Link><Link href="/privacy">{t.privacy}</Link><Link href="/terms">{t.terms}</Link></nav></footer>
  </div>;
}
