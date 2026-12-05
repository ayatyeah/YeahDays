import { redirect } from "next/navigation";
/** Старый адрес приложения (ярлыки PWA, закладки): теперь это расписание. */
export default function Page() { redirect("/schedule"); }
