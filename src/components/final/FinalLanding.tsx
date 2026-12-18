"use client";

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { LOCALES, LOCALE_KEY, useLocaleStore, type Locale } from "@/i18n/locale";
import { YgMark } from "../yg/Icon";
import { BtnTex, reducedMotion, spotMove } from "../yg/fx";
import { ygFonts } from "../yg/fonts";
import { Brand, Icon } from "./Brand";
import HeroLogo from "./HeroLogo";
import LandingBar from "./LandingBar";
import LandingNav from "./LandingNav";
import LandingOrnament from "./LandingOrnament";
import LandingSpace from "./LandingSpace";
import { LiveTitle, LiveWords, useReveal } from "./LiveText";
import MicroLessonDemo from "./MicroLessonDemo";
import { landingCopy } from "./landingCopy";
import styles from "./micro-landing.module.css";

const THEME_KEY = "yg-landing-theme";
const STEP_ART = ["ROSETTE", "CROSS", "WINGS"] as const;

export default function FinalLanding() {
  const [locale, setLocale] = useState<Locale>("ru");
  const [dark, setDark] = useState(false);
  const root = useReveal();
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(LOCALE_KEY)) setLocale(useLocaleStore.getState().locale);
      const saved = localStorage.getItem(THEME_KEY);
      setDark(saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches);
    } catch { /* Storage is optional. */ }
  }, []);

  /** Новая тема раскрывается кругом от кнопки; без поддержки или анимаций — сразу. */
  function switchTheme(event: MouseEvent<HTMLButtonElement>) {
    const next = !dark;
    try { localStorage.setItem(THEME_KEY, next ? "dark" : "light"); } catch { /* Storage is optional. */ }
    if (!document.startViewTransition || reducedMotion()) { setDark(next); return; }
    const box = event.currentTarget.getBoundingClientRect();
    document.documentElement.style.setProperty("--tx", `${box.left + box.width / 2}px`);
    document.documentElement.style.setProperty("--ty", `${box.top + box.height / 2}px`);
    document.startViewTransition(() => flushSync(() => setDark(next)));
  }

  /** Логотип наклоняется вслед за курсором. */
  function tilt(event: PointerEvent<HTMLElement>) {
    const box = stage.current;
    if (!box || event.pointerType !== "mouse") return;
    box.style.setProperty("--rx", ((event.clientY / window.innerHeight - 0.5) * -14).toFixed(1) + "deg");
    box.style.setProperty("--ry", ((event.clientX / window.innerWidth - 0.5) * 20).toFixed(1) + "deg");
  }

  function selectLanguage(next: Locale) {
    setLocale(next);
    useLocaleStore.getState().setLocale(next);
  }

  const t = landingCopy[locale];
  const theme = dark ? "dark" : "light";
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

  return <div ref={root} className={`${styles.site} ${ygFonts}`} lang={locale} data-dark={dark} data-no-i18n>
    <a className={styles.skip} href="#main-content">{t.skip}</a>
    <LandingBar home={t.home} label={t.nav} sections={sections}>
      <select className={styles.language} aria-label={t.language} value={locale} onChange={e => selectLanguage(e.target.value as Locale)}>
        {LOCALES.map(item => <option key={item.id} value={item.id} lang={item.id}>{item.label}</option>)}
      </select>
      <button type="button" className={styles.theme} onClick={switchTheme} aria-label={dark ? t.light : t.dark}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
          {dark ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></> : <path d="M20.5 13.4A8.7 8.7 0 0 1 10.6 3.5 8.8 8.8 0 1 0 20.5 13.4Z" />}
        </svg>
      </button>
      <Link href="/login" className={styles.login}>{t.login}</Link>
      <LandingNav locale={locale} label={t.nav} sections={sections} />
    </LandingBar>
    <main id="main-content">
      <div className={styles.zone}>
      <LandingSpace theme={theme} />
      <section id="top" className={styles.hero} aria-labelledby="hero-title" onPointerMove={tilt}>
        <div className={styles.intro} aria-hidden="true">
          <span className={styles.introMark}><YgMark size={176} /></span>
        </div>
        <div className={styles.heroContent} data-hero-content>
          <div className={styles.heroCopy}>
            <LiveTitle id="hero-title" lines={[t.headline, t.headlineEnd]} />
            <p>{t.tagline}</p>
            <a className={`${styles.primary} ${styles.cta}`} href="#try-lesson"><BtnTex /><span>{t.startLesson}</span><Icon name="arrow" size={19} /></a>
          </div>
          <div ref={stage} className={styles.stage}>
            <LandingOrnament kind="RING" theme={theme} className={styles.ring} />
            <LandingOrnament kind="BEADS" theme={theme} className={styles.beads} />
            <HeroLogo locale={locale} />
          </div>
        </div>
        <div className={styles.heroFoot}>
          <a href="#how-it-works">{t.how}<span aria-hidden="true">↓</span></a>
          <a className={styles.lessonIndex} href="#try-lesson"><Icon name="book" size={17} /><span>{t.lessonTitle}</span><small>{t.duration}</small></a>
        </div>
      </section>
      <section id="how-it-works" className={styles.steps} aria-label={t.howLabel}>
        <header className={styles.sectionHead} data-reveal=""><h2><LiveWords text={t.how} /></h2></header>
        {steps.map(([title, description, icon], index) =>
          <article key={icon} data-reveal="" onMouseMove={spotMove}>
            <LandingOrnament kind={STEP_ART[index]} theme={theme} className={styles.stepArt} />
            <div className={styles.stepMarker} aria-hidden="true"><span>{String(index + 1).padStart(2, "0")}</span><Icon name={icon} size={23} /></div>
            <div><h3><LiveWords text={title} /></h3><p>{description}</p></div>
          </article>
        )}
      </section>
      </div>
      <div className={styles.lessonBand} data-band><LandingSpace theme="band" strength={0.8} seed={31} /><MicroLessonDemo t={t} /></div>
      <section id="diploma-project" className={styles.close} data-band aria-labelledby="diploma-heading">
        <LandingSpace theme="band" strength={0.8} seed={74} />
        <div className={styles.closeInner}>
          <div data-reveal=""><h2 id="diploma-heading"><LiveWords text={t.diploma} /></h2><p>{t.projectText}</p><Link className={styles.primary} href="/learn/new">{t.pathway}<Icon name="arrow" size={18} /></Link></div>
          <span className={styles.closeMark} aria-hidden="true"><LandingOrnament kind="RING" theme="band" className={styles.ring} /><YgMark size={190} /></span>
        </div>
      </section>
    </main>
    <footer className={styles.footer}>
      <Brand label={t.home} /><span>{t.credit}</span>
      <nav aria-label={t.footer}><Link href="/research">{t.research}</Link><Link href="/privacy">{t.privacy}</Link><Link href="/terms">{t.terms}</Link></nav>
    </footer>
  </div>;
}
