import Link from "next/link";
import { BarChart } from "@/components/charts";
import { PriorityBadge, StatusBadge, TopicBadge } from "@/components/badges";
import { requireCustomer } from "@/lib/auth";
import { slaPhrase, ticketLabel } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { OPEN_STATUSES } from "@/lib/routing-rules";

export default async function CustomerHome() {
  const user = await requireCustomer();
  const zone = user.customerProfile?.timezone || "UTC";
  const [openCount, solvedCount, closedCount, recent] = await Promise.all([
    prisma.ticket.count({ where: { customerId: user.id, status: { in: OPEN_STATUSES } } }),
    prisma.ticket.count({ where: { customerId: user.id, status: "solved" } }),
    prisma.ticket.count({ where: { customerId: user.id, status: "closed" } }),
    prisma.ticket.findMany({
      where: { customerId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 5,
    }),
  ]);
  return (
    <>
      <header className="page-intro">
        <h1>Hello, {user.name.split(" ")[0]}.</h1>
        <p>Open tickets are still in motion. Solved tickets have a resolution. Closed tickets are finished.</p>
      </header>
      <div className="stat-row">
        <article className="card card-pad">
          <span className="kicker">Open</span>
          <strong>{openCount}</strong>
          <p className="fine">New, waiting, and escalated</p>
        </article>
        <article className="card card-pad">
          <span className="kicker">Solved</span>
          <strong>{solvedCount}</strong>
          <p className="fine">Marked solved by the desk</p>
        </article>
        <article className="card card-pad">
          <span className="kicker">Closed</span>
          <strong>{closedCount}</strong>
        </article>
      </div>
      <div style={{ marginTop: "1rem" }}>
        <BarChart
          title="Open versus solved"
          items={[
            { label: "Open", value: openCount },
            { label: "Solved", value: solvedCount },
          ]}
        />
      </div>
      <div className="header-actions" style={{ margin: "1rem 0" }}>
        <Link className="btn btn-primary" href="/app/tickets/new">
          Open a ticket
        </Link>
        <Link className="btn" href="/app/tickets">
          All tickets
        </Link>
      </div>
      <section className="card">
        <div className="table-wrap">
          <table className="data-table">
            <caption className="card-pad" style={{ textAlign: "left" }}>
              Recent tickets
            </caption>
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Topic</th>
                <th>Priority</th>
                <th>Status</th>
                <th>SLA</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={5}>No tickets yet. Open one and the router will set priority and the SLA clock.</td>
                </tr>
              ) : (
                recent.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>
                      <Link href={`/app/tickets/${ticket.id}`}>
                        {ticketLabel(ticket.number)} {ticket.subject}
                      </Link>
                    </td>
                    <td>
                      <TopicBadge value={ticket.topic} />
                    </td>
                    <td>
                      <PriorityBadge value={ticket.priority} />
                    </td>
                    <td>
                      <StatusBadge value={ticket.status} />
                    </td>
                    <td>{slaPhrase(ticket.slaDueAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
      <p className="fine" style={{ marginTop: "0.6rem" }}>
        Times on the ticket page use {zone}.
      </p>
    </>
  );
}
