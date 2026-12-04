import React from "react";
import type { Metadata } from "next";
import BrandLogo from "@/components/BrandLogo";
import SiteFooter from "@/components/SiteFooter";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Cancellation & Refund Policy",
  description:
    "Understand ImageShare subscription cancellation terms, refund eligibility, and processing timelines for Pro and Business plans.",
  alternates: { canonical: `${SITE_URL}/refund` },
};

export default function RefundPolicyPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between">
        <a href="/">
          <BrandLogo size="sm" showText />
        </a>
        <a href="/pricing" className="btn-primary px-4 py-2 text-xs sm:text-sm">View Pricing</a>
      </header>

      <article className="max-w-3xl w-full mx-auto px-4 sm:px-8 py-12 flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Cancellation &amp; Refund Policy</h1>
          <p className="text-xs text-slate-500 mt-1">Last updated: December 2026</p>
        </div>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col gap-4 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900">1. Subscription Cancellation</h2>
          <p>
            You may cancel your Pro (₹499/month) or Business (₹999/month) subscription at any time.
            Your paid features remain active until the end of your current billing period.
          </p>

          <h2 className="text-lg font-bold text-slate-900">2. Refund Eligibility</h2>
          <p>
            If you experience a technical issue that prevents you from using ImageShare as promised,
            or were charged in error, please contact us within 7 days of your billing date at{" "}
            <a href="mailto:supportgetimageshare@gmail.com" className="text-blue-600 underline">
              supportgetimageshare@gmail.com
            </a>{" "}
            with your account email and payment reference.
          </p>

          <h2 className="text-lg font-bold text-slate-900">3. Processing Timeline</h2>
          <p>
            Approved refunds are processed back to your original payment method within 5–7 business
            days.
          </p>
        </section>
      </article>

      <SiteFooter />
    </main>
  );
}
