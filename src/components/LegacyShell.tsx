"use client";
import YgFrame from "./yg/YgFrame";
import dynamic from "next/dynamic";
import { isRmtPath, isVersionPicker } from "@/lib/appMode";
// Стили старых разделов. Здесь, а не в Shell: этот модуль грузится только на
// старых страницах, и новый интерфейс (расписание, дедлайны, курсы, вход) их
// не скачивает и не разбирает.
import "./app-experience.css";
import "./companion/companion.css";
import "./mono/mono.css";
import "./dayflow/dayflow.css";
import "./capsule-nav.css";
import "./dayflow/polish.css";
const AppChrome = dynamic(() => import("./final/FinalChrome"));
const PUBLIC = new Set(["/welcome", "/offline", "/", "/ordinary", "/terms", "/privacy", "/privacy/legacy", "/terms/legacy", "/oauth/authorize"]);

/** Каркас старых разделов: публичные страницы без навигации, остальные — в YgFrame со старым chrome. */
export default function LegacyShell({ path, children }: { path: string; children: React.ReactNode }) {
  const plain = PUBLIC.has(path) || path.startsWith("/invite/") || path === "/admin" || path.startsWith("/admin/") || isRmtPath(path) || isVersionPicker(path);
  if (plain) return <div className="yg-standalone min-h-dvh">{children}</div>;
  return <YgFrame requireElective={false}><AppChrome>{children}</AppChrome></YgFrame>;
}
