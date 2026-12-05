import { ActionForm, SubmitButton } from "@/components/action-form";
import { Forbidden } from "@/components/forbidden";
import { requireDesk } from "@/lib/auth";
import { formatWhen } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { deleteMediaAction } from "@/server/media-actions";

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<{ uploaded?: string; error?: string }>;
}) {
  const user = await requireDesk();
  if (!hasPermission(user, "media.manage")) return <Forbidden action="managing media" />;
  const sp = await searchParams;
  const assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <>
      <header className="page-intro">
        <h1>Media</h1>
        <p>PNG, JPEG, WebP, GIF, and PDF up to 2 MB. Files are stored under public/uploads.</p>
      </header>
      {sp.uploaded ? <p className="alert alert-ok">File stored.</p> : null}
      {sp.error ? <p className="alert alert-danger">Upload failed. Check the type and size.</p> : null}
      <form className="card card-pad form-grid" action="/api/media" method="post" encType="multipart/form-data">
        <label className="field">
          File
          <input className="input" type="file" name="file" required accept="image/png,image/jpeg,image/webp,image/gif,application/pdf" />
        </label>
        <button className="btn btn-primary" type="submit">
          Upload
        </button>
      </form>
      <div className="card-grid" style={{ marginTop: "1rem" }}>
        {assets.map((asset) => (
          <article key={asset.id} className="card card-pad">
            {asset.mimeType.startsWith("image/") ? (
              // User uploads are local files with unknown dimensions.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={asset.url} alt={asset.filename} style={{ width: "100%", borderRadius: "0.6rem" }} />
            ) : null}
            <p>
              <a href={asset.url}>{asset.filename}</a>
            </p>
            <p className="fine">
              {asset.mimeType} · {asset.size} bytes · {formatWhen(asset.createdAt)}
            </p>
            <ActionForm action={deleteMediaAction} confirmMessage="Delete this file?" submitLabel="">
              <input type="hidden" name="id" value={asset.id} />
              <SubmitButton label="Delete" className="btn btn-danger btn-small" />
            </ActionForm>
          </article>
        ))}
      </div>
    </>
  );
}
