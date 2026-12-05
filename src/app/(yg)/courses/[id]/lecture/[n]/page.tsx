import { notFound } from "next/navigation";
import Lecture from "@/components/yg/study/Lecture";
import type { CourseKey } from "@/lib/yg/data";
import { getMaterials } from "@/lib/yg/study";

export const metadata = { title: "Лекция · YeahGrind" };

/** /courses/<id>/lecture/<n> — конспект лекции n (с единицы). Пока раздел выключен — 404. */
export default async function Page({ params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const i = Number(n) - 1;
  if (!getMaterials(id)?.lectures[i]) notFound();
  return <Lecture id={id as CourseKey} n={i} />;
}
