"use client";
import YgFrame from "./yg/YgFrame";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { isRmtPath, isVersionPicker } from "@/lib/appMode";
import "./app-experience.css";
import "./final/workspace.css";
import "./companion/companion.css";
import "./mono/mono.css";
import "./dayflow/dayflow.css";
import "./capsule-nav.css";
import "./dayflow/polish.css";
const AppChrome = dynamic(() => import("./final/FinalChrome"));
const PUBLIC = new Set(["/welcome", "/onboarding", "/offline", "/", "/ordinary", "/terms", "/privacy", "/privacy/legacy", "/terms/legacy", "/login", "/login/lms", "/register", "/forgot-password", "/oauth/authorize"]);
export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { status } = useSession();
  // Исследование открыто и гостю: меню приложения ему не показываем.
  const guestResearch = path === "/research" && status !== "authenticated";
  const plain = guestResearch || PUBLIC.has(path) || path.startsWith("/invite/") || path === "/admin" || path.startsWith("/admin/") || isRmtPath(path) || isVersionPicker(path);
  if (["/schedule", "/deadlines", "/courses", "/settings", "/account", "/profile", "/workspace"].includes(path) || path.startsWith("/courses/")) return children;
  if (plain) return <div className="yg-standalone min-h-dvh">{children}</div>;
  return <YgFrame requireElective={false}><AppChrome>{children}</AppChrome></YgFrame>;
}
