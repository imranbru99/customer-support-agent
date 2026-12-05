import { ActionForm, SubmitButton } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { PRIORITIES, PRIORITY_LABELS } from "@/lib/routing-rules";
import { deleteRuleAction, saveRuleAction } from "@/server/desk-actions";

export default async function RulesPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "rules.manage")) return <Forbidden action="editing escalation rules" />;
  const rules = await prisma.escalationRule.findMany({ orderBy: { name: "asc" } });
  return (
    <>
      <header className="page-intro">
        <h1>Escalation rules</h1>
        <p>A keyword match raises priority up to the target. Matching uses a word boundary, so refund also matches refunded. Built-in words refund, down, and legal still apply when smart routing is on.</p>
      </header>
      <ActionForm action={saveRuleAction} className="card card-pad form-grid" submitLabel="Create rule">
        <label className="field">
          Name
          <input className="input" name="name" required maxLength={80} />
        </label>
        <label className="field">
          Keyword
          <input className="input" name="keyword" required maxLength={40} />
        </label>
        <label className="field">
          Target priority
          <select className="select" name="targetPriority" defaultValue="high">
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" name="active" defaultChecked /> Active
        </label>
      </ActionForm>
      <div className="form-grid" style={{ marginTop: "1rem" }}>
        {rules.map((rule) => (
          <article key={rule.id} className="card card-pad">
            <ActionForm action={saveRuleAction} className="form-grid" submitLabel="Save rule" submitClassName="btn">
              <input type="hidden" name="id" value={rule.id} />
              <label className="field">
                Name
                <input className="input" name="name" required defaultValue={rule.name} />
              </label>
              <label className="field">
                Keyword
                <input className="input" name="keyword" required defaultValue={rule.keyword} />
              </label>
              <label className="field">
                Target priority
                <select className="select" name="targetPriority" defaultValue={rule.targetPriority}>
                  {PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {PRIORITY_LABELS[priority]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="check">
                <input type="checkbox" name="active" defaultChecked={rule.active} /> Active
              </label>
            </ActionForm>
            <ActionForm action={deleteRuleAction} confirmMessage="Delete this rule?" submitLabel="">
              <input type="hidden" name="id" value={rule.id} />
              <SubmitButton label="Delete" className="btn btn-danger btn-small" pendingLabel="Deleting…" />
            </ActionForm>
          </article>
        ))}
      </div>
    </>
  );
}
