import { Suspense } from "react";
import Settings from "@/components/yg/Settings";
export const metadata = { title: "Настройки · YeahGrind" };
export default function Page() { return <Suspense fallback={null}><Settings /></Suspense>; }
