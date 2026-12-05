import Link from "next/link";
import { Forbidden } from "@/components/forbidden";
import { Pager } from "@/components/pager";
import { PriorityBadge, StatusBadge, TopicBadge } from "@/components/badges";
import { requireDesk } from "@/lib/auth";
import { slaPhrase, ticketLabel } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { PRIORITIES, PRIORITY_LABELS, STATUSES, STATUS_LABELS, TOPICS, TOPIC_LABELS } from "@/lib/routing-rules";
import type { Prisma } from "@prisma/client";

const PAGE_SIZE = 15;

export default async function QueuePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireDesk();
  if (!hasPermission(user, "tickets.read")) return <Forbidden action="viewing the queue" />;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.TicketWhereInput = {};
  if (sp.status && (STATUSES as readonly string[]).includes(sp.status)) where.status = sp.status;
  if (sp.topic && (TOPICS as readonly string[]).includes(sp.topic)) where.topic = sp.topic;
  if (sp.priority && (PRIORITIES as readonly string[]).includes(sp.priority)) where.priority = sp.priority;
  if (sp.assignee === "mine") where.assigneeId = user.id;
  if (sp.assignee === "unassigned") where.assigneeId = null;
  if (sp.q) {
    where.OR = [
      { subject: { contains: sp.q } },
      { customer: { name: { contains: sp.q } } },
      { customer: { email: { contains: sp.q } } },
    ];
  }
  const [total, tickets] = await Promise.all([
    prisma.ticket.count({ where }),
    prisma.ticket.findMany({
      where,
      orderBy: [{ status: "asc" }, { slaDueAt: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        customer: { select: { name: true, email: true } },
        assignee: { select: { name: true } },
      },
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return (
    <>
      <header className="page-intro">
        <h1>Queue</h1>
        <p>{total} ticket{total === 1 ? "" : "s"} match these filters.</p>
      </header>
      <form className="filters" method="get">
        <label className="field">
          Search
          <input className="input" name="q" defaultValue={sp.q ?? ""} />
        </label>
        <label className="field">
          Status
          <select className="select" name="status" defaultValue={sp.status ?? ""}>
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
          <select className="select" name="topic" defaultValue={sp.topic ?? ""}>
            <option value="">Any</option>
            {TOPICS.map((topic) => (
              <option key={topic} value={topic}>
                {TOPIC_LABELS[topic]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Priority
          <select className="select" name="priority" defaultValue={sp.priority ?? ""}>
            <option value="">Any</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Assignee
          <select className="select" name="assignee" defaultValue={sp.assignee ?? ""}>
            <option value="">Anyone</option>
            <option value="mine">Mine</option>
            <option value="unassigned">Unassigned</option>
          </select>
        </label>
        <button className="btn" type="submit">
          Filter
        </button>
      </form>
      <section className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Customer</th>
                <th>Topic</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Assignee</th>
                <th>SLA</th>
              </tr>
            </thead>
            <tbody>
              {tickets.length === 0 ? (
                <tr>
                  <td colSpan={7}>No tickets match.</td>
                </tr>
              ) : (
                tickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>
                      <Link href={`/admin/tickets/${ticket.id}`}>
                        {ticketLabel(ticket.number)} {ticket.subject}
                      </Link>
                    </td>
                    <td>
                      {ticket.customer.name}
                      <div className="fine">{ticket.customer.email}</div>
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
                    <td>{ticket.assignee?.name ?? "Unassigned"}</td>
                    <td>{slaPhrase(ticket.slaDueAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
      <Pager page={page} pages={pages} path="/admin/queue" params={sp} />
    </>
  );
}
