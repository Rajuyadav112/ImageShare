import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";
import { BLOG_POSTS } from "@/lib/blog";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Guides & Blog — E-Commerce Image Hosting, White Background & CSV Workflows",
  description:
    "Practical guides for Amazon, Flipkart, Meesho, and Shopify sellers, creators, and developers on direct image URLs, pure white backgrounds, WebP optimization, and CSV imports.",
  alternates: { canonical: `${SITE_URL}/blog` },
  openGraph: {
    title: "ImageShare Guides & E-Commerce Image Resources",
    description:
      "Learn how to create permanent direct image URLs, marketplace-compliant white backgrounds, and fast WebP assets.",
    url: `${SITE_URL}/blog`,
  },
};

export default function BlogIndexPage() {
  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-white text-slate-900 flex flex-col">
      <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <BrandLogo size="sm" showText />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link href="/" className="hover:text-slate-900 transition-colors">
              Home
            </Link>
            <Link href="/tools" className="hover:text-slate-900 transition-colors">
              Free Tools
            </Link>
            <Link href="/blog" className="text-blue-600 font-semibold">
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

      <section className="py-12 sm:py-16 px-4 sm:px-8 lg:px-12 bg-slate-50/70 border-b border-slate-200">
        <div className="max-w-4xl mx-auto text-center flex flex-col items-center gap-3">
          <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-white border border-slate-200 text-blue-600 text-xs font-semibold">
            PLAYBOOKS &amp; GUIDES
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
            Image Hosting &amp; E-Commerce Photo Guides
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
            Actionable step-by-step tutorials to help Amazon, Flipkart, Meesho, and Shopify sellers
            and developers ship cleaner visuals faster.
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-20 px-4 sm:px-8 lg:px-12 bg-white flex-1">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          {BLOG_POSTS.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group p-6 sm:p-7 rounded-2xl border border-slate-200 bg-white hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold">
                    {post.category}
                  </span>
                  <span className="text-slate-400">{post.readTime}</span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug">
                  {post.title}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                  {post.metaDescription}
                </p>
              </div>
              <span className="text-xs font-semibold text-blue-600">Read Guide →</span>
            </Link>
          ))}
        </div>
      </section>

      <footer className="bg-slate-950 text-slate-400 py-8 px-4 sm:px-8 text-xs">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>© {new Date().getFullYear()} ImageShare (getimageshare.com). All rights reserved.</span>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:text-white">Home</Link>
            <Link href="/tools" className="hover:text-white">Tools</Link>
            <Link href="/pricing" className="hover:text-white">Pricing</Link>
            <Link href="/contact" className="hover:text-white">Contact</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
