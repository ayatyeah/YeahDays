import LegalPage from '@/components/final/LegalPage';
import { publicPageMetadata } from '@/lib/siteMetadata';

export const metadata = publicPageMetadata({
  path: '/terms',
  title: 'Terms of Use | YeahGrind',
  description: 'Read the terms for using the YeahGrind study workspace, including AI-generated exercises, account access and service availability.',
  locale: 'en_US',
});

export default function Page() { return <LegalPage kind="terms"/>; }
