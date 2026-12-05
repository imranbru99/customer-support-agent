import Link from "next/link";
import { PriorityBadge, StatusBadge, TopicBadge } from "@/components/badges";
import { requireCustomer } from "@/lib/auth";
import { slaPhrase, ticketLabel } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function TicketListPage() {
  const user = await requireCustomer();
  const tickets = await prisma.ticket.findMany({
    where: { customerId: user.id },
    orderBy: { updatedAt: "desc" },
  });
  return (
    <>
      <header className="page-intro">
        <h1>My tickets</h1>
        <p>Every request you have opened in this workspace.</p>
      </header>
      <Link className="btn btn-primary" href="/app/tickets/new">
        New ticket
      </Link>
      <section className="card" style={{ marginTop: "1rem" }}>
        <div className="table-wrap">
          <table className="data-table">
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
              {tickets.length === 0 ? (
                <tr>
                  <td colSpan={5}>You have no tickets yet.</td>
                </tr>
              ) : (
                tickets.map((ticket) => (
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
    </>
  );
}
