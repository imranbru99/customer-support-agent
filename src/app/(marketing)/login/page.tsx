import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { safeNextPath } from "@/lib/format";
import { loginAction } from "@/server/auth-actions";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Customer Support Agent as a customer, agent, or administrator.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role.name));
  const { next } = await searchParams;
  const nextPath = safeNextPath(next ?? "", "");
  return (
    <article className="wrap section" style={{ maxWidth: "32rem" }}>
      <p className="kicker">Sign in</p>
      <h1>Welcome back to the desk.</h1>
      <p className="fine">Customers land on their tickets. Agents and administrators land on the queue.</p>
      <ActionForm action={loginAction} className="card card-pad form-grid" submitLabel="Sign in" pendingLabel="Signing in…">
        {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
        <label className="field">
          Email
          <input className="input" name="email" type="email" required autoComplete="username" />
        </label>
        <label className="field">
          Password
          <input className="input" name="password" type="password" required autoComplete="current-password" />
        </label>
      </ActionForm>
      <p className="fine" style={{ marginTop: "0.8rem" }}>
        New here? <Link href="/register">Create a customer account</Link>.
      </p>
    </article>
  );
}
