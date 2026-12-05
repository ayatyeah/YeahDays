import "@/components/final/workspace.css";
import Link from "next/link";
import { Icon } from "@/components/yg/Icon";

const groups = [
  ["Учёба", [
    ["Сегодня", "/today"], ["Учебный план", "/learn"], ["Экзамены и конспекты", "/events"],
    ["Создать траекторию", "/learn/new"], ["Учебные маршруты", "/learn?view=route"], ["Истории", "/stories/pm-l4-quickbite"], ["ИИ-помощник", "/chat"], ["Прогресс", "/progress"],
  ]],
  ["Планирование", [
    ["Календарь", "/calendar"], ["Челлендж", "/challenge30"], ["Управление задачами", "/manage"],
  ]],
  ["Сообщество", [
    ["Сообщество", "/community"], ["Магазин", "/shop"], ["Команда", "/team"], ["Исследование", "/research"],
  ]],
  ["Профиль", [
    ["Учебный профиль", "/account/study"], ["Настройки учёбы", "/settings/study"], ["Персонализация", "/personalization"],
  ]],
] as const;

export default function Workspace() {
  return <section className="yg-directory">
    <h1>Рабочее пространство</h1>
    {groups.map(([title, links]) => <section key={title}>
      <h2>{title}</h2>
      <div>{links.map(([label, href]) => <Link key={href} href={href}>{label}<Icon name="caret-right" /></Link>)}</div>
    </section>)}
  </section>;
}
