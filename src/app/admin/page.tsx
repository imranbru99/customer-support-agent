import Link from "next/link";
import { BarChart } from "@/components/charts";
import { PriorityBadge, StatusBadge } from "@/components/badges";
import { requireDesk } from "@/lib/auth";
import { slaPhrase, ticketLabel } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { PRIORITY_LABELS, STATUS_LABELS, STATUSES, TOPIC_LABELS, TOPICS } from "@/lib/routing-rules";

export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>;
}) {
  const { denied } = await searchParams;
  await requireDesk();
  const [byStatus, byTopic, escalated, unassigned, breached, recent] = await Promise.all([
    prisma.ticket.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.ticket.groupBy({ by: ["topic"], _count: { _all: true } }),
    prisma.ticket.count({ where: { status: "escalated" } }),
    prisma.ticket.count({ where: { assigneeId: null, status: { notIn: ["solved", "closed"] } } }),
    prisma.ticket.count({
      where: { slaDueAt: { lt: new Date() }, status: { in: ["new", "open", "pending"] } },
    }),
    prisma.ticket.findMany({
      orderBy: { updatedAt: "desc" },
      take: 6,
      include: { customer: { select: { name: true } } },
    }),
  ]);
  const statusMap = Object.fromEntries(byStatus.map((row) => [row.status, row._count._all]));
  const topicMap = Object.fromEntries(byTopic.map((row) => [row.topic, row._count._all]));
  return (
    <>
      <header className="page-intro">
        <h1>Desk overview</h1>
        <p>Tickets by status and topic. Escalated work and breached clocks sit at the front of the queue.</p>
      </header>
      {denied ? (
        <p className="alert alert-danger" role="alert">
          That page needs a permission your role does not have.
        </p>
      ) : null}
      <div className="stat-row">
        <article className="card card-pad">
          <span className="kicker">Escalated</span>
          <strong>{escalated}</strong>
        </article>
        <article className="card card-pad">
          <span className="kicker">Unassigned</span>
          <strong>{unassigned}</strong>
        </article>
        <article className="card card-pad">
          <span className="kicker">SLA due</span>
          <strong>{breached}</strong>
        </article>
      </div>
      <div className="split" style={{ marginTop: "1rem" }}>
        <BarChart
          title="Tickets by status"
          items={STATUSES.map((status) => ({ label: STATUS_LABELS[status], value: statusMap[status] ?? 0 }))}
        />
        <BarChart
          title="Tickets by topic"
          items={TOPICS.map((topic) => ({ label: TOPIC_LABELS[topic], value: topicMap[topic] ?? 0 }))}
        />
      </div>
      <p style={{ marginTop: "1rem" }}>
        <Link className="btn btn-primary" href="/admin/queue">
          Open the queue
        </Link>
      </p>
      <section className="card" style={{ marginTop: "1rem" }}>
        <div className="table-wrap">
          <table className="data-table">
            <caption className="card-pad" style={{ textAlign: "left" }}>
              Latest tickets
            </caption>
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Customer</th>
                <th>Priority</th>
                <th>Status</th>
                <th>SLA</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((ticket) => (
                <tr key={ticket.id}>
                  <td>
                    <Link href={`/admin/tickets/${ticket.id}`}>
                      {ticketLabel(ticket.number)} {ticket.subject}
                    </Link>
                  </td>
                  <td>{ticket.customer.name}</td>
                  <td>
                    <PriorityBadge value={ticket.priority} />
                  </td>
                  <td>
                    <StatusBadge value={ticket.status} />
                  </td>
                  <td>{slaPhrase(ticket.slaDueAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="fine">Priority labels in use: {Object.values(PRIORITY_LABELS).join(", ")}.</p>
    </>
  );
}
