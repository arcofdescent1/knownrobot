import { NextRequest, NextResponse } from "next/server";
import { getSessionClient } from "@/lib/supabase/session";
import { getServiceSupabaseClient } from "@/lib/supabase/server";
import { recordAcquisitionAccountEvent } from "@/lib/acquisition-attribution";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next") || "/dashboard";
  const safeNext = next.startsWith("/") && !next.startsWith("//") &&
    !next.includes("\\") && !/[\t\r\n]/.test(next) ? next : "/dashboard";
  const retry = new URL("/login", request.url);
  retry.searchParams.set("error", "callback");
  retry.searchParams.set("next", safeNext);
  const client = await getSessionClient();
  if (!code || !client) return NextResponse.redirect(retry);
  const { data, error } = await client.auth.exchangeCodeForSession(code);
  const service=getServiceSupabaseClient();
  if(!error&&data.user&&service)await recordAcquisitionAccountEvent(service,"signup",data.user.id);
  if (error) return NextResponse.redirect(retry);
  const destination = new URL(safeNext, request.url);
  const pending = request.cookies.get("kr_pending_signup")?.value;
  if (pending && pending === data.user?.id && data.user.email_confirmed_at) {
    destination.searchParams.set("verified_signup", "1");
  }
  const response = NextResponse.redirect(destination);
  if (pending) response.cookies.set("kr_pending_signup", "", { path: "/auth/callback", maxAge: 0 });
  return response;
}
