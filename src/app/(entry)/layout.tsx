import { Suspense } from "react";
import { ygFonts } from "@/components/yg/fonts";
import EntryStage from "@/components/yg/entry/EntryStage";

/**
 * Все окна до расписания в одном пространстве: этот layout не пересоздаётся
 * при переходах между /login, /register, /forgot-password, /login/lms,
 * /admin/login и /onboarding, поэтому фон не перезапускается, а камера
 * летит от окна к окну.
 */
export const viewport = { themeColor: "#0B0B0D" };
export default function EntryLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={ygFonts}>
      <Suspense fallback={<div style={{ minHeight: "100vh", background: "#0B0B0D" }} />}>
        <EntryStage>{children}</EntryStage>
      </Suspense>
    </div>
  );
}
