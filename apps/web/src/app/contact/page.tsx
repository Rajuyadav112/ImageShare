import React from "react";

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center font-bold text-lg text-white">I</div>
          <span className="text-lg font-bold tracking-tight">ImageShare</span>
        </a>
        <a href="/dashboard" className="btn-primary px-4 py-2 text-xs sm:text-sm">Go to Dashboard</a>
      </header>

      <section className="max-w-3xl w-full mx-auto px-4 sm:px-8 py-12 flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Contact &amp; Support</h1>
          <p className="text-sm text-slate-600 mt-2">
            Have questions about Pro/Business plans, custom domains, or technical support? We&apos;re
            here to help.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-2">
            <h2 className="text-base font-bold text-slate-900">Email Support</h2>
            <p className="text-xs text-slate-500">Typical response time: under 12 hours</p>
            <a
              href="mailto:support@getimageshare.com"
              className="text-blue-600 font-semibold text-sm mt-1 hover:underline"
            >
              support@getimageshare.com
            </a>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-2">
            <h2 className="text-base font-bold text-slate-900">Plan Upgrades &amp; Billing</h2>
            <p className="text-xs text-slate-500">Pro (₹499/mo) &amp; Business (₹999/mo) onboarding</p>
            <a href="/pricing" className="text-blue-600 font-semibold text-sm mt-1 hover:underline">
              Compare Plans →
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
