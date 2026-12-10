"use client";

import { usePathname } from "next/navigation";
import { useOrdinaryVersion } from "./AppModeProvider";
import { PUBLIC_PATHS } from "@/lib/publicPaths";
import { SessionProvider } from "next-auth/react";
import dynamic from "next/dynamic";
import SessionGuard from "./SessionGuard";
const AccountRuntime = dynamic(() => import("./AccountRuntime"));

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const ordinary = useOrdinaryVersion();
  const publicPage = PUBLIC_PATHS.has(usePathname());
  return <SessionProvider refetchWhenOffline={false}>
    <SessionGuard />
    {ordinary && !publicPage && <AccountRuntime />}
    {children}
  </SessionProvider>;
}
