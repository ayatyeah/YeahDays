import { notFound } from "next/navigation";
import { CourseView } from "@/components/yg/Courses";
import CourseLms from "@/components/yg/CourseLms";
import CourseHome from "@/components/yg/study/CourseHome";
import { COURSES, type CourseKey } from "@/lib/yg/data";
import { getMaterials } from "@/lib/yg/study";
import { LMS_COURSES } from "@/lib/yg/lmsCourses";

export function generateStaticParams() {
  return Object.keys(COURSES).map((id) => ({ id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = COURSES[id as CourseKey];
  return { title: c ? `${c.code} · YeahGrind` : "Курс · YeahGrind" };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!Object.hasOwn(COURSES, id)) notFound();
  const key = id as CourseKey;
  const View = getMaterials(key) ? CourseHome : CourseView;
  return <View id={key}>{LMS_COURSES[key] && <CourseLms id={key} />}</View>;
}
