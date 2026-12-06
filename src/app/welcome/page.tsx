import type { Metadata } from 'next';
import FinalLanding from '@/components/final/FinalLanding';
export const metadata: Metadata = {
  title: 'YeahGrind — Короткие уроки. Прочные знания.',
  description: 'Короткие объяснения, вопросы и практика. Попробуй первый урок за пять минут.',
  openGraph: { title: 'YeahGrind — Короткие уроки. Прочные знания.', description: 'Разбери одну идею и сразу проверь себя на практике.', url: 'https://yeahgrind.site', siteName: 'YeahGrind', locale: 'ru_RU', type: 'website' },
};
export default function Page() { return <FinalLanding/>; }
