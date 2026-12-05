import { Suspense } from "react";
import { MobileProfile } from "@/components/yg/Settings";
export const metadata = { title: "Профиль · YeahGrind" };
export default function Page() { return <Suspense fallback={null}><MobileProfile /></Suspense>; }
