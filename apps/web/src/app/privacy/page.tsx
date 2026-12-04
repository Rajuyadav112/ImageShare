import React from "react";
import type { Metadata } from "next";
import BrandLogo from "@/components/BrandLogo";
import SiteFooter from "@/components/SiteFooter";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Read the ImageShare Privacy Policy explaining how we handle account details, hosted images, data ownership, and security on getimageshare.com.",
  alternates: { canonical: `${SITE_URL}/privacy` },
};

export default function PrivacyPolicyPage() {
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
          <h1 className="text-3xl font-extrabold text-slate-900">Privacy Policy</h1>
          <p className="text-xs text-slate-500 mt-1">Last updated: December 2026</p>
        </div>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col gap-4 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-lg font-bold text-slate-900">1. Information We Collect</h2>
          <p>
            When you create an account on ImageShare (getimageshare.com), we collect basic account
            details such as your name, email address, phone number (if provided), and the images you
            voluntarily upload to your media workspace.
          </p>

          <h2 className="text-lg font-bold text-slate-900">2. How We Use Your Data</h2>
          <p>
            We use your information strictly to host and deliver your uploaded images, provide AI
            background removal, calculate storage quotas, authenticate your account, and send
            essential service notifications. We never sell your personal information or uploaded
            images to third parties.
          </p>

          <h2 className="text-lg font-bold text-slate-900">3. Image Ownership &amp; Deletion</h2>
          <p>
            You retain 100% ownership of all images you upload. You can permanently delete any image
            from your dashboard at any time, which removes both the file from storage and its record
            from our database.
          </p>

          <h2 className="text-lg font-bold text-slate-900">4. Security</h2>
          <p>
            All passwords are securely hashed, authentication uses signed JWT tokens, and API
            traffic is encrypted over HTTPS.
          </p>

          <h2 className="text-lg font-bold text-slate-900">5. Contact</h2>
          <p>
            For privacy or data deletion requests, reach out to{" "}
            <a href="mailto:supportgetimageshare@gmail.com" className="text-blue-600 underline">
              supportgetimageshare@gmail.com
            </a>.
          </p>
        </section>
      </article>

      <SiteFooter />
    </main>
  );
}
