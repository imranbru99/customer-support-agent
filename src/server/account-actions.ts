"use server";

import { compare, hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";
import { requireCustomer, setSessionCookie } from "@/lib/auth";
import { field, firstIssue } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { TIMEZONES } from "@/lib/timezones";
import { passwordSchema, profileSchema } from "@/lib/validators";

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireCustomer();
  const parsed = profileSchema.safeParse({
    name: field(formData, "name"),
    company: field(formData, "company"),
    phone: field(formData, "phone"),
    timezone: field(formData, "timezone"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  if (!(TIMEZONES as readonly string[]).includes(parsed.data.timezone)) {
    return { error: "Choose a timezone from the list." };
  }
  await prisma.user.update({
    where: { id: user.id },
    data: {
      name: parsed.data.name,
      customerProfile: {
        upsert: {
          create: {
            company: parsed.data.company,
            phone: parsed.data.phone,
            timezone: parsed.data.timezone,
          },
          update: {
            company: parsed.data.company,
            phone: parsed.data.phone,
            timezone: parsed.data.timezone,
          },
        },
      },
    },
  });
  await audit({ actorId: user.id, action: "profile.update", entity: "User", entityId: user.id });
  revalidatePath("/app/settings");
  revalidatePath("/app");
  return { ok: "Profile saved." };
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireCustomer();
  const current = field(formData, "current");
  const parsed = passwordSchema.safeParse(field(formData, "password"));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  if (field(formData, "password") !== field(formData, "confirm")) {
    return { error: "New passwords do not match." };
  }
  const row = await prisma.user.findUnique({ where: { id: user.id }, include: { role: true } });
  if (!row) return { error: "Account not found." };
  const ok = await compare(current, row.passwordHash);
  if (!ok) return { error: "Current password is incorrect." };
  const passwordHash = await hash(parsed.data, 10);
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash, sessionVersion: { increment: 1 } },
  });
  await setSessionCookie({
    sub: updated.id,
    role: row.role.name,
    email: updated.email,
    sv: updated.sessionVersion,
  });
  await audit({ actorId: user.id, action: "password.change", entity: "User", entityId: user.id });
  return { ok: "Password updated. Other sessions are signed out." };
}
