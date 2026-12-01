import { getSessionClient } from "@/lib/supabase/session";
import { getServiceSupabaseClient } from "@/lib/supabase/server";
import { maxValidatorSnapshotLength, verifyValidatorSnapshot } from "@/lib/validator-snapshot";

export async function POST(request: Request) {
  const client = await getSessionClient();
  const user = client ? (await client.auth.getUser()).data.user : null;
  if (!user?.email_confirmed_at) return Response.json({ error: "Log in to save this check." }, { status: 401 });
  if (request.headers.get("content-type") !== "application/json") {
    return Response.json({ error: "Send a JSON request." }, { status: 415 });
  }
  if (Number(request.headers.get("content-length")) > maxValidatorSnapshotLength + 64) {
    return Response.json({ error: "This check is too large to save." }, { status: 413 });
  }
  const body = await request.json().catch(() => null);
  const snapshot = typeof body?.token === "string" ? verifyValidatorSnapshot(body.token) : null;
  if (!snapshot) return Response.json({ error: "This check is invalid or has expired. Run it again to save a new copy." }, { status: 400 });

  const service = getServiceSupabaseClient();
  const saved = await service?.rpc("save_validator_check", {
    p_account: user.id, p_id: snapshot.id, p_report: snapshot.report,
  });
  if (!saved || saved.error) {
    return Response.json({ error: "Could not save your check. Try again." }, { status: 503 });
  }
  return Response.json({ id: snapshot.id, firstSaved: saved.data === true });
}
