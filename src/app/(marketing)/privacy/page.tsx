import type { Metadata } from "next";
import { getFlags } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Customer Support Agent stores, which cookies it sets, and how to ask about your data.",
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  const flags = await getFlags();
  return (
    <article className="wrap section prose" style={{ maxWidth: "46rem" }}>
      <p className="kicker">Privacy · 4 December 2026</p>
      <h1>Privacy notice</h1>
      <p>
        This notice describes this deployment of Customer Support Agent. The application stores data in a SQLite database on the server that hosts it. It does not send ticket text to a paid model API.
      </p>
      <h2>Data we store</h2>
      <p>Account data includes your name, email address, password hash, role, and optional company, phone, and timezone. Ticket data includes the subject, topic, priority, status, SLA due time, messages, and internal notes written by the desk. Internal notes are not shown on the customer thread.</p>
      <p>The contact form stores the name, email, company, subject, and message you submit. The audit log stores actions such as sign-in, ticket updates, and settings changes, including the account that performed them when one is known.</p>
      <h2>Cookies</h2>
      <p>A sign-in sets an httpOnly cookie named csa_session. It holds a signed JSON Web Token with your account id, role, email, and a session version. It is not readable by page scripts. Color theme is stored in localStorage on your browser and is not sent to the server.</p>
      <h2>Who can see it</h2>
      <p>You can see your own public ticket thread. Staff and administrators with the right permission can see the queue, including internal notes. Permissions are stored on roles in the database. Staff cannot delete users or edit roles.</p>
      <h2>Retention and requests</h2>
      <p>Data remains until an administrator deletes the record or the database file is removed. There is no automated email export. To ask about your account, write to {flags.supportEmail} from the address on the account, or use the contact form.</p>
      <h2>Security</h2>
      <p>Passwords are hashed with bcrypt. Failed sign-ins are counted and temporarily blocked after repeated attempts. Sessions stop working when the password or role changes, because the session version no longer matches.</p>
    </article>
  );
}
