import { ActionForm } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { SLA_HOURS } from "@/lib/routing-rules";
import { getFlags } from "@/lib/settings";
import { updateSettingsAction } from "@/server/desk-actions";

export default async function SettingsAdminPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "settings.manage")) return <Forbidden action="editing settings" />;
  const flags = await getFlags();
  return (
    <>
      <header className="page-intro">
        <h1>Settings</h1>
        <p>Feature flags change routing for the next job. SLA hours stay in code: urgent {SLA_HOURS.urgent}h, high {SLA_HOURS.high}h, normal {SLA_HOURS.normal}h, low {SLA_HOURS.low}h.</p>
      </header>
      <ActionForm action={updateSettingsAction} className="card card-pad form-grid" submitLabel="Save settings">
        <label className="field">
          Product name
          <input className="input" name="productName" required defaultValue={flags.productName} />
        </label>
        <label className="field">
          Support email
          <input className="input" name="supportEmail" type="email" required defaultValue={flags.supportEmail} />
        </label>
        <label className="check">
          <input type="checkbox" name="smartRoutingEnabled" defaultChecked={flags.smartRoutingEnabled} />
          smartRoutingEnabled — keyword priority and topic detection
        </label>
        <label className="check">
          <input type="checkbox" name="autoEscalateEnabled" defaultChecked={flags.autoEscalateEnabled} />
          autoEscalateEnabled — escalate on urgent priority, anger words, or a breached SLA
        </label>
      </ActionForm>
    </>
  );
}
