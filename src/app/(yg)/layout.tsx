import { ygFonts } from "@/components/yg/fonts";
import YgFrame from "@/components/yg/YgFrame";

/** Новый интерфейс: расписание, дедлайны, курсы и настройки в одном каркасе. */
export const viewport = { themeColor: "#0B0B0D" };
export default function YgLayout({ children }: { children: React.ReactNode }) {
  return <div className={ygFonts}><YgFrame>{children}</YgFrame></div>;
}
