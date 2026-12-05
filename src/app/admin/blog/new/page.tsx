import { Forbidden } from "@/components/forbidden";
import { PostForm } from "@/components/post-form";
import { requireDesk } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

export default async function NewPostPage() {
  const user = await requireDesk();
  if (!hasPermission(user, "blog.manage")) return <Forbidden action="editing the blog" />;
  return (
    <>
      <header className="page-intro">
        <h1>New post</h1>
      </header>
      <PostForm />
    </>
  );
}
