import { redirect } from "next/navigation";

// Отдельной «Библиотеки» больше нет: все курсы — на вкладке «Курсы».
export default function EventsPage() {
  redirect("/courses");
}
