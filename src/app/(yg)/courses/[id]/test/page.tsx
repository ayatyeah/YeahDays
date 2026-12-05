import { notFound } from "next/navigation";
import { MockTest } from "@/components/yg/study/Quiz";
import type { CourseKey } from "@/lib/yg/data";
import { getMaterials } from "@/lib/yg/study";

export const metadata = { title: "Пробный экзамен · YeahGrind" };

/** /courses/<id>/test — пробный экзамен на время. Пока раздел выключен — 404. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getMaterials(id)?.mock) notFound();
  return <MockTest id={id as CourseKey} />;
}
