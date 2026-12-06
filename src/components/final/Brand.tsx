import Link from 'next/link';
import { Icon as PhosphorIcon, YgMark } from '../yg/Icon';

export function Brand({ href = '/', label = 'YeahGrind home' }: { href?: string; label?: string }) {
  return <Link href={href} className="f-brand" aria-label={label}><YgMark size={44} /><span>YeahGrind</span></Link>;
}

const icons: Record<string, string> = {
  search: 'magnifying-glass', chevron: 'caret-right', expand: 'book-open-text', translate: 'books',
  home: 'squares-four', plan: 'list-checks', events: 'calendar-dots', progress: 'target',
  research: 'exam', user: 'user', arrow: 'arrow-right', check: 'check', clock: 'clock',
  spark: 'star-four', book: 'book-open-text', lock: 'lock-simple', download: 'download-simple',
};

export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  return <PhosphorIcon name={icons[name] ?? 'book-open-text'} style={{ width: size, height: size }} />;
}
