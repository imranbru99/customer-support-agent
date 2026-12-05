import { prisma } from "@/lib/prisma";

export async function getSetting(key: string, fallback = "") {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

export async function getFlag(key: string, fallback = true) {
  const value = await getSetting(key, fallback ? "true" : "false");
  return value === "true" || value === "1";
}

export async function getFlags() {
  const [smartRoutingEnabled, autoEscalateEnabled, supportEmail, productName] = await Promise.all([
    getFlag("smartRoutingEnabled", true),
    getFlag("autoEscalateEnabled", true),
    getSetting("supportEmail", "support@supportagent.test"),
    getSetting("productName", "Customer Support Agent"),
  ]);
  return { smartRoutingEnabled, autoEscalateEnabled, supportEmail, productName };
}
