import ResearchPage from '@/components/final/ResearchPage';
import { publicPageMetadata } from '@/lib/siteMetadata';

export const metadata = publicPageMetadata({
  path: '/research',
  title: 'Research on personalized learning tasks | YeahGrind',
  description: 'Explore the YeahGrind study comparing personalized and shared tasks in gamified learning, including its approach, reported results and limitations.',
  locale: 'en_US',
});

export default function Page() { return <ResearchPage/>; }
