import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm, PasswordFields } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { getSessionClient } from "@/lib/supabase/session";
import { pageMetadata } from "@/lib/seo";
import { signInWithGitHub, signUp } from "@/app/auth-actions";
export const metadata = pageMetadata("/signup", "Create an account — Known Robot", "Create a KnownRobot contributor account.", { index: false });
export default async function SignupPage({searchParams}:{searchParams:Promise<{next?:string}>}) {
  const query=await searchParams; const next=query.next?.startsWith("/")&&!query.next.startsWith("//")?query.next:"/dashboard";
  const client = await getSessionClient(); const user = client ? (await client.auth.getUser()).data.user : null; if (user?.email_confirmed_at) redirect(next);
  const github = process.env.NEXT_PUBLIC_GITHUB_AUTH_ENABLED === "true";
  return <AuthShell eyebrow="Join the robotics evidence network" title="Create your KnownRobot account" intro={next.startsWith("/validator/checks?check=") ? "Verify your email in this browser to save your completed check and return to its findings." : "Import, validate, discuss, evaluate, and follow canonical robotics artifacts."} footer={<span>Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`}>Log in</Link></span>}>
    {github ? <form action={signInWithGitHub} data-analytics-event="signup_start"><input type="hidden" name="next" value={next}/><button className="oauth-button" type="submit">Sign up with GitHub</button></form> : null}{github ? <div className="auth-divider"><span>or</span></div> : null}
    <AuthForm analyticsEvent="signup_start" action={signUp} label="Create account"><input type="hidden" name="next" value={next}/><label htmlFor="signup-email">Email<input id="signup-email" name="email" type="email" autoComplete="email" required maxLength={254} /></label><PasswordFields confirmation /><label className="checkbox-label"><input type="checkbox" name="terms" required /> I agree to the <Link href="/privacy">privacy and contribution terms</Link>.</label></AuthForm>
    <p><Link href={`/verify-email?next=${encodeURIComponent(next)}`}>Enter a signup code from email</Link></p>
  </AuthShell>;
}
