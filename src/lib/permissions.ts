export const PERMISSIONS = [
  ["tickets.read", "View the queue and ticket threads"],
  ["tickets.reply", "Send a public reply on a ticket"],
  ["tickets.assign", "Assign or clear a ticket owner"],
  ["tickets.note", "Write internal notes"],
  ["tickets.status", "Change status and priority"],
  ["macros.read", "View macros and suggestions"],
  ["macros.apply", "Insert a macro as a public reply"],
  ["macros.manage", "Create, edit, and delete macros"],
  ["rules.manage", "Create, edit, and delete escalation rules"],
  ["users.read", "View accounts"],
  ["users.write", "Create and update accounts"],
  ["users.delete", "Delete accounts"],
  ["roles.manage", "Create and edit roles and their permissions"],
  ["audit.read", "Read the audit log"],
  ["jobs.manage", "View and run the job queue"],
  ["settings.manage", "Edit settings, plans, testimonials, and feature flags"],
  ["blog.manage", "Write and publish blog posts"],
  ["notifications.read", "Read desk notifications"],
  ["export.csv", "Download the ticket CSV"],
  ["media.manage", "Upload and remove media"],
  ["messages.read", "Read contact form messages"],
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number][0];

export const STAFF_DENIED = new Set<PermissionKey>(["users.delete", "roles.manage"]);

export function hasPermission(
  user: { role: { permissions: { key: string }[] } },
  key: string,
) {
  return user.role.permissions.some((permission) => permission.key === key);
}
