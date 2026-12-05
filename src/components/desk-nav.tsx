"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function DeskNav({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Desk">
      {items.map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href} className="nav-link" aria-current={active ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function CustomerNav() {
  const pathname = usePathname();
  const items = [
    { href: "/app", label: "Dashboard" },
    { href: "/app/tickets", label: "My tickets" },
    { href: "/app/tickets/new", label: "New ticket" },
    { href: "/app/notifications", label: "Updates" },
    { href: "/app/settings", label: "Settings" },
  ];
  return (
    <nav aria-label="Your account">
      {items.map((item) => {
        const active =
          item.href === "/app"
            ? pathname === "/app"
            : item.href === "/app/tickets"
              ? pathname === "/app/tickets"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href} className="nav-link" aria-current={active ? "page" : undefined}>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
