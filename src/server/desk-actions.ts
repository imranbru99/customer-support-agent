"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";
import { actorWith, setSessionCookie } from "@/lib/auth";
import { dbError } from "@/lib/db-error";
import { checked, field, firstIssue } from "@/lib/form";
import { enqueueJob, processPendingJobs } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import { emailSchema, macroSchema, nameSchema, passwordSchema, roleNameSchema, ruleSchema } from "@/lib/validators";

function refreshDesk() {
  revalidatePath("/admin");
  revalidatePath("/admin/macros");
  revalidatePath("/admin/rules");
  revalidatePath("/admin/users");
  revalidatePath("/admin/roles");
  revalidatePath("/admin/settings");
  revalidatePath("/admin/jobs");
  revalidatePath("/admin/queue");
}

async function keepAnAdmin(
  target: { id: string; active: boolean; role: { name: string } },
  next: { active: boolean; roleName: string },
) {
  const was = target.role.name === "ADMIN" && target.active;
  const will = next.roleName === "ADMIN" && next.active;
  if (!was || will) return null;
  const others = await prisma.user.count({
    where: { active: true, role: { name: "ADMIN" }, id: { not: target.id } },
  });
  if (others === 0) return "Keep at least one active administrator.";
  return null;
}

export async function saveMacroAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("macros.manage");
  if (!gate.user) return { error: gate.error };
  const parsed = macroSchema.safeParse({
    title: field(formData, "title"),
    topic: field(formData, "topic"),
    body: field(formData, "body"),
    active: checked(formData, "active"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const id = field(formData, "id");
  try {
    if (id) {
      await prisma.macro.update({ where: { id }, data: parsed.data });
    } else {
      await prisma.macro.create({ data: parsed.data });
    }
  } catch (error) {
    return { error: dbError(error, "Could not save that macro.") };
  }
  await audit({
    actorId: gate.user.id,
    action: id ? "macro.update" : "macro.create",
    entity: "Macro",
    entityId: id || null,
    meta: { title: parsed.data.title },
  });
  refreshDesk();
  return { ok: id ? "Macro updated." : "Macro created." };
}

export async function deleteMacroAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("macros.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  try {
    await prisma.macro.delete({ where: { id } });
  } catch (error) {
    return { error: dbError(error, "Could not delete that macro.") };
  }
  await audit({ actorId: gate.user.id, action: "macro.delete", entity: "Macro", entityId: id });
  refreshDesk();
  return { ok: "Macro deleted." };
}

export async function saveRuleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("rules.manage");
  if (!gate.user) return { error: gate.error };
  const parsed = ruleSchema.safeParse({
    name: field(formData, "name"),
    keyword: field(formData, "keyword").toLowerCase(),
    targetPriority: field(formData, "targetPriority"),
    active: checked(formData, "active"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const id = field(formData, "id");
  try {
    if (id) await prisma.escalationRule.update({ where: { id }, data: parsed.data });
    else await prisma.escalationRule.create({ data: parsed.data });
  } catch (error) {
    return { error: dbError(error, "Could not save that rule.") };
  }
  await audit({
    actorId: gate.user.id,
    action: id ? "rule.update" : "rule.create",
    entity: "EscalationRule",
    entityId: id || null,
    meta: { name: parsed.data.name, keyword: parsed.data.keyword },
  });
  refreshDesk();
  return { ok: id ? "Rule updated." : "Rule created." };
}

export async function deleteRuleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("rules.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  await prisma.escalationRule.delete({ where: { id } });
  await audit({ actorId: gate.user.id, action: "rule.delete", entity: "EscalationRule", entityId: id });
  refreshDesk();
  return { ok: "Rule deleted." };
}

export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("users.write");
  if (!gate.user) return { error: gate.error };
  const name = nameSchema.safeParse(field(formData, "name"));
  if (!name.success) return { error: firstIssue(name.error) };
  const email = emailSchema.safeParse(field(formData, "email"));
  if (!email.success) return { error: firstIssue(email.error) };
  const password = passwordSchema.safeParse(field(formData, "password"));
  if (!password.success) return { error: firstIssue(password.error) };
  const role = await prisma.role.findUnique({ where: { id: field(formData, "roleId") } });
  if (!role) return { error: "Choose a role." };
  if (gate.user.role.name !== "ADMIN" && role.name === "ADMIN") {
    return { error: "Only an administrator can grant the admin role." };
  }
  try {
    const created = await prisma.user.create({
      data: {
        name: name.data,
        email: email.data,
        passwordHash: await hash(password.data, 10),
        roleId: role.id,
        active: checked(formData, "active"),
        customerProfile:
          role.name === "USER"
            ? { create: { company: "", phone: "", timezone: "UTC" } }
            : undefined,
      },
    });
    await audit({
      actorId: gate.user.id,
      action: "user.create",
      entity: "User",
      entityId: created.id,
      meta: { email: created.email, role: role.name },
    });
  } catch (error) {
    return { error: dbError(error, "Could not create that account.") };
  }
  refreshDesk();
  return { ok: "Account created." };
}

export async function updateUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("users.write");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  const target = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!target) return { error: "Account not found." };
  const name = nameSchema.safeParse(field(formData, "name"));
  if (!name.success) return { error: firstIssue(name.error) };
  const email = emailSchema.safeParse(field(formData, "email"));
  if (!email.success) return { error: firstIssue(email.error) };
  const role = await prisma.role.findUnique({ where: { id: field(formData, "roleId") } });
  if (!role) return { error: "Choose a role." };
  if (gate.user.role.name !== "ADMIN" && role.name === "ADMIN") {
    return { error: "Only an administrator can grant the admin role." };
  }
  if (gate.user.role.name !== "ADMIN" && target.role.name === "ADMIN") {
    return { error: "Only an administrator can edit an admin account." };
  }
  const active = checked(formData, "active");
  if (!active && target.id === gate.user.id) return { error: "You cannot disable your own account." };
  const blocked = await keepAnAdmin(target, { active, roleName: role.name });
  if (blocked) return { error: blocked };
  const passwordRaw = field(formData, "password");
  let passwordHash: string | undefined;
  if (passwordRaw) {
    const password = passwordSchema.safeParse(passwordRaw);
    if (!password.success) return { error: firstIssue(password.error) };
    passwordHash = await hash(password.data, 10);
  }
  const bump =
    role.id !== target.roleId ||
    Boolean(passwordHash) ||
    active !== target.active ||
    email.data !== target.email;
  try {
    const updated = await prisma.user.update({
      where: { id },
      data: {
        name: name.data,
        email: email.data,
        roleId: role.id,
        active,
        passwordHash,
        sessionVersion: bump ? { increment: 1 } : undefined,
        customerProfile:
          role.name === "USER"
            ? { upsert: { create: { timezone: "UTC" }, update: {} } }
            : undefined,
      },
    });
    if (updated.id === gate.user.id && active) {
      await setSessionCookie({
        sub: updated.id,
        role: role.name,
        email: updated.email,
        sv: updated.sessionVersion,
      });
    }
  } catch (error) {
    return { error: dbError(error, "Could not update that account.") };
  }
  await audit({
    actorId: gate.user.id,
    action: "user.update",
    entity: "User",
    entityId: id,
    meta: { role: role.name, active },
  });
  refreshDesk();
  return { ok: "Account updated." };
}

export async function deleteUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("users.delete");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  if (id === gate.user.id) return { error: "You cannot delete your own account." };
  const target = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!target) return { error: "Account not found." };
  const blocked = await keepAnAdmin(target, { active: false, roleName: target.role.name });
  if (blocked) return { error: blocked };
  try {
    await prisma.user.delete({ where: { id } });
  } catch (error) {
    return { error: dbError(error, "This account still has tickets or messages. Deactivate it instead.") };
  }
  await audit({ actorId: gate.user.id, action: "user.delete", entity: "User", entityId: id, meta: { email: target.email } });
  refreshDesk();
  return { ok: "Account deleted." };
}

export async function createRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("roles.manage");
  if (!gate.user) return { error: gate.error };
  const name = roleNameSchema.safeParse(field(formData, "name"));
  if (!name.success) return { error: firstIssue(name.error) };
  const description = field(formData, "description").trim();
  if (description.length < 8) return { error: "Describe what this role is for." };
  if (["ADMIN", "STAFF", "USER"].includes(name.data)) return { error: "That system role already exists." };
  const permissionIds = formData.getAll("permissionId").map(String);
  try {
    const role = await prisma.role.create({
      data: {
        name: name.data,
        description,
        system: false,
        permissions: { connect: permissionIds.map((pid) => ({ id: pid })) },
      },
    });
    await audit({ actorId: gate.user.id, action: "role.create", entity: "Role", entityId: role.id, meta: { name: role.name } });
  } catch (error) {
    return { error: dbError(error, "Could not create that role.") };
  }
  refreshDesk();
  return { ok: "Role created." };
}

export async function updateRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("roles.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "roleId");
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) return { error: "Role not found." };
  const description = field(formData, "description").trim();
  if (description.length < 8) return { error: "Describe what this role is for." };
  let permissionIds = formData.getAll("permissionId").map(String);
  if (role.name === "ADMIN") {
    const all = await prisma.permission.findMany({ select: { id: true } });
    permissionIds = all.map((permission) => permission.id);
  }
  if (role.name === "USER") {
    permissionIds = [];
  }
  await prisma.role.update({
    where: { id },
    data: {
      description,
      permissions: { set: permissionIds.map((pid) => ({ id: pid })) },
    },
  });
  await audit({ actorId: gate.user.id, action: "role.update", entity: "Role", entityId: id, meta: { name: role.name } });
  refreshDesk();
  return {
    ok:
      role.name === "ADMIN"
        ? "Administrator keeps every permission."
        : role.name === "USER"
          ? "Customer role stays without desk permissions."
          : "Role updated.",
  };
}

export async function deleteRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("roles.manage");
  if (!gate.user) return { error: gate.error };
  const id = field(formData, "id");
  const role = await prisma.role.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
  if (!role) return { error: "Role not found." };
  if (role.system) return { error: "System roles cannot be deleted." };
  if (role._count.users > 0) return { error: "Move people off this role before deleting it." };
  await prisma.role.delete({ where: { id } });
  await audit({ actorId: gate.user.id, action: "role.delete", entity: "Role", entityId: id, meta: { name: role.name } });
  refreshDesk();
  return { ok: "Role deleted." };
}

export async function updateSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actorWith("settings.manage");
  if (!gate.user) return { error: gate.error };
  const support = emailSchema.safeParse(field(formData, "supportEmail"));
  if (!support.success) return { error: firstIssue(support.error) };
  const productName = field(formData, "productName").trim();
  if (productName.length < 2 || productName.length > 80) return { error: "Enter a product name." };
  const pairs: Record<string, string> = {
    supportEmail: support.data,
    productName,
    smartRoutingEnabled: checked(formData, "smartRoutingEnabled") ? "true" : "false",
    autoEscalateEnabled: checked(formData, "autoEscalateEnabled") ? "true" : "false",
  };
  for (const [key, value] of Object.entries(pairs)) {
    await prisma.setting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });
  }
  await audit({ actorId: gate.user.id, action: "settings.update", entity: "Setting", meta: pairs });
  refreshDesk();
  revalidatePath("/");
  revalidatePath("/contact");
  return { ok: "Settings saved." };
}

export async function enqueueSweepAction(_prev: ActionState, _formData: FormData): Promise<ActionState> {
  const gate = await actorWith("jobs.manage");
  if (!gate.user) return { error: gate.error };
  const job = await enqueueJob("SLA_SWEEP", {});
  await audit({ actorId: gate.user.id, action: "job.run", entity: "Job", entityId: job.id, meta: { type: "SLA_SWEEP", queued: true } });
  refreshDesk();
  return { ok: "SLA sweep is queued. Run jobs to process it." };
}

export async function runJobsAction(_prev: ActionState, _formData: FormData): Promise<ActionState> {
  const gate = await actorWith("jobs.manage");
  if (!gate.user) return { error: gate.error };
  const result = await processPendingJobs();
  await audit({ actorId: gate.user.id, action: "job.run", entity: "Job", meta: result });
  refreshDesk();
  revalidatePath("/admin/notifications");
  return {
    ok: `Processed ${result.processed} job(s). ${result.failed} failed. SLA sweep escalated ${result.escalated}.`,
  };
}
