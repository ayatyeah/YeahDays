import { notFound } from "next/navigation";
import { Flashcards } from "@/components/yg/study/Terms";
import type { CourseKey } from "@/lib/yg/data";
import { getMaterials } from "@/lib/yg/study";

export const metadata = { title: "Карточки · YeahGrind" };

/** /courses/<id>/cards — карточки терминов. Пока раздел выключен — 404. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getMaterials(id)?.terms.length) notFound();
  return <Flashcards id={id as CourseKey} />;
}
