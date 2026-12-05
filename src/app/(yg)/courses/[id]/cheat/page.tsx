import { notFound } from "next/navigation";
import { CheatSheet } from "@/components/yg/study/Terms";
import type { CourseKey } from "@/lib/yg/data";
import { getMaterials } from "@/lib/yg/study";

export const metadata = { title: "Шпаргалка · YeahGrind" };

/** /courses/<id>/cheat — шпаргалка с поиском. Пока раздел выключен — 404. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getMaterials(id)?.terms.length) notFound();
  return <CheatSheet id={id as CourseKey} />;
}
