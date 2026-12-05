"use client";

import { usePathname } from "next/navigation";
import { PUBLIC_PATHS } from "@/lib/publicPaths";
import { SessionProvider } from "next-auth/react";
import AccountSync from "./AccountSync";
import StateSync from "./StateSync";

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  // Public pages (login, legal) have nothing to sync: an anonymous
  // visitor would only push a device id that has no User row.
  const publicPage = PUBLIC_PATHS.has(usePathname());
  const admin = usePathname().startsWith("/admin");
  return (
    <SessionProvider>
      {!publicPage && !admin && <>
      <AccountSync />
      <StateSync />
      </>}
      {children}
    </SessionProvider>
  );
}
