import React from "react";
import type { Metadata } from "next";
import BrandLogo from "@/components/BrandLogo";
import SiteFooter from "@/components/SiteFooter";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Review the ImageShare Terms of Service covering acceptable use, storage quotas, subscriptions, and cloud image hosting guidelines.",
  alternates: { canonical: `${SITE_URL}/terms` },
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between">
        <a href="/">
          <BrandLogo size="sm" showText />
        </a>
        <a href="/dashboard" className="btn-primary px-4 py-2 text-xs sm:text-sm">Go to Dashboard</a>
      </header>

      <article className="max-w-3xl w-full mx-auto px-4 sm:px-8 py-12 flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Terms of Service</h1>
          <p className="text-xs text-slate-500 mt-1">Last updated: December 2026</p>
        </div>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col gap-4 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900">1. Acceptance of Terms</h2>
          <p>
            By creating an account or using ImageShare (getimageshare.com), you agree to abide by
            these Terms of Service and all applicable laws.
          </p>

          <h2 className="text-lg font-bold text-slate-900">2. Acceptable Use</h2>
          <p>
            You agree not to upload illegal, copyrighted (without permission), malicious, abusive,
            or explicit/NSFW content. Accounts violating acceptable use policies may be suspended
            and offending files removed immediately.
          </p>

          <h2 className="text-lg font-bold text-slate-900">3. Plans &amp; Storage Quotas</h2>
          <p>
            Free, Pro (₹499/month), and Business (₹999/month) plans include clearly listed storage
            and file size limits. Exceeding plan quotas requires freeing up storage or upgrading
            your subscription.
          </p>

          <h2 className="text-lg font-bold text-slate-900">4. Service Availability</h2>
          <p>
            We strive for 99.9% uptime and reliable image delivery. However, we recommend keeping
            local backups of mission-critical media assets.
          </p>
        </section>
      </article>

      <SiteFooter />
    </main>
  );
}
