import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="wrap section">
      <p className="kicker">404</p>
      <h1>That page is not on this desk.</h1>
      <p className="lede">The link may be old, or the ticket may belong to another account.</p>
      <p style={{ marginTop: "1rem" }}>
        <Link className="btn btn-primary" href="/">
          Back home
        </Link>
      </p>
    </main>
  );
}
