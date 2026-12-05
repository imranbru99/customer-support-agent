import { ActionForm } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { formatWhen } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { enqueueSweepAction, runJobsAction } from "@/server/desk-actions";

export default async function JobsPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "jobs.manage")) return <Forbidden action="running jobs" />;
  const jobs = await prisma.job.findMany({ orderBy: { createdAt: "desc" }, take: 40 });
  return (
    <>
      <header className="page-intro">
        <h1>Jobs</h1>
        <p>
          The queue is the Job table. Run pending work here or with npm run jobs. TICKET_ROUTE sets priority, topic, and SLA. SLA_SWEEP marks overdue tickets escalated. A future model reply would be another type on this same runner.
        </p>
      </header>
      <div className="header-actions">
        <ActionForm action={runJobsAction} submitLabel="Run pending jobs" pendingLabel="Running…" />
        <ActionForm action={enqueueSweepAction} submitLabel="Queue SLA sweep" submitClassName="btn" />
      </div>
      <section className="card" style={{ marginTop: "1rem" }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Status</th>
                <th>Attempts</th>
                <th>Created</th>
                <th>Error</th>
                <th>Payload</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.id}>
                  <td>{job.type}</td>
                  <td>{job.status}</td>
                  <td>{job.attempts}</td>
                  <td>{formatWhen(job.createdAt)}</td>
                  <td>{job.lastError}</td>
                  <td className="fine">{job.payload}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
