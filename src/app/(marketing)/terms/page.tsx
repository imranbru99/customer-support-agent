import type { Metadata } from "next";
import { getFlags } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms for using the Customer Support Agent workspace, tickets, and desk.",
  alternates: { canonical: "/terms" },
};

export default async function TermsPage() {
  const flags = await getFlags();
  return (
    <article className="wrap section prose" style={{ maxWidth: "46rem" }}>
      <p className="kicker">Terms · 4 December 2026</p>
      <h1>Terms of use</h1>
      <p>These terms cover use of this Customer Support Agent workspace. By creating an account or sending a ticket, you agree to them.</p>
      <h2>The service</h2>
      <p>The product lets customers open tickets, lets agents reply with macros or their own words, and routes or escalates threads using rules stored in the workspace. A job queue processes routing. No language model is called in this build. Pricing pages describe plans. They do not take payment.</p>
      <h2>Accounts</h2>
      <p>You are responsible for the password on your account. Do not share it. An administrator may disable an account or set a new password. Customers may change a password only when they know the current one. There is no email reset.</p>
      <h2>Acceptable use</h2>
      <p>Do not use the desk to break the law, to harass a person, or to upload files you do not have the right to store. Do not attempt to read another customer’s tickets or to bypass role permissions. We may disable an account that does those things.</p>
      <h2>Tickets are not legal advice</h2>
      <p>Replies, macros, and routing decisions are operational support. They are not a legal opinion, a promise of uptime, or a warranty. Escalation means a person on the desk is notified. It does not promise a particular outcome or response time beyond the SLA clock shown on the ticket.</p>
      <h2>Your content</h2>
      <p>You keep ownership of the text you submit. You give the workspace permission to store it, show it to the desk, and include it in an administrator CSV export of tickets.</p>
      <h2>Liability</h2>
      <p>The workspace is provided as the software running on this server. To the extent the law allows, the operator is not liable for lost profits, lost data, or indirect damages arising from use of the desk. Some jurisdictions do not allow that limit. In those places, the limit applies only as far as the law allows.</p>
      <h2>Contact</h2>
      <p>Questions about these terms go to {flags.supportEmail}.</p>
    </article>
  );
}
