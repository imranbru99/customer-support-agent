import { ActionForm } from "@/components/action-form";
import { savePostAction } from "@/server/content-actions";

export function PostForm({
  post,
}: {
  post?: { id: string; title: string; slug: string; excerpt: string; content: string; published: boolean };
}) {
  return (
    <ActionForm action={savePostAction} className="card card-pad form-grid" submitLabel={post ? "Save post" : "Create post"}>
      {post ? <input type="hidden" name="id" value={post.id} /> : null}
      <label className="field">
        Title
        <input className="input" name="title" required defaultValue={post?.title ?? ""} />
      </label>
      <label className="field">
        Slug
        <input className="input" name="slug" defaultValue={post?.slug ?? ""} placeholder="Leave blank to build one from the title" />
      </label>
      <label className="field">
        Excerpt
        <textarea className="textarea" name="excerpt" required defaultValue={post?.excerpt ?? ""} />
      </label>
      <label className="field">
        Content
        <textarea className="textarea" name="content" required defaultValue={post?.content ?? ""} style={{ minHeight: "16rem" }} />
      </label>
      <p className="hint">Separate paragraphs with a blank line. Content is stored as text, not HTML.</p>
      <label className="check">
        <input type="checkbox" name="published" defaultChecked={post?.published ?? false} /> Published
      </label>
    </ActionForm>
  );
}
