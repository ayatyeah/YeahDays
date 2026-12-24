import MusicPage from "@/components/yg/music/MusicPage";
import { COLLECTIONS, card, collectionById } from "@/lib/yg/music/catalog";
export const metadata = { title: "YeahMusic · YeahGrind" };
export default function Page() {
  return <MusicPage yeah={collectionById("yeah")!} study={collectionById("study")!} sqat={collectionById("sqat") ?? null} pods={COLLECTIONS.filter((c) => c.kind === "podcast" && c.id !== "sqat").map(card)} stories={COLLECTIONS.filter((c) => c.kind === "story").map(card)} />;
}
