import { ActionForm, SubmitButton } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { PERMISSIONS, hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createRoleAction, deleteRoleAction, updateRoleAction } from "@/server/desk-actions";

export default async function RolesPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "roles.manage")) return <Forbidden action="editing roles" />;
  const [roles, permissions] = await Promise.all([
    prisma.role.findMany({
      orderBy: { name: "asc" },
      include: { permissions: true, _count: { select: { users: true } } },
    }),
    prisma.permission.findMany({ orderBy: { key: "asc" } }),
  ]);
  return (
    <>
      <header className="page-intro">
        <h1>Roles</h1>
        <p>ADMIN always keeps every permission. USER never receives desk permissions. STAFF cannot open this page.</p>
      </header>
      <ActionForm action={createRoleAction} className="card card-pad form-grid" submitLabel="Create role">
        <label className="field">
          Name
          <input className="input" name="name" required placeholder="AUDITOR" />
        </label>
        <label className="field">
          Description
          <input className="input" name="description" required />
        </label>
        <fieldset>
          <legend>Permissions</legend>
          {permissions.map((permission) => (
            <label key={permission.id} className="check">
              <input type="checkbox" name="permissionId" value={permission.id} />
              {permission.key}
              <span className="hint">{permission.description}</span>
            </label>
          ))}
        </fieldset>
      </ActionForm>
      <div className="form-grid" style={{ marginTop: "1rem" }}>
        {roles.map((role) => {
          const owned = new Set(role.permissions.map((permission) => permission.id));
          return (
            <article key={role.id} className="card card-pad">
              <p className="kicker">
                {role.system ? "System role" : "Custom role"} · {role._count.users} people
              </p>
              <h2>{role.name}</h2>
              <ActionForm action={updateRoleAction} className="form-grid" submitLabel="Save role" submitClassName="btn">
                <input type="hidden" name="roleId" value={role.id} />
                <label className="field">
                  Description
                  <input className="input" name="description" required defaultValue={role.description} />
                </label>
                {role.name === "USER" ? (
                  <p className="hint">Customers stay outside the desk. Saving clears any desk permissions.</p>
                ) : (
                  <fieldset>
                    <legend>Permissions</legend>
                    {permissions.map((permission) => (
                      <label key={permission.id} className="check">
                        <input
                          type="checkbox"
                          name="permissionId"
                          value={permission.id}
                          defaultChecked={role.name === "ADMIN" || owned.has(permission.id)}
                          disabled={role.name === "ADMIN"}
                        />
                        {permission.key}
                      </label>
                    ))}
                  </fieldset>
                )}
                {role.name === "ADMIN" ? <p className="hint">The administrator role cannot be narrowed.</p> : null}
              </ActionForm>
              {!role.system ? (
                <ActionForm action={deleteRoleAction} confirmMessage="Delete this role?" submitLabel="">
                  <input type="hidden" name="id" value={role.id} />
                  <SubmitButton label="Delete role" className="btn btn-danger btn-small" />
                </ActionForm>
              ) : null}
            </article>
          );
        })}
      </div>
      <p className="fine">Known permission keys: {PERMISSIONS.map(([key]) => key).join(", ")}.</p>
    </>
  );
}
