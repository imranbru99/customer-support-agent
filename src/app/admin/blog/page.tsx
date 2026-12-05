import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { formatWhen } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { deletePostAction } from "@/server/content-actions";

export default async function AdminBlogPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "blog.manage")) return <Forbidden action="editing the blog" />;
  const posts = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
  return (
    <>
      <header className="page-intro">
        <h1>Blog</h1>
        <p>Published posts appear on the public blog. Drafts stay here.</p>
      </header>
      <Link className="btn btn-primary" href="/admin/blog/new">
        New post
      </Link>
      <div className="form-grid" style={{ marginTop: "1rem" }}>
        {posts.map((post) => (
          <article key={post.id} className="card card-pad">
            <p className="kicker">{post.published ? "Published" : "Draft"}</p>
            <h2>
              <Link href={`/admin/blog/${post.id}`}>{post.title}</Link>
            </h2>
            <p className="fine">{post.slug} · {formatWhen(post.updatedAt)}</p>
            <ActionForm action={deletePostAction} confirmMessage="Delete this post?" submitLabel="">
              <input type="hidden" name="id" value={post.id} />
              <SubmitButton label="Delete" className="btn btn-danger btn-small" />
            </ActionForm>
          </article>
        ))}
      </div>
    </>
  );
}
