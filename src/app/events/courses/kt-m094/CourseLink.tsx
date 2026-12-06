"use client";

import Link from "next/link";
import { useLocaleStore } from "@/i18n/locale";
import { Icon } from "@/components/yg/Icon";
import { copy, ktPath } from "./copy";

import styles from "../../courses.module.css";

export default function CourseLink({ className, card = false }: { className?: string; card?: boolean }) {
  const locale = useLocaleStore(s => s.locale);
  const t = copy[locale];
  if (card) return (
    <Link className={styles.libCourse} href={ktPath} lang={locale} data-no-i18n>
      <div className={styles.libText}><h2>{t.title}</h2><p>{t.names.join(" · ")}</p><span className={styles.libCount}>RU · ҚАЗ · EN</span></div>
      <span className={styles.libArrow} aria-hidden="true"><Icon name="caret-right" style={{ width: 20, height: 20 }} /></span>
    </Link>
  );
  return <Link className={className} href={ktPath} lang={locale} data-no-i18n><span className="yg-folder-code">M094</span><strong>{t.title}</strong><small>{t.names.join(" · ")}</small></Link>;
}
