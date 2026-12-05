import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { getFlags } from "@/lib/settings";
import { contactAction } from "@/server/content-actions";

export const metadata: Metadata = {
  title: "Contact",
  description: "Write to Customer Support Agent about a workspace, a plan, or a product question.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan } = await searchParams;
  const flags = await getFlags();
  const subject = plan ? `${plan} plan` : "";
  return (
    <article className="wrap section" style={{ maxWidth: "44rem" }}>
      <p className="kicker">Contact</p>
      <h1>Tell us what the desk needs to carry.</h1>
      <p className="lede">Messages are stored for the admin inbox. We reply from {flags.supportEmail}. There is no live chat vendor on this page.</p>
      <div style={{ marginTop: "1rem" }}>
      <ActionForm action={contactAction} className="card card-pad form-grid" submitLabel="Send message">
        <label className="honeypot" aria-hidden="true">
          Company website
          <input className="input" tabIndex={-1} autoComplete="off" name="company_website" />
        </label>
        <label className="field">
          Name
          <input className="input" name="name" required autoComplete="name" maxLength={80} />
        </label>
        <label className="field">
          Email
          <input className="input" name="email" type="email" required autoComplete="email" maxLength={160} />
        </label>
        <label className="field">
          Company
          <input className="input" name="company" autoComplete="organization" maxLength={80} />
        </label>
        <label className="field">
          Subject
          <input className="input" name="subject" required defaultValue={subject} maxLength={140} />
        </label>
        <label className="field">
          How can we help?
          <textarea className="textarea" name="body" required minLength={20} maxLength={5000} />
        </label>
      </ActionForm>
      </div>
    </article>
  );
}
