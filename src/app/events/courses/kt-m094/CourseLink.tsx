"use client";

import Link from "next/link";
import { useLocaleStore } from "@/i18n/locale";
import { copy, ktPath } from "./copy";

import styles from "../../courses.module.css";

export default function CourseLink({ className, card = false }: { className?: string; card?: boolean }) {
  const locale = useLocaleStore(s => s.locale);
  const t = copy[locale];
  if (card) return (
    <Link className={styles.course} href={ktPath} lang={locale} data-no-i18n>
      <div className={styles.text}><h2>{t.title}</h2><p>{t.names.join(" · ")}</p></div>
      <span className={styles.count}>RU · ҚАЗ · EN</span>
    </Link>
  );
  return <Link className={className} href={ktPath} lang={locale} data-no-i18n>{t.title} →</Link>;
}
