"use server";

import { revalidatePath } from "next/cache";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/lib/action-state";
import { requireUser } from "@/lib/auth";
import { field } from "@/lib/form";

export async function markNotificationReadAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const id = field(formData, "id");
  const { prisma } = await import("@/lib/prisma");
  const note = await prisma.notification.findFirst({ where: { id, userId: user.id } });
  if (!note) return { error: "Notification not found." };
  await prisma.notification.update({ where: { id }, data: { read: true } });
  await audit({ actorId: user.id, action: "notification.read", entity: "Notification", entityId: id });
  revalidatePath("/admin/notifications");
  revalidatePath("/app/notifications");
  revalidatePath("/admin");
  revalidatePath("/app");
  return { ok: "Marked read." };
}

export async function markAllNotificationsReadAction(_prev: ActionState, _formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const { prisma } = await import("@/lib/prisma");
  await prisma.notification.updateMany({ where: { userId: user.id, read: false }, data: { read: true } });
  await audit({ actorId: user.id, action: "notification.read", entity: "Notification", meta: { all: true } });
  revalidatePath("/admin/notifications");
  revalidatePath("/app/notifications");
  revalidatePath("/admin");
  revalidatePath("/app");
  return { ok: "All notifications marked read." };
}
