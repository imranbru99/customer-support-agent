import { prisma } from "@/lib/prisma";

export async function notifyUsers(
  userIds: string[],
  input: { title: string; body: string; href?: string | null },
) {
  const unique = [...new Set(userIds)];
  if (!unique.length) return;
  await prisma.notification.createMany({
    data: unique.map((userId) => ({
      userId,
      title: input.title,
      body: input.body,
      href: input.href ?? null,
    })),
  });
}

export async function notifyDesk(input: {
  title: string;
  body: string;
  href?: string | null;
  dedupeHours?: number;
}) {
  const people = await prisma.user.findMany({
    where: { active: true, role: { name: { not: "USER" } } },
    select: { id: true },
  });
  let ids = people.map((person) => person.id);
  if (input.href && input.dedupeHours) {
    const since = new Date(Date.now() - input.dedupeHours * 60 * 60 * 1000);
    const existing = await prisma.notification.findMany({
      where: {
        href: input.href,
        title: input.title,
        userId: { in: ids },
        createdAt: { gte: since },
      },
      select: { userId: true },
    });
    const skip = new Set(existing.map((row) => row.userId));
    ids = ids.filter((id) => !skip.has(id));
  }
  await notifyUsers(ids, input);
}
