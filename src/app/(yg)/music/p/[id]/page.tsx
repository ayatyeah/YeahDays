import { notFound } from "next/navigation";
import { ShowPage } from "@/components/yg/music/MusicPage";
export const metadata = { title: "Подкаст · YeahMusic" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,15}$/.test(id)) notFound();
  return <ShowPage key={id} id={Number(id)} />;
}
