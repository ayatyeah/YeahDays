import { notFound } from "next/navigation";
import { Quiz } from "@/components/yg/study/Quiz";
import type { CourseKey } from "@/lib/yg/data";
import { getMaterials } from "@/lib/yg/study";

export const metadata = { title: "Проверить себя · YeahGrind" };

/** /courses/<id>/quiz/<n> — «Проверить себя» по лекции n. Пока раздел выключен — 404. */
export default async function Page({ params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const i = Number(n) - 1;
  if (!getMaterials(id)?.lectures[i]?.questions.length) notFound();
  return <Quiz id={id as CourseKey} n={i} />;
}
