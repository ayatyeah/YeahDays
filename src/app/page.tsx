import { redirect } from "next/navigation";
import { auth } from "@/auth";
/** Сайт целиком за входом: вошедший сразу попадает в расписание, гость — на экран входа. */
export default async function Page() {
  redirect((await auth()) ? "/schedule" : "/login");
}
