import { redirect } from "next/navigation";

// Старая витрина заменена новой; ссылки на неё продолжают работать.
export default function Page() {
  redirect("/welcome");
}
