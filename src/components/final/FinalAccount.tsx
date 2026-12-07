'use client';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { signOut } from '@/lib/signOut';
import DataControls from '@/components/DataControls';
import LanguageSwitcher from '@/i18n/LanguageSwitcher';
import { Icon } from './Brand';
export default function FinalAccount() {
  const { data: session } = useSession();
  return <div className="f-account"><div className="f-page-heading"><div><span className="f-section-kicker">Твоё пространство и настройки</span><h1>Мой аккаунт</h1><p>Профиль, настройки и сохранённые данные.</p></div></div><div className="f-account-grid"><section className="f-panel"><div className="f-account-identity"><span className="f-avatar">{(session?.user?.name || 'Y').slice(0,1).toUpperCase()}</span><div><h2>{session?.user?.name || 'Студент'}</h2><p>{session?.user?.email || 'Подключённый аккаунт'}</p></div></div><Link className="f-button f-button-outline" href="/settings/study">Настройки аккаунта <Icon name="arrow" size={18}/></Link><hr/><h3>Язык интерфейса</h3><p>Основной язык — русский. Можно переключить на английский или казахский.</p><LanguageSwitcher/><hr/><h3>Учебный план</h3><p>Новый учебный план и прежний прогресс по курсам сохраняются отдельно. Конспекты и практика — в «Курсах».</p><div className="f-account-links"><Link href="/learn">Мой учебный план</Link><Link href="/events">Библиотека курсов</Link><Link href="/rmt/account">Участие в прошлом исследовании</Link></div></section><section className="f-panel"><h2>Твои данные</h2><p>Скачай данные аккаунта или удали их. В учебном плане есть тексты заданий и твои итоги.</p><DataControls/></section></div><div className="f-account-footer"><div><Link href="/privacy">Приватность</Link><Link href="/terms">Условия</Link><Link href="/research">Об исследовании</Link></div><button className="f-button f-button-outline" onClick={() => signOut({ callbackUrl: '/' })}>Выйти</button></div></div>;
}
