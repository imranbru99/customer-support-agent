import { ActionForm, SubmitButton } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createUserAction, deleteUserAction, updateUserAction } from "@/server/desk-actions";

export default async function UsersPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "users.read") && !hasPermission(user, "users.write")) {
    return <Forbidden action="viewing users" />;
  }
  const [people, roles] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "asc" }, include: { role: true } }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);
  const canWrite = hasPermission(user, "users.write");
  const canDelete = hasPermission(user, "users.delete");
  const roleChoices = roles.filter((role) => user.role.name === "ADMIN" || role.name !== "ADMIN");
  return (
    <>
      <header className="page-intro">
        <h1>Users</h1>
        <p>Staff can create and update accounts. Only an administrator can delete an account or grant the admin role.</p>
      </header>
      {canWrite ? (
        <ActionForm action={createUserAction} className="card card-pad form-grid" submitLabel="Create account">
          <label className="field">
            Name
            <input className="input" name="name" required />
          </label>
          <label className="field">
            Email
            <input className="input" name="email" type="email" required />
          </label>
          <label className="field">
            Password
            <input className="input" name="password" type="password" required minLength={8} autoComplete="new-password" />
          </label>
          <label className="field">
            Role
            <select className="select" name="roleId" defaultValue={roleChoices.find((role) => role.name === "USER")?.id}>
              {roleChoices.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </label>
          <label className="check">
            <input type="checkbox" name="active" defaultChecked /> Active
          </label>
        </ActionForm>
      ) : null}
      <div className="form-grid" style={{ marginTop: "1rem" }}>
        {people.map((person) => (
          <article key={person.id} className="card card-pad">
            <p className="fine">{person.role.name}{person.active ? "" : " · disabled"}</p>
            {canWrite && (user.role.name === "ADMIN" || person.role.name !== "ADMIN") ? (
              <ActionForm action={updateUserAction} className="form-grid" submitLabel="Save account" submitClassName="btn">
                <input type="hidden" name="id" value={person.id} />
                <label className="field">
                  Name
                  <input className="input" name="name" required defaultValue={person.name} />
                </label>
                <label className="field">
                  Email
                  <input className="input" name="email" type="email" required defaultValue={person.email} />
                </label>
                <label className="field">
                  New password
                  <input className="input" name="password" type="password" autoComplete="new-password" placeholder="Leave blank to keep" />
                </label>
                <label className="field">
                  Role
                  <select className="select" name="roleId" defaultValue={person.roleId}>
                    {(user.role.name === "ADMIN" ? roles : roleChoices).map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="check">
                  <input type="checkbox" name="active" defaultChecked={person.active} /> Active
                </label>
              </ActionForm>
            ) : (
              <>
                <h2>{person.name}</h2>
                <p>{person.email}</p>
              </>
            )}
            {canDelete && person.id !== user.id ? (
              <ActionForm action={deleteUserAction} confirmMessage="Delete this account?" submitLabel="">
                <input type="hidden" name="id" value={person.id} />
                <SubmitButton label="Delete" className="btn btn-danger btn-small" pendingLabel="Deleting…" />
              </ActionForm>
            ) : null}
          </article>
        ))}
      </div>
    </>
  );
}
