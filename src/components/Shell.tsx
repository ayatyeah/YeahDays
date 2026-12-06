"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import "./final/workspace.css";
// Старые разделы со своими стилями — отдельным чанком, только когда нужны.
const LegacyShell = dynamic(() => import("./LegacyShell"));
/** Разделы нового интерфейса: свой каркас в (yg)/layout. */
const YG = ["/schedule", "/deadlines", "/courses", "/settings", "/account", "/profile", "/workspace"];
/** Окна входа: свой layout (entry), без навигации. */
const ENTRY = new Set(["/onboarding", "/login", "/login/lms", "/register", "/forgot-password", "/admin/login"]);
export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (YG.includes(path) || path.startsWith("/courses/")) return children;
  if (ENTRY.has(path)) return <div className="yg-standalone min-h-dvh">{children}</div>;
  return <LegacyShell path={path}>{children}</LegacyShell>;
}
