import LegalPage from '@/components/final/LegalPage';
import { publicPageMetadata } from '@/lib/siteMetadata';

export const metadata = publicPageMetadata({
  path: '/privacy',
  title: 'Privacy Policy | YeahGrind',
  description: 'See what YeahGrind stores, how it uses your study data and AI requests, and how you can manage, export or delete your data.',
  locale: 'en_US',
});

export default function Page() { return <LegalPage kind="privacy"/>; }
