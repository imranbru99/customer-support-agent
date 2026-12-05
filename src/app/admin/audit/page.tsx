import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { formatWhen } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string }>;
}) {
  const user = await requireDesk();
  if (!hasPermission(user, "audit.read")) return <Forbidden action="reading the audit log" />;
  const { action } = await searchParams;
  const logs = await prisma.auditLog.findMany({
    where: action ? { action: { contains: action } } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { actor: { select: { name: true, email: true } } },
  });
  return (
    <>
      <header className="page-intro">
        <h1>Audit log</h1>
        <p>The latest 100 events. Filter by an action name such as ticket.routed or auth.login.</p>
      </header>
      <form className="filters" method="get">
        <label className="field">
          Action contains
          <input className="input" name="action" defaultValue={action ?? ""} />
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
                <th>When</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{formatWhen(log.createdAt)}</td>
                  <td>{log.actor?.name ?? "System"}</td>
                  <td>{log.action}</td>
                  <td>
                    {log.entity}
                    {log.entityId ? <div className="fine">{log.entityId}</div> : null}
                  </td>
                  <td className="fine">{log.meta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
