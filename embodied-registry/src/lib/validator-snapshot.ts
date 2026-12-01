import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { WebValidationResult } from "./web-validator-contract";

const lifetime = 14 * 24 * 60 * 60 * 1000;
export const maxValidatorSnapshotLength = 128 * 1024;

function signature(body: string) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return secret && createHmac("sha256", secret).update("knownrobot-validator-snapshot:v1:").update(body).digest();
}

export function issueValidatorSnapshot(report: WebValidationResult) {
  const id = randomUUID();
  const expires = Date.now() + lifetime;
  const body = Buffer.from(JSON.stringify({ id, expires, report })).toString("base64url");
  const mac = signature(body);
  if (!mac || body.length + 44 > maxValidatorSnapshotLength) return null;
  return { id, expires, token: body + "." + mac.toString("base64url") };
}

export function verifyValidatorSnapshot(token: string) {
  if (token.length > maxValidatorSnapshotLength || !/^[\w-]+\.[\w-]{43}$/.test(token)) return null;
  const [body, encoded] = token.split(".");
  const expected = signature(body);
  const supplied = Buffer.from(encoded, "base64url");
  if (!expected || supplied.length !== expected.length || !timingSafeEqual(expected, supplied)) return null;
  const snapshot = JSON.parse(Buffer.from(body, "base64url").toString()) as {
    id: string; expires: number; report: WebValidationResult;
  };
  return snapshot.expires > Date.now() ? snapshot : null;
}
