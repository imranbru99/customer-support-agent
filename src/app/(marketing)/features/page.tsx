import type { Metadata } from "next";
import { ANGER_KEYWORDS, BUILTIN_ROUTES, SLA_HOURS } from "@/lib/routing-rules";
import { getFlags } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Features",
  description: "Topic routing, macro replies, SLA clocks, escalation, and a job queue for a future model.",
  alternates: { canonical: "/features" },
};

export default async function FeaturesPage() {
  const flags = await getFlags();
  return (
    <article className="wrap section">
      <p className="kicker">Features</p>
      <h1>The desk, the router, and the queue.</h1>
      <p className="lede">
        Smart routing is {flags.smartRoutingEnabled ? "on" : "off"} and auto-escalate is {flags.autoEscalateEnabled ? "on" : "off"} in this workspace. Administrators change both flags in settings.
      </p>
      <div className="card-grid" style={{ marginTop: "1.5rem" }}>
        <section className="card card-pad">
          <h2>Keyword priority</h2>
          <p>When smart routing is on, these words raise priority even if a saved rule is turned off:</p>
          <ul>
            {BUILTIN_ROUTES.map((rule) => (
              <li key={rule.keyword}>
                <strong>{rule.keyword}</strong> sets {rule.priority}
                {rule.topic ? ` and topic ${rule.topic}` : ""}.
              </li>
            ))}
          </ul>
        </section>
        <section className="card card-pad">
          <h2>Anger and SLA</h2>
          <p>Auto-escalate fires when priority is urgent, the SLA due time is in the past, or the thread contains {ANGER_KEYWORDS.join(", ")}.</p>
          <p style={{ marginTop: "0.6rem" }}>Clocks from the moment the ticket was opened: urgent {SLA_HOURS.urgent}h, high {SLA_HOURS.high}h, normal {SLA_HOURS.normal}h, low {SLA_HOURS.low}h.</p>
        </section>
        <section className="card card-pad">
          <h2>Macros</h2>
          <p>Each macro belongs to a topic. On an agent ticket, the desk suggests the active macro for that topic. Applying it inserts a public message. Placeholders {"{{name}}"}, {"{{subject}}"}, and {"{{ticket}}"} are filled in first.</p>
        </section>
        <section className="card card-pad">
          <h2>Permissions</h2>
          <p>Roles and permissions are rows in the database. Staff can work the queue, macros, and rules. Staff cannot edit roles or delete users. Customers only see their own public thread.</p>
        </section>
        <section className="card card-pad">
          <h2>Job queue</h2>
          <p>Jobs live in SQLite. `npm run jobs` drains pending work, and the admin jobs page runs the same function. There is no Redis. A future model reply would be another handler in that runner.</p>
        </section>
        <section className="card card-pad">
          <h2>Audit and export</h2>
          <p>Sign-ins, routing decisions, status changes, and settings edits land in the audit log. The queue can be downloaded as CSV. Notifications stay inside the app.</p>
        </section>
      </div>
    </article>
  );
}
