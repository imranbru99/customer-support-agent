import Link from "next/link";

export function Pager({
  page,
  pages,
  path,
  params,
}: {
  page: number;
  pages: number;
  path: string;
  params: Record<string, string | undefined>;
}) {
  if (pages <= 1) return null;
  function href(next: number) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) search.set(key, value);
    }
    search.set("page", String(next));
    return `${path}?${search.toString()}`;
  }
  return (
    <nav aria-label="Pagination" className="header-actions" style={{ marginTop: "1rem" }}>
      {page > 1 ? (
        <Link className="btn btn-ghost btn-small" href={href(page - 1)}>
          Previous
        </Link>
      ) : (
        <span className="fine">Previous</span>
      )}
      <span className="fine">
        Page {page} of {pages}
      </span>
      {page < pages ? (
        <Link className="btn btn-ghost btn-small" href={href(page + 1)}>
          Next
        </Link>
      ) : (
        <span className="fine">Next</span>
      )}
    </nav>
  );
}
