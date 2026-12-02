"use client";
import React, { useState } from "react";

export type PricingPlanId = "FREE" | "PRO" | "BUSINESS";

type PricingSectionProps = {
  isLoggedIn: boolean;
  currentTier?: string;
  userEmail?: string;
  compactHeader?: boolean;
};

const PLANS = [
  {
    id: "FREE" as PricingPlanId,
    name: "Free",
    tagline: "Everything you need to start hosting and sharing images.",
    monthlyPrice: 0,
    yearlyPrice: 0,
    badge: null,
    highlighted: false,
    ctaGuest: "Start Free",
    ctaAuth: "Included Free",
    features: [
      "100 MB Cloud Storage",
      "Up to 10 MB per image upload",
      "Instant Direct Image URLs",
      "Public Share Pages (/v/id)",
      "5 AI Background Removals / day",
      "Markdown & HTML Embed Codes",
      "Real-Time Usage Analytics",
    ],
  },
  {
    id: "PRO" as PricingPlanId,
    name: "Pro",
    tagline: "For active sellers, developers, bloggers, and creators.",
    monthlyPrice: 499,
    yearlyPrice: 399,
    badge: "Most Popular",
    highlighted: true,
    ctaGuest: "Get Started with Pro",
    ctaAuth: "Upgrade to Pro",
    features: [
      "10 GB High-Speed Cloud Storage",
      "Up to 50 MB per image upload",
      "Unlimited HD AI Background Removal",
      "Multi-File Drag & Drop + Ctrl+V Paste",
      "Zero Watermarks & Permanent Links",
      "Priority Processing Speed",
      "Priority Email Support",
    ],
  },
  {
    id: "BUSINESS" as PricingPlanId,
    name: "Business",
    tagline: "Built for e-commerce brands, agencies, and growing teams.",
    monthlyPrice: 999,
    yearlyPrice: 799,
    badge: "Best Value",
    highlighted: false,
    ctaGuest: "Get Started with Business",
    ctaAuth: "Upgrade to Business",
    features: [
      "100 GB High-Speed Cloud Storage",
      "Up to 100 MB per image upload",
      "Unlimited HD AI Background Removal & Priority Queue",
      "Developer API Access (Early Access)",
      "Bulk E-commerce Workflow & Exports",
      "Custom Domain Support Ready",
      "Dedicated Priority Support",
    ],
  },
];

export default function PricingSection({
  isLoggedIn,
  currentTier,
  userEmail,
  compactHeader = false,
}: PricingSectionProps) {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [selectedPlan, setSelectedPlan] = useState<(typeof PLANS)[number] | null>(null);
  const [requestSubmitted, setRequestSubmitted] = useState(false);

  const normalizedTier = (currentTier || "").toUpperCase();

  const handlePlanAction = (plan: (typeof PLANS)[number]) => {
    if (!isLoggedIn) {
      window.location.href = "/signup";
      return;
    }
    if (plan.id === "FREE" || normalizedTier === plan.id) {
      window.location.href = "/dashboard";
      return;
    }
    setRequestSubmitted(false);
    setSelectedPlan(plan);
  };

  return (
    <section
      id="pricing"
      className={
        compactHeader
          ? "py-8 sm:py-12 px-4 sm:px-8 lg:px-12"
          : "py-16 sm:py-24 lg:py-32 px-4 sm:px-8 lg:px-12 bg-slate-50/80 border-y border-slate-200/80"
      }
    >
      <div className="max-w-7xl mx-auto flex flex-col items-center">
        <div className="text-center max-w-2xl mb-10 sm:mb-14">
          <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-white border border-slate-200 text-blue-600 text-xs font-semibold tracking-wide shadow-2xs mb-3 sm:mb-4">
            PRICING
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Simple, transparent pricing for every stage
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mt-3 sm:mt-4 leading-relaxed">
            Start free with zero credit card required. Upgrade whenever you need more cloud
            storage, larger uploads, or unlimited HD background removal.
          </p>

          {/* Monthly / Yearly Toggle */}
          <div className="inline-flex items-center gap-1 p-1.5 mt-6 sm:mt-8 bg-white border border-slate-200 rounded-xl shadow-xs">
            <button
              type="button"
              onClick={() => setBilling("monthly")}
              className={`px-4 sm:px-5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                billing === "monthly"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBilling("yearly")}
              className={`px-4 sm:px-5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-1.5 sm:gap-2 ${
                billing === "yearly"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>Yearly</span>
              <span
                className={`text-[10px] sm:text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                  billing === "yearly"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                }`}
              >
                Save 20%
              </span>
            </button>
          </div>
        </div>

        {/* 3 Perfectly Aligned Plan Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 w-full items-stretch">
          {PLANS.map((plan) => {
            const displayPrice =
              billing === "monthly" ? plan.monthlyPrice : plan.yearlyPrice;
            const isCurrent = isLoggedIn && normalizedTier === plan.id;

            return (
              <div
                key={plan.id}
                className={`relative rounded-2xl p-6 sm:p-8 lg:p-9 flex flex-col justify-between transition-all duration-200 ${
                  plan.highlighted
                    ? "bg-slate-900 text-white ring-2 ring-blue-500 shadow-xl shadow-slate-900/15"
                    : "bg-white text-slate-900 border border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <h3 className="text-xl font-bold tracking-tight">{plan.name}</h3>
                    {isCurrent ? (
                      <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                        Active Plan
                      </span>
                    ) : plan.badge ? (
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                          plan.highlighted
                            ? "bg-blue-500/20 text-blue-300 border border-blue-400/30"
                            : "bg-slate-100 text-slate-700 border border-slate-200"
                        }`}
                      >
                        {plan.badge}
                      </span>
                    ) : null}
                  </div>

                  <p
                    className={`text-sm leading-relaxed lg:min-h-[42px] ${
                      plan.highlighted ? "text-slate-300" : "text-slate-500"
                    }`}
                  >
                    {plan.tagline}
                  </p>

                  <div
                    className={`mt-6 pb-6 border-b flex items-baseline gap-1.5 ${
                      plan.highlighted ? "border-slate-800" : "border-slate-100"
                    }`}
                  >
                    <span className="text-4xl sm:text-5xl font-extrabold tracking-tight">
                      ₹{displayPrice}
                    </span>
                    <span
                      className={`text-sm font-medium ${
                        plan.highlighted ? "text-slate-400" : "text-slate-500"
                      }`}
                    >
                      / month
                    </span>
                  </div>

                  {billing === "yearly" && displayPrice > 0 && (
                    <p
                      className={`text-xs font-medium mt-3 ${
                        plan.highlighted ? "text-blue-300" : "text-emerald-600"
                      }`}
                    >
                      Billed ₹{displayPrice * 12} yearly (20% off)
                    </p>
                  )}

                  <ul className="mt-5 flex flex-col gap-3 text-sm">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-3">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            plan.highlighted
                              ? "bg-blue-500/20 text-blue-400"
                              : "bg-blue-50 text-blue-600"
                          }`}
                        >
                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        </span>
                        <span
                          className={
                            plan.highlighted ? "text-slate-200" : "text-slate-700"
                          }
                        >
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handlePlanAction(plan)}
                  disabled={isCurrent}
                  className={`mt-7 sm:mt-9 w-full py-3.5 rounded-xl font-semibold text-sm transition-all cursor-pointer disabled:cursor-default ${
                    isCurrent
                      ? plan.highlighted
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : plan.highlighted
                      ? "bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/25"
                      : "bg-slate-900 hover:bg-slate-800 text-white"
                  }`}
                >
                  {isCurrent
                    ? "Current Active Plan"
                    : isLoggedIn
                    ? plan.ctaAuth
                    : plan.ctaGuest}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Upgrade Modal */}
      {selectedPlan && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedPlan(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 sm:p-7 flex flex-col gap-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
                  Plan Upgrade
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-2.5">
                  Upgrade to {selectedPlan.name} Plan
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  ₹
                  {billing === "monthly"
                    ? `${selectedPlan.monthlyPrice} / month`
                    : `${selectedPlan.yearlyPrice * 12} / year`}
                </p>
              </div>
              <button
                onClick={() => setSelectedPlan(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {requestSubmitted ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 text-sm text-emerald-900 flex flex-col gap-2.5">
                <p className="font-bold">Upgrade Request Received</p>
                <p className="text-xs leading-relaxed text-emerald-800">
                  We&apos;ve noted your upgrade request for{" "}
                  <strong>{userEmail || "your account"}</strong>. Our team activates manual
                  UPI/Early Access upgrades within 15 minutes. For instant activation, reach us at{" "}
                  <strong>support@getimageshare.com</strong>.
                </p>
                <button
                  onClick={() => setSelectedPlan(null)}
                  className="mt-2 btn-primary py-2.5 text-xs cursor-pointer"
                >
                  Back to Dashboard
                </button>
              </div>
            ) : (
              <>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 text-xs text-slate-600 leading-relaxed flex flex-col gap-2.5">
                  <p className="font-semibold text-slate-800">What you unlock immediately:</p>
                  <ul className="list-disc pl-4 space-y-1.5">
                    {selectedPlan.features.slice(0, 4).map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                  <p className="pt-2.5 border-t border-slate-200 text-slate-500">
                    Online auto-billing (UPI / Card via Razorpay) is launching shortly. Request
                    priority activation below and our team will upgrade your account immediately.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setSelectedPlan(null)}
                    className="flex-1 btn-secondary py-2.5 text-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => setRequestSubmitted(true)}
                    className="flex-1 btn-primary py-2.5 text-sm cursor-pointer"
                  >
                    Request Upgrade
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
