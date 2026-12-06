import "@/components/final/workspace.css";
import Link from "next/link";
import { Icon } from "@/components/yg/Icon";
import { WorkspaceDesk } from "@/components/yg/WorkspaceDesk";

const shortcuts = [
  ["Учебный план", "/learn", "notebook"],
  ["ИИ-помощник", "/chat", "star-four"],
  ["Прогресс", "/progress", "target"],
] as const;

const groups = [
  ["Планирование", "calendar-dots", [
    ["Календарь", "/calendar"], ["Управление задачами", "/manage"], ["Челлендж", "/challenge30"],
  ]],
  ["Маршруты и истории", "map-pin", [
    ["Учебные маршруты", "/learn?view=route"], ["Создать траекторию", "/learn/new"], ["Истории", "/stories/pm-l4-quickbite"],
  ]],
  ["Сообщество", "flag", [
    ["Сообщество", "/community"], ["Магазин", "/shop"], ["Команда", "/team"], ["Исследование", "/research"],
  ]],
  ["Профиль", "user-circle", [
    ["Учебный профиль", "/account/study"], ["Настройки учёбы", "/settings/study"], ["Персонализация", "/personalization"],
  ]],
] as const;

export default function Workspace() {
  return <section className="yg-directory">
    <h1>Рабочее пространство</h1>
    <WorkspaceDesk />
    <nav className="directory-shortcuts" aria-label="Быстрый доступ">
      {shortcuts.map(([label, href, icon]) => <Link key={href} href={href}>
        <Icon name={icon} /><span>{label}</span>
      </Link>)}
    </nav>
    <h2>Разделы</h2>
    {groups.map(([title, icon, links]) => <details key={title}>
      <summary><Icon name={icon} />{title}<Icon name="caret-down" /></summary>
      {links.map(([label, href]) => <Link key={href} href={href}>{label}<Icon name="arrow-right" /></Link>)}
    </details>)}
  </section>;
}
