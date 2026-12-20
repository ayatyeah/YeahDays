import type { NextRequest } from "next/server";
import { handlers } from "@/auth";
import { withoutSessionRenewal } from "@/lib/sessionCookies";

export async function GET(request: NextRequest) {
  const response = await handlers.GET(request);
  if (request.nextUrl.pathname === "/api/auth/session") {
    return withoutSessionRenewal(response);
  }
  return response;
}

export const { POST } = handlers;
