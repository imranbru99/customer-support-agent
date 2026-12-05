import { ActionForm } from "@/components/action-form";
import { requireCustomer } from "@/lib/auth";
import { TIMEZONES } from "@/lib/timezones";
import { changePasswordAction, updateProfileAction } from "@/server/account-actions";

export default async function SettingsPage() {
  const user = await requireCustomer();
  const profile = user.customerProfile;
  const zone = profile?.timezone || "UTC";
  return (
    <>
      <header className="page-intro">
        <h1>Profile and settings</h1>
        <p>Your email stays on the account. An administrator can change it. Theme is stored in this browser only.</p>
      </header>
      <div className="split">
        <ActionForm action={updateProfileAction} className="card card-pad form-grid" submitLabel="Save profile">
          <label className="field">
            Name
            <input className="input" name="name" required defaultValue={user.name} maxLength={80} />
          </label>
          <label className="field">
            Email
            <input className="input" value={user.email} readOnly aria-readonly="true" />
          </label>
          <label className="field">
            Company
            <input className="input" name="company" defaultValue={profile?.company ?? ""} maxLength={80} />
          </label>
          <label className="field">
            Phone
            <input className="input" name="phone" defaultValue={profile?.phone ?? ""} maxLength={30} autoComplete="tel" />
          </label>
          <label className="field">
            Timezone
            <select className="select" name="timezone" defaultValue={zone}>
              {TIMEZONES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </ActionForm>
        <ActionForm action={changePasswordAction} className="card card-pad form-grid" submitLabel="Change password">
          <label className="field">
            Current password
            <input className="input" name="current" type="password" required autoComplete="current-password" />
          </label>
          <label className="field">
            New password
            <input className="input" name="password" type="password" required autoComplete="new-password" minLength={8} />
          </label>
          <label className="field">
            Confirm new password
            <input className="input" name="confirm" type="password" required autoComplete="new-password" minLength={8} />
          </label>
          <p className="hint">Use at least 8 characters, with a letter and a number.</p>
        </ActionForm>
      </div>
    </>
  );
}
