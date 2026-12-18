import FinalLanding from '@/components/final/FinalLanding';
import { publicPageMetadata, SITE_ORIGIN } from '@/lib/siteMetadata';

export const metadata = publicPageMetadata({
  path: '/',
  title: 'YeahGrind — короткие уроки и практика',
  description: 'Платформа для микрообучения: разбирай темы короткими уроками, проверяй себя на практике и составляй личный учебный план. Попробуй урок за пять минут.',
});

const website = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'YeahGrind',
  url: SITE_ORIGIN,
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(website).replace(/</g, '\\u003c') }}
      />
      <FinalLanding />
    </>
  );
}
