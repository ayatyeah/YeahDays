'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ReadingModeContext } from './ReadingMode';
import ThemeSwitch from './ThemeSwitch';
import { Icon } from '../yg/Icon';
import { legacyFonts } from './fonts';
import './final.css';
import './studio.css';
import './prime.css';
import '../app-experience.css';
import '../companion/companion.css';
import '../mono/mono.css';
import '../dayflow/dayflow.css';
import '../capsule-nav.css';
import '../dayflow/polish.css';
import './workspace.css';

export default function FinalChrome({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [reading, setReading] = useState<string | null>(null);
  const clean = reading === path;
  const canRead = path.startsWith('/events/') && path !== '/events/all' && !path.startsWith('/events/courses/');
  const toggle = () => setReading(clean ? null : path);
  return <ReadingModeContext.Provider value={{ clean, canRead, toggle }}>
    <div className={`final-shell p-shell yg-study-shell ${legacyFonts}`} data-clean-mode={clean || undefined}>
      <div className="yg-study-tools" data-no-i18n>
        <Link href="/workspace"><Icon name="caret-left" />Рабочее пространство</Link>
        <Link href="/chat" aria-label="ИИ-помощник"><Icon name="star-four" /></Link>
        <ThemeSwitch />
        {canRead && <button aria-pressed={clean} onClick={toggle}>{clean ? 'Выйти из режима чтения' : 'Режим чтения'}</button>}
      </div>
      <div id="workspace-content">{children}</div>
    </div>
  </ReadingModeContext.Provider>;
}
