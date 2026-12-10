import { Suspense } from "react";
import Feed from "./Feed";
export const metadata = { title: "Лента · YeahGrind" };
export default function Page() { return <Suspense fallback={null}><Feed /></Suspense>; }
