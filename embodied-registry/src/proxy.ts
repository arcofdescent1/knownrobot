import { NextResponse, type NextRequest } from "next/server";
import { getPublicSupabaseClient } from "./lib/supabase/server";
import { refreshIdentity } from "./lib/supabase/session-proxy";
import { getFieldNote } from "./lib/field-notes";

function rewriteMissing(request: NextRequest, path: string) {
  const destination = request.nextUrl.clone();
  destination.pathname = path;
  destination.search = "";
  const response = NextResponse.rewrite(destination, { status: 404 });
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex, follow");
  return response;
}

// Check existence before loading.tsx streams a 200. Use only the public view:
// private records and missing records must remain indistinguishable.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/help") {
    const ids = request.nextUrl.searchParams.getAll("thread");
    if (!ids.length) return refreshIdentity(request);
    const absent = () => rewriteMissing(request, "/help/missing");
    if (ids.length!==1 || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(ids[0])) return absent();
    const reader=getPublicSupabaseClient();
    if(reader)try{
      const row=await reader.from("discussion_threads").select("id").eq("id",ids[0]).neq("status","closed").maybeSingle().retry(false);
      if(!row.error&&!row.data)return absent();
    }catch{/* Preserve a transient outage as an error, not a missing case. */}
    return refreshIdentity(request);
  }
  if (pathname.startsWith("/field-notes/")) {
    try {
      if (getFieldNote(decodeURIComponent(pathname.split("/")[2]))) return NextResponse.next();
    } catch {
      // Malformed percent encoding cannot identify a published note.
    }
    return rewriteMissing(request, "/field-notes/missing");
  }
  if (!pathname.startsWith("/evaluations/")) return refreshIdentity(request);
  const id = pathname.split("/")[2];
  if (id === "missing" || process.env.KNOWNROBOT_REGISTRY_MODE === "demo") return NextResponse.next();
  const missing = () => rewriteMissing(request, "/evaluations/missing");
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id)) return missing();
  try {
    const client = getPublicSupabaseClient();
    if (!client) return NextResponse.next();
    const { data, error } = await client.from("public_registry_records").select("id").eq("id", id).maybeSingle().retry(false);
    // An outage is not evidence that a record does not exist.
    if (!error && !data) return missing();
  } catch { /* The page renders the existing honest unavailable state. */ }
  return NextResponse.next();
}

export const config = { matcher: ["/help", "/field-notes/:slug", "/evaluations/:id", "/account/:path*", "/dashboard/:path*", "/my-robot/:path*", "/messages/:path*", "/notifications/:path*", "/settings/:path*", "/organizations/:path*", "/contributions/:path*", "/submit/:path*", "/auth/:path*", "/login", "/signup", "/forgot-password", "/reset-password"] };
