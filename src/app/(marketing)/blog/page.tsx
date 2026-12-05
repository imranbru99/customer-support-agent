import Link from "next/link";
import type { Metadata } from "next";
import { formatWhen } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Blog",
  description: "Notes on topic routing, macros, and when a ticket should reach a person.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage() {
  const posts = await prisma.blogPost.findMany({
    where: { published: true },
    orderBy: { publishedAt: "desc" },
  });
  return (
    <article className="wrap section">
      <p className="kicker">Blog</p>
      <h1>Notes from the desk.</h1>
      <div className="card-grid" style={{ marginTop: "1.2rem" }}>
        {posts.length === 0 ? <p>No published posts yet.</p> : null}
        {posts.map((post) => (
          <article key={post.id} className="card card-pad">
            <p className="fine">{post.publishedAt ? formatWhen(post.publishedAt) : "Draft"}</p>
            <h2>
              <Link href={`/blog/${post.slug}`}>{post.title}</Link>
            </h2>
            <p>{post.excerpt}</p>
            <Link className="btn btn-small" href={`/blog/${post.slug}`} style={{ marginTop: "0.8rem" }}>
              Read the note
            </Link>
          </article>
        ))}
      </div>
    </article>
  );
}
