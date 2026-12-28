"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionClient, emailAuthReady } from "@/lib/supabase/session";
import { getServiceSupabaseClient } from "@/lib/supabase/server";
import { recordAcquisitionAccountEvent } from "@/lib/acquisition-attribution";
import { emailSchema, loginSchema, passwordUpdateSchema, resetRequestSchema, signUpSchema, type AuthActionState } from "@/lib/auth-contract";

const fail = (message: string): AuthActionState => ({ ok: false, message });
const success = (message: string): AuthActionState => ({ ok: true, message });
function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "/dashboard";
  return next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") && !/[\t\r\n]/.test(next) ? next : "/dashboard";
}
async function origin() {
  if (process.env.NODE_ENV === "production") return "https://knownrobot.com";
  const incoming = await headers();
  const host = incoming.get("x-forwarded-host") || incoming.get("host");
  const proto = incoming.get("x-forwarded-proto") || (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${proto}://${host}` : "https://knownrobot.com";
}
export async function signUp(_: AuthActionState, form: FormData): Promise<AuthActionState> {
  if (!emailAuthReady()) return fail("Account registration is temporarily unavailable.");
  const parsed = signUpSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const client = await getSessionClient();
  if (!client) return fail("Account service is unavailable.");
  const callback = `${await origin()}/auth/callback?next=${encodeURIComponent(safeNext(form.get("next")))}`;
  const { data, error } = await client.auth.signUp({ email: parsed.data.email, password: parsed.data.password, options: { emailRedirectTo: callback } });
  // With email confirmation enabled, Supabase can return an obfuscated user with no identities.
  if (error?.code === "user_already_exists" || error?.code === "email_exists" ||
    (!error && data.user?.identities?.length === 0)) {
    return fail("This email is already registered. Log in below, or reset your password from the login page.");
  }
  if (error) return fail(error.status === 429 ? "Too many attempts. Wait and try again." : "Registration could not be completed. Check the fields or use account recovery if you may already be registered.");
  if (data.user && !data.user.email_confirmed_at) {
    (await cookies()).set("kr_pending_signup", data.user.id, {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
      path: "/auth/callback", maxAge: 86400,
    });
  }
  const service=getServiceSupabaseClient();
  if(data.user&&service)await recordAcquisitionAccountEvent(service,"signup",data.user.id);
  const next = safeNext(form.get("next"));
  if (data.session) redirect(next);
  (await cookies()).set("kr_verify_email", parsed.data.email, {
    httpOnly:true, secure:process.env.NODE_ENV === "production", sameSite:"lax",
    path:"/verify-email", maxAge:3600,
  });
  redirect("/verify-email?next=" + encodeURIComponent(next));
}

export async function verifySignup(_: AuthActionState, form: FormData): Promise<AuthActionState> {
  const email = emailSchema.safeParse(form.get("email"));
  const token = String(form.get("token") || "").trim();
  if (!email.success || !/^\d{6,10}$/.test(token)) return fail("Enter your signup email and the numeric code from KnownRobot.");
  const client = await getSessionClient();
  if (!client) return fail("Account service is unavailable.");
  const {data,error} = await client.auth.verifyOtp({type:"signup", email:email.data, token});
  if (error || !data.session || !data.user?.email_confirmed_at)
    return fail("That signup code is invalid or expired. Check the email address and use the latest code.");
  const jar = await cookies();
  for (const [name,path] of [["kr_verify_email","/verify-email"],["kr_pending_signup","/auth/callback"]])
    jar.set(name,"",{path,maxAge:0});
  const destination = new URL(safeNext(form.get("next")), "https://knownrobot.com");
  destination.searchParams.set("verified_signup","1");
  redirect(destination.href.replace("https://knownrobot.com", "").replace(/^\/+/, "/"));
}
export async function signInWithPassword(_: AuthActionState, form: FormData): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const client = await getSessionClient();
  if (!client) return fail("Account service is unavailable.");
  const { data, error } = await client.auth.signInWithPassword(parsed.data);
  if (error || !data.user?.email_confirmed_at) return fail("Email or password is incorrect, or the email is not verified.");
  redirect(safeNext(form.get("next")));
}
export async function requestPasswordReset(_: AuthActionState, form: FormData): Promise<AuthActionState> {
  const parsed = resetRequestSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const client = await getSessionClient();
  if (!client) return fail("Account service is unavailable.");
  await client.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: `${await origin()}/auth/callback?next=/reset-password` });
  return success("If an account exists for that email, a password-reset link is on its way.");
}
export async function updatePassword(_: AuthActionState, form: FormData): Promise<AuthActionState> {
  const parsed = passwordUpdateSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const client = await getSessionClient();
  if (!client) return fail("Account service is unavailable.");
  const { data: { user } } = await client.auth.getUser();
  if (!user) return fail("Open a fresh password-reset link and try again.");
  const { error } = await client.auth.updateUser({ password: parsed.data.password });
  if (error) return fail("The password could not be updated. Request a fresh reset link.");
  return success("Password updated. You can continue using KnownRobot.");
}
export async function signInWithGitHub(form: FormData) {
  if (process.env.NEXT_PUBLIC_GITHUB_AUTH_ENABLED !== "true") redirect("/login?oauth=unavailable");
  const client = await getSessionClient();
  if (!client) redirect("/login?oauth=unavailable");
  const { data, error } = await client.auth.signInWithOAuth({ provider: "github", options: { redirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(safeNext(form.get("next")))}`, scopes: "read:user user:email" } });
  if (error || !data.url) redirect("/login?oauth=unavailable");
  redirect(data.url);
}
export async function signOut() {
  const client = await getSessionClient();
  if (client) await client.auth.signOut({ scope: "local" });
  redirect("/login");
}
