import { Suspense } from "react";
import CampusMap from "@/components/yg/campus/CampusMap";

export const metadata = { title: "Карта корпуса · YeahGrind" };
export default function Page() { return <Suspense fallback={null}><CampusMap /></Suspense>; }
