import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";
import LiveToolStudio from "@/components/LiveToolStudio";
import { SEO_TOOLS, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Free Online Image Tools — Remove BG, White BG, Compress, Resize & Image to URL",
  description:
    "Explore all free browser-based image tools on ImageShare: AI background remover, pure white e-commerce background maker, WebP compressor, marketplace resizer, and direct image URL hosting.",
  alternates: { canonical: `${SITE_URL}/tools` },
  openGraph: {
    title: "ImageShare Free Image Tools Suite",
    description:
      "Remove backgrounds, create pure white e-commerce photos, compress to WebP, resize for Amazon/Flipkart/Meesho, and generate permanent direct image URLs.",
    url: `${SITE_URL}/tools`,
  },
};

export default function ToolsHubPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "ImageShare Free Online Image Tools",
    url: `${SITE_URL}/tools`,
    description:
      "Suite of browser-based AI image tools and permanent cloud image hosting for e-commerce sellers, creators, and developers.",
    hasPart: SEO_TOOLS.map((t) => ({
      "@type": "WebApplication",
      name: t.title,
      url: `${SITE_URL}/tools/${t.slug}`,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
    })),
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
            <Link href="/" className="hover:text-slate-900 transition-colors">
              Home
            </Link>
            <Link href="/tools" className="text-blue-600 font-semibold">
              Free Tools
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
              Dashboard →
            </Link>
          </div>
        </div>
      </header>

      <section className="py-12 sm:py-16 px-4 sm:px-8 lg:px-12 bg-gradient-to-b from-slate-50 to-white border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto flex flex-col items-center text-center gap-4 mb-10">
          <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-white border border-slate-200 text-blue-600 text-xs font-semibold">
            ALL-IN-ONE IMAGE STUDIO
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
            Free Online Image Tools for Sellers &amp; Creators
          </h1>
          <p className="text-sm sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
            Try our browser-based AI background remover, pure white e-commerce studio, WebP
            compressor, and marketplace resizer right below — zero watermarks.
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          <LiveToolStudio defaultMode="remove-bg" />
        </div>
      </section>

      <section className="py-14 sm:py-20 px-4 sm:px-8 lg:px-12 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Explore All {SEO_TOOLS.length} Specialized Tools
            </h2>
            <p className="text-sm text-slate-500 mt-1.5">
              Dedicated workflows built for Amazon, Flipkart, Meesho, Shopify, blogs, and developers.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {SEO_TOOLS.map((tool) => (
              <Link
                key={tool.slug}
                href={`/tools/${tool.slug}`}
                className="group p-6 rounded-2xl border border-slate-200 bg-white hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-2">
                  <span className="self-start text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                    {tool.badge}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {tool.metaDescription}
                  </p>
                </div>
                <span className="text-xs font-semibold text-blue-600 inline-flex items-center gap-1">
                  Open Tool →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <footer className="mt-auto bg-slate-950 text-slate-400 py-8 px-4 sm:px-8 text-xs">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>© {new Date().getFullYear()} ImageShare (getimageshare.com). All rights reserved.</span>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:text-white">Home</Link>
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
