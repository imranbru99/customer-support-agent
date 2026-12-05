import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { registerAction } from "@/server/auth-actions";

export const metadata: Metadata = {
  title: "Create account",
  description: "Register as a customer and open your first support ticket.",
  alternates: { canonical: "/register" },
  robots: { index: false, follow: false },
};

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role.name));
  return (
    <article className="wrap section" style={{ maxWidth: "32rem" }}>
      <p className="kicker">Register</p>
      <h1>Open a customer account.</h1>
      <p className="fine">Staff accounts are created by an administrator. This form always creates a customer.</p>
      <ActionForm action={registerAction} className="card card-pad form-grid" submitLabel="Create account" pendingLabel="Creating…">
        <label className="honeypot" aria-hidden="true">
          Company website
          <input className="input" tabIndex={-1} autoComplete="off" name="company_website" />
        </label>
        <label className="field">
          Name
          <input className="input" name="name" required autoComplete="name" minLength={2} maxLength={80} />
        </label>
        <label className="field">
          Email
          <input className="input" name="email" type="email" required autoComplete="email" />
        </label>
        <label className="field">
          Password
          <input className="input" name="password" type="password" required autoComplete="new-password" minLength={8} />
        </label>
        <p className="hint">At least 8 characters, with a letter and a number.</p>
        <label className="field">
          Confirm password
          <input className="input" name="confirm" type="password" required autoComplete="new-password" minLength={8} />
        </label>
      </ActionForm>
      <p className="fine" style={{ marginTop: "0.8rem" }}>
        Already registered? <Link href="/login">Sign in</Link>.
      </p>
    </article>
  );
}
