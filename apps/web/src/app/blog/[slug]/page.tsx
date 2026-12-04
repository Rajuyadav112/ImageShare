import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BrandLogo from "@/components/BrandLogo";
import SiteFooter from "@/components/SiteFooter";
import { BLOG_POSTS, getBlogPostBySlug } from "@/lib/blog";
import { SITE_URL } from "@/lib/seo";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) return {};

  const url = `${SITE_URL}/blog/${post.slug}`;
  return {
    title: post.metaTitle,
    description: post.metaDescription,
    keywords: post.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: post.metaTitle,
      description: post.metaDescription,
      url,
      type: "article",
      publishedTime: post.publishedAt,
    },
    twitter: {
      card: "summary_large_image",
      title: post.metaTitle,
      description: post.metaDescription,
    },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) notFound();

  const pageUrl = `${SITE_URL}/blog/${post.slug}`;
  const otherPosts = BLOG_POSTS.filter((p) => p.slug !== post.slug);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE_URL}/blog` },
          { "@type": "ListItem", position: 3, name: post.title, item: pageUrl },
        ],
      },
      {
        "@type": "Article",
        headline: post.title,
        description: post.metaDescription,
        keywords: post.keywords.join(", "),
        datePublished: post.publishedAt,
        dateModified: post.publishedAt,
        url: pageUrl,
        author: {
          "@type": "Organization",
          name: "ImageShare",
          url: SITE_URL,
        },
        publisher: {
          "@type": "Organization",
          name: "ImageShare",
          logo: {
            "@type": "ImageObject",
            url: `${SITE_URL}/logo-icon.png`,
          },
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: post.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.a,
          },
        })),
      },
    ],
  };

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-white text-slate-900 flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <BrandLogo size="sm" showText />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <Link href="/tools" className="hover:text-slate-900 transition-colors">Free Tools</Link>
            <Link href="/blog" className="text-blue-600 font-semibold">Guides</Link>
            <Link href="/pricing" className="hover:text-slate-900 transition-colors">Pricing</Link>
          </nav>

          <Link
            href="/signup"
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors"
          >
            Try Free →
          </Link>
        </div>
      </header>

      <article className="max-w-3xl w-full mx-auto px-4 sm:px-8 py-12 sm:py-16 flex-1">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex items-center gap-2 mb-6">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <span>/</span>
          <Link href="/blog" className="hover:text-blue-600">Guides</Link>
          <span>/</span>
          <span className="text-slate-800 font-medium truncate">{post.category}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-3 text-xs mb-4">
          <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold">
            {post.category}
          </span>
          <span className="text-slate-400">{post.readTime}</span>
          <span className="text-slate-400">Updated {post.publishedAt}</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight mb-5">
          {post.title}
        </h1>

        <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-8">
          {post.intro}
        </p>

        {/* Key Takeaways Box (Boosts Featured Snippets & Reader Retention) */}
        <div className="mb-10 p-5 sm:p-6 rounded-2xl bg-blue-50/50 border border-blue-100">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-3">
            Key Takeaways
          </p>
          <ul className="flex flex-col gap-2 text-sm text-slate-700">
            {post.keyTakeaways.map((item) => (
              <li key={item} className="flex items-start gap-2.5 leading-relaxed">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" className="text-blue-600 shrink-0 mt-1">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-10">
          {post.sections.map((sec) => (
            <section key={sec.heading} className="flex flex-col gap-3.5">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                {sec.heading}
              </h2>
              {sec.paragraphs.map((p) => (
                <p key={p} className="text-sm sm:text-base text-slate-700 leading-relaxed">
                  {p}
                </p>
              ))}
              {sec.bullets && (
                <ul className="mt-1 flex flex-col gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-5">
                  {sec.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" className="text-blue-600 shrink-0 mt-1">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {/* Inline Action CTA pointing straight into the live browser tool */}
        <div className="mt-12 p-6 sm:p-8 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <h3 className="text-lg sm:text-xl font-bold">Put this workflow into action free</h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Test our live browser studio or upload your catalog to Cloudflare R2 in seconds.
            </p>
          </div>
          <Link
            href={`/tools/${post.relatedToolSlug}`}
            className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold text-center shrink-0 transition-colors"
          >
            {post.relatedToolLabel} →
          </Link>
        </div>

        {/* Article FAQs (Rich Google FAQ Snippets) */}
        <section className="mt-12 pt-10 border-t border-slate-200">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-5">
            Frequently Asked Questions
          </h2>
          <div className="flex flex-col gap-3.5">
            {post.faqs.map((faq) => (
              <div
                key={faq.q}
                className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-col gap-1.5"
              >
                <h3 className="text-sm sm:text-base font-bold text-slate-900">{faq.q}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Related Guides */}
        <div className="mt-12 pt-10 border-t border-slate-200">
          <h3 className="text-lg font-bold text-slate-900 mb-5">More Practical Guides</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {otherPosts.slice(0, 2).map((other) => (
              <Link
                key={other.slug}
                href={`/blog/${other.slug}`}
                className="p-4 rounded-xl border border-slate-200 hover:border-blue-300 transition-colors flex flex-col gap-1.5"
              >
                <span className="text-[11px] font-semibold text-blue-600">{other.category}</span>
                <span className="text-sm font-bold text-slate-900 leading-snug">{other.title}</span>
              </Link>
            ))}
          </div>
        </div>
      </article>

      <SiteFooter />
    </main>
  );
}
