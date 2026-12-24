import { notFound } from "next/navigation";
import { CollectionPage } from "@/components/yg/music/MusicPage";
import { COLLECTIONS, collectionById } from "@/lib/yg/music/catalog";
export const dynamicParams = false;
export const generateStaticParams = () => COLLECTIONS.map((c) => ({ id: c.id }));
type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P) { return { title: `${collectionById((await params).id)?.title ?? "YeahMusic"} · YeahMusic` }; }
export default async function Page({ params }: P) {
  const c = collectionById((await params).id);
  if (!c) notFound();
  return <CollectionPage c={c} />;
}
