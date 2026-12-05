import Link from "next/link";
import { site } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <strong>{site.name}</strong>
          <p className="fine" style={{ marginTop: "0.4rem" }}>
            Tickets, macros, and a human escalation path. The job queue is ready for a future model without changing the desk.
          </p>
        </div>
        <div>
          <p className="kicker">Product</p>
          <Link href="/features">Features</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/blog">Blog</Link>
        </div>
        <div>
          <p className="kicker">Company</p>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/login">Sign in</Link>
        </div>
        <div>
          <p className="kicker">Legal</p>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
      </div>
    </footer>
  );
}
