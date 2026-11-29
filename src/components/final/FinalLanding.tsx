import Image from 'next/image';
import Link from 'next/link';
import { Brand, Icon } from './Brand';
import ThemeSwitch from './ThemeSwitch';
import MicroLessonDemo from './MicroLessonDemo';
import styles from './micro-landing.module.css';
export default function FinalLanding() {
  return <div className={styles.site} lang="en" data-no-i18n>
    <a className="f-skip" href="#main-content">Skip to content</a>
    <header className={styles.header}><Brand/><nav aria-label="Website navigation"><a href="#how-it-works">How it works</a><a href="#diploma-project">Diploma project</a></nav><div className={styles.headerActions}><ThemeSwitch/><Link href="/login">Log in</Link><a className={styles.smallButton} href="#try-lesson">Start learning</a></div></header>
    <main id="main-content">
      <section className={styles.hero} aria-labelledby="hero-title"><div className={styles.heroCopy}><span className={styles.kicker}>MICROLEARNING, MADE PERSONAL</span><h1 id="hero-title">Small lessons.<br/>Lasting knowledge.</h1><p>One idea. A quick check. A little progress, every day.</p><div className={styles.actions}><a className={styles.primary} href="#try-lesson">Start a 5-minute lesson</a><a className={styles.textLink} href="#diploma-project">About the project</a></div><div className={styles.chips}><span><Icon name="book"/>Understand</span><span><Icon name="check"/>Practise</span><span><Icon name="progress"/>Remember</span></div></div>
      <div className={styles.scene}><Image src="/landing/microlearning-book-v1.webp" alt="An open notebook with a lilac glass arch and a raised idea tile" width={1200} height={1000} preload sizes="(max-width: 760px) 95vw, 52vw"/><a className={styles.lessonTile} href="#try-lesson"><span className={styles.tileIcon}><Icon name="book" size={30}/></span><div><strong>Cloud Computing</strong><span>S3 or a database?</span><i aria-hidden="true"><b/><b/><b/><b/></i></div><small><Icon name="clock" size={16}/>5 min</small></a></div></section>
      <section id="how-it-works" className={styles.steps} aria-label="How microlearning works">{[['Learn one idea','Focus on a single, practical concept in just a few minutes.'],['Test your understanding','Answer a quick check and understand the reasoning.'],['Come back stronger','Revisit the idea later and explain it in your own words.']].map(([title,description],index) => <article key={title}><span>0{index+1}</span><div><h2>{title}</h2><p>{description}</p></div></article>)}</section>
      <MicroLessonDemo/>
      <section id="diploma-project" className={styles.close} aria-labelledby="diploma-heading">
        <h2 id="diploma-heading">Diploma project</h2>
        <p>Development of an Intelligent Social Learning Platform with Personalized Microlearning Pathways, Short-Form Video Generation, and Adaptive Knowledge Assessment</p>
        <Link className={styles.primary} href="/learn/new">Create your learning pathway</Link>
      </section>
    </main>
    <footer className={styles.footer}><Brand/><span>A student project by YeahGrinders.</span><nav aria-label="Footer"><Link href="/research">Research</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></nav></footer>
  </div>;
}
