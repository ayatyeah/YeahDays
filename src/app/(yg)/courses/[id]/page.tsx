import { notFound } from "next/navigation";
import { CourseView } from "@/components/yg/Courses";
import CourseHome from "@/components/yg/study/CourseHome";
import { COURSES, type CourseKey } from "@/lib/yg/data";
import { getMaterials } from "@/lib/yg/study";

export function generateStaticParams() {
  return Object.keys(COURSES).map((id) => ({ id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = COURSES[id as CourseKey];
  return { title: c ? `${c.code} · YeahGrind` : "Курс · YeahGrind" };
}

/** С материалами — страница курса с лекциями и тестами; без них — заглушка «Здесь пока ничего нет». */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(id in COURSES)) notFound();
  return getMaterials(id) ? <CourseHome id={id as CourseKey} /> : <CourseView id={id as CourseKey} />;
}
