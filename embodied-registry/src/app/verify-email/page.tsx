import { cookies } from "next/headers";
import { AuthForm } from "@/components/auth-form";
import { verifySignup } from "@/app/auth-actions";
import { AuthShell } from "@/components/auth-shell";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata("/verify-email", "Verify your email — Known Robot", "Verify your KnownRobot account email.", { index: false });
export default async function VerifyEmailPage({searchParams}:PageProps<"/verify-email">) {
  const {next} = await searchParams;
  const email = (await cookies()).get("kr_verify_email")?.value;
  return <AuthShell eyebrow="One more step" title="Check your email" intro="Enter the sign-in code from KnownRobot here. If you received a verification link instead, open it in this browser.">
    <AuthForm action={verifySignup} label="Verify email and continue">
      <input type="hidden" name="next" value={typeof next === "string" ? next : "/dashboard"} />
      <label>Email<input type="email" name="email" defaultValue={email} autoComplete="email" required /></label>
      <label>Sign-in code<input name="token" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" required /></label>
    </AuthForm>
    <p>Use the newest code. Check spam if the message is missing.</p>
  </AuthShell>;
}
