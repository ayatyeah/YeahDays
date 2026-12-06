import Guide from "./Guide";
import { sections } from "./copy";

export const metadata = { title: "M094 · КТ / CT · YeahGrind" };

export default async function Page({ searchParams }: {
  searchParams: Promise<{ subject?: string; topic?: string; mode?: string }>;
}) {
  const { subject, topic, mode } = await searchParams;
  const section = sections.find(key => key === subject);
  return <Guide practice={mode === "practice"} section={section} topic={topic && /^[1-9]\d*$/.test(topic) ? Number(topic) : undefined} />;
}
