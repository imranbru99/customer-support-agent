import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatWhen } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.blogPost.findFirst({ where: { slug, published: true } });
  if (!post) return { title: "Post" };
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { title: post.title, description: post.excerpt, type: "article" },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await prisma.blogPost.findFirst({ where: { slug, published: true } });
  if (!post) notFound();
  const paragraphs = post.content.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  return (
    <article className="wrap section prose" style={{ maxWidth: "44rem" }}>
      <p className="kicker">{post.publishedAt ? formatWhen(post.publishedAt) : "Note"}</p>
      <h1>{post.title}</h1>
      <p className="lede">{post.excerpt}</p>
      {paragraphs.map((paragraph) => (
        <p key={paragraph.slice(0, 40)}>{paragraph}</p>
      ))}
    </article>
  );
}
