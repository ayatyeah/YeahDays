'use client';
import { useState } from 'react';
import Link from 'next/link';
import styles from './micro-landing.module.css';
import type { LandingCopy } from "./landingCopy";
import { LiveWords } from "./LiveText";
export default function MicroLessonDemo({ t }: { t: LandingCopy }) {
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [reflection, setReflection] = useState('');
  return <section id="try-lesson" className={styles.demo} aria-labelledby="demo-heading">
    <div data-reveal=""><span className={styles.kicker}>{t.demo}</span><h2 id="demo-heading"><LiveWords text={t.lessonTitle} /></h2><p>{t.courseDuration}</p><p>{t.demoIntro}</p><ol className={styles.demoSteps}>{[t.understand, t.practise, t.remember].map((label,index) => <li key={label} aria-current={step === index ? 'step' : undefined} data-done={index < step || undefined}><span>{index+1}</span>{label}</li>)}</ol></div>
    <div className={styles.demoPaper} data-reveal="" aria-live="polite">
      <span className={styles.demoProgress} style={{ transform: `scaleX(${(step + 1) / 3})` }} aria-hidden="true" />
      <div key={step} className={styles.demoStep}>
      {step === 0 && <><p className={styles.kicker}>{t.stepOne}</p><h3>{t.dataTitle}</h3><p>{t.photos}</p><p>{t.orders}</p><aside><strong>{t.ask}</strong> {t.askBody}</aside><button className={styles.primary} onClick={() => setStep(1)}>{t.questionButton}</button></>}
      {step === 1 && <><p className={styles.kicker}>{t.stepTwo}</p><h3>{t.question}</h3><div className={styles.answers}>{[t.s3, t.rds, t.sqs].map((label,index) => <button key={label} disabled={answer !== null} aria-pressed={answer === index} data-correct={answer !== null && index === 0 ? 'true' : undefined} data-wrong={answer === index && index !== 0 ? 'true' : undefined} onClick={() => setAnswer(index)}>{label}</button>)}</div><div className={styles.feedback} role="status">{answer === null ? t.choose : <><strong>{answer === 0 ? t.correct : t.wrong}</strong><p>{t.reason}</p></>}</div><button className={styles.primary} disabled={answer === null} onClick={() => setStep(2)}>{t.stick}</button></>}
      {step === 2 && <><p className={styles.kicker}>{t.stepThree}</p><h3>{t.explain}</h3><label className={styles.reflection}>{t.prompt}<textarea rows={3} maxLength={500} value={reflection} onChange={event => setReflection(event.target.value)} placeholder={t.placeholder}/></label><details><summary>{t.compare}</summary><p>{t.example}</p></details><p>{t.later}</p><div className={styles.actions}><Link className={styles.primary} href="/learn/new">{t.own}</Link><button className={styles.secondary} onClick={() => { setStep(0); setAnswer(null); setReflection(''); }}>{t.again}</button></div></>}
      </div>
      <small>{t.preview}</small>
    </div>
  </section>;
}
