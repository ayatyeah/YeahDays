/** Какая сборка сейчас на сервере. Открытое приложение сверяет её со своей (ServiceWorkerRegister). */
export const dynamic = "force-dynamic";
export function GET() {
  return Response.json({ build: process.env.NEXT_PUBLIC_BUILD_ID || "dev" }, { headers: { "Cache-Control": "no-store" } });
}
