import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { STATUSES, STATUS_LABELS, TOPICS, TOPIC_LABELS } from "@/lib/routing-rules";

export default async function ExportPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "export.csv")) return <Forbidden action="exporting tickets" />;
  return (
    <>
      <header className="page-intro">
        <h1>CSV export</h1>
        <p>Download tickets as CSV. Columns are number, subject, topic, priority, status, customer name, customer email, assignee email, SLA due, created, and updated.</p>
      </header>
      <form className="filters" action="/api/export/tickets" method="get">
        <label className="field">
          Status
          <select className="select" name="status" defaultValue="">
            <option value="">Any</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Topic
          <select className="select" name="topic" defaultValue="">
            <option value="">Any</option>
            {TOPICS.map((topic) => (
              <option key={topic} value={topic}>
                {TOPIC_LABELS[topic]}
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn-primary" type="submit">
          Download CSV
        </button>
      </form>
    </>
  );
}
