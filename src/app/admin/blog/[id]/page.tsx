import { notFound } from "next/navigation";
import { Forbidden } from "@/components/forbidden";
import { PostForm } from "@/components/post-form";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireDesk();
  if (!hasPermission(user, "blog.manage")) return <Forbidden action="editing the blog" />;
  const { id } = await params;
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) notFound();
  return (
    <>
      <header className="page-intro">
        <h1>Edit post</h1>
      </header>
      <PostForm post={post} />
    </>
  );
}
