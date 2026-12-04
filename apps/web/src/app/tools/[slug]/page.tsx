import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BrandLogo from "@/components/BrandLogo";
import LiveToolStudio from "@/components/LiveToolStudio";
import { SEO_TOOLS, SITE_URL, getSeoToolBySlug } from "@/lib/seo";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return SEO_TOOLS.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = getSeoToolBySlug(slug);
  if (!tool) return {};

  const url = `${SITE_URL}/tools/${tool.slug}`;
  return {
    title: tool.metaTitle,
    description: tool.metaDescription,
    keywords: tool.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: tool.metaTitle,
      description: tool.metaDescription,
      url,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: tool.metaTitle,
      description: tool.metaDescription,
    },
  };
}

export default async function SeoToolPage({ params }: PageProps) {
  const { slug } = await params;
  const tool = getSeoToolBySlug(slug);
  if (!tool) notFound();

  const pageUrl = `${SITE_URL}/tools/${tool.slug}`;
  const otherTools = SEO_TOOLS.filter((t) => t.slug !== tool.slug).slice(0, 6);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Tools", item: `${SITE_URL}/tools` },
          { "@type": "ListItem", position: 3, name: tool.title, item: pageUrl },
        ],
      },
      {
        "@type": "SoftwareApplication",
        name: `ImageShare — ${tool.title}`,
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        url: pageUrl,
        description: tool.metaDescription,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: tool.faqs.map((faq) => ({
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

      {/* Sticky Header */}
      <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <BrandLogo size="sm" showText />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link href="/" className="hover:text-slate-900 transition-colors">
              Home
            </Link>
            <Link href="/tools" className="text-blue-600 font-semibold">
              All Tools
            </Link>
            <Link href="/blog" className="hover:text-slate-900 transition-colors">
              Guides
            </Link>
            <Link href="/pricing" className="hover:text-slate-900 transition-colors">
              Pricing
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="hidden sm:inline-block px-3 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors"
            >
              Go to Dashboard →
            </Link>
          </div>
        </div>
      </header>

      {/* Hero + LIVE Interactive Browser Studio */}
      <section className="py-10 sm:py-16 px-4 sm:px-8 lg:px-12 bg-gradient-to-b from-blue-50/50 via-white to-white border-b border-slate-100">
        <div className="max-w-4xl mx-auto text-center flex flex-col items-center gap-4 sm:gap-5 mb-8 sm:mb-10">
          <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex items-center gap-2">
            <Link href="/" className="hover:text-blue-600">
              Home
            </Link>
            <span>/</span>
            <Link href="/tools" className="hover:text-blue-600">
              Tools
            </Link>
            <span>/</span>
            <span className="text-slate-800 font-medium">{tool.title}</span>
          </nav>

          <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-white border border-blue-200 text-blue-700 text-xs font-semibold shadow-2xs">
            {tool.badge}
          </span>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
            {tool.heroHeadline}
          </h1>

          <p className="text-sm sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
            {tool.heroSubheadline}
          </p>

          <p className="text-xs text-slate-500 font-medium">
            Free Plan Included &nbsp;•&nbsp; Zero Watermarks &nbsp;•&nbsp; Works on Phone &amp; Laptop
          </p>
        </div>

        {/* Embedded Interactive Browser Tool — Try Free, Sign In to Download or Share */}
        <div className="max-w-4xl mx-auto">
          <LiveToolStudio defaultMode={tool.liveStudioMode || "remove-bg"} compact />
        </div>
      </section>

      {/* Optional Competitor Comparison Table (e.g. ImageShare vs ImgBB) */}
      {tool.comparisonRows && tool.comparisonRows.length > 0 && (
        <section className="py-14 sm:py-20 px-4 sm:px-8 lg:px-12 bg-slate-50 border-b border-slate-200">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-center mb-10">
              {tool.comparisonTitle || `ImageShare vs ${tool.comparisonCompetitor}`}
            </h2>
            <div className="overflow-x-auto border border-slate-200 rounded-2xl bg-white shadow-xs">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="py-4 px-5 font-semibold text-slate-700">Feature</th>
                    <th className="py-4 px-5 font-bold text-blue-700 bg-blue-50/50">ImageShare</th>
                    <th className="py-4 px-5 font-semibold text-slate-500">
                      {tool.comparisonCompetitor || "Competitor"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tool.comparisonRows.map(([feature, us, them]) => (
                    <tr key={feature} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-5 font-medium text-slate-800">{feature}</td>
                      <td className="py-3.5 px-5 font-semibold text-emerald-700 bg-blue-50/20">
                        {us}
                      </td>
                      <td className="py-3.5 px-5 text-slate-500">{them}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* How It Works */}
      <section className="py-16 sm:py-22 px-4 sm:px-8 lg:px-12 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              How to use {tool.title} in 3 simple steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {tool.steps.map((s) => (
              <div
                key={s.num}
                className="p-6 sm:p-7 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col gap-3"
              >
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-600 text-white font-mono font-bold text-sm">
                  {s.num}
                </span>
                <h3 className="text-lg font-bold text-slate-900">{s.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits + Use Cases */}
      <section className="py-16 sm:py-22 px-4 sm:px-8 lg:px-12 bg-slate-50/80 border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {tool.benefits.map((b) => (
              <div
                key={b.title}
                className="p-6 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col gap-2"
              >
                <h3 className="text-base font-bold text-slate-900">{b.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 p-6 sm:p-8 rounded-2xl bg-slate-900 text-white flex flex-col gap-4">
            <h2 className="text-xl font-bold">Popular Use Cases</h2>
            <ul className="flex flex-col gap-3 text-sm text-slate-300">
              {tool.useCases.map((uc) => (
                <li key={uc} className="flex items-start gap-2.5">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" className="text-blue-400 shrink-0 mt-0.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span className="leading-relaxed">{uc}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/signup"
              className="mt-3 w-full text-center py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-colors"
            >
              {tool.primaryCtaLabel}
            </Link>
          </div>
        </div>
      </section>

      {/* Structured FAQs */}
      <section className="py-16 sm:py-22 px-4 sm:px-8 lg:px-12 bg-white">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-center mb-10">
            {tool.title} — Frequently Asked Questions
          </h2>
          <div className="flex flex-col gap-4">
            {tool.faqs.map((faq) => (
              <div
                key={faq.q}
                className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white flex flex-col gap-2"
              >
                <h3 className="font-bold text-sm sm:text-base text-slate-900">{faq.q}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Cross-Link Other Free Tools (Strong Internal SEO Graph) */}
      <section className="py-14 px-4 sm:px-8 lg:px-12 bg-slate-50 border-t border-slate-200">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 className="text-xl font-bold text-slate-900">
              Explore More Free Tools on ImageShare
            </h2>
            <Link href="/tools" className="text-xs font-semibold text-blue-600 hover:underline">
              View All {SEO_TOOLS.length} Tools →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {otherTools.map((other) => (
              <Link
                key={other.slug}
                href={`/tools/${other.slug}`}
                className="p-5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all flex flex-col gap-1.5"
              >
                <span className="text-[11px] font-semibold text-blue-600">{other.badge}</span>
                <span className="font-bold text-slate-900 text-sm">{other.title}</span>
                <span className="text-xs text-slate-500 line-clamp-2">{other.metaDescription}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-400 py-8 px-4 sm:px-8 text-center text-xs">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>© {new Date().getFullYear()} ImageShare (getimageshare.com). All rights reserved.</span>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:text-white">Home</Link>
            <Link href="/tools" className="hover:text-white">Tools</Link>
            <Link href="/blog" className="hover:text-white">Guides</Link>
            <Link href="/pricing" className="hover:text-white">Pricing</Link>
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/contact" className="hover:text-white">Contact</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
