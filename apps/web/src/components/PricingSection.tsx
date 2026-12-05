"use client";
import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";

export type PricingPlanId = "FREE" | "PRO" | "BUSINESS" | "ADDON_1GB" | "ADDON_5GB";

type PricingSectionProps = {
  isLoggedIn: boolean;
  currentTier?: string;
  userEmail?: string;
  compactHeader?: boolean;
};

type SelectableOption = {
  id: PricingPlanId;
  name: string;
  inrMonthly: number;
  inrYearly: number;
  usdMonthly: number;
  usdYearly: number;
  features: string[];
};

const STORAGE_ADDONS: (SelectableOption & { tagline: string; badge: string; requiredTier: "PRO" | "BUSINESS" })[] = [
  {
    id: "ADDON_1GB",
    name: "+1 GB Extra Storage",
    tagline: "Exclusive to Pro & Business subscribers — stack up to +2 GB on Pro (~2,500+ extra photos per GB).",
    badge: "Pro & Business Only",
    requiredTier: "PRO",
    inrMonthly: 149,
    inrYearly: 149,
    usdMonthly: 2,
    usdYearly: 2,
    features: [
      "+1 GB Permanent Cloudflare R2 Storage",
      "Stacks directly on top of your active Pro or Business plan",
      "Existing links stay live forever — zero downtime",
      "Cancel add-on anytime",
    ],
  },
  {
    id: "ADDON_5GB",
    name: "+5 GB Extra Storage",
    tagline: "Exclusive to Business subscribers — scale to 10 GB, 15 GB, or 25 GB+ for large catalogs & agencies.",
    badge: "Business Only",
    requiredTier: "BUSINESS",
    inrMonthly: 499,
    inrYearly: 499,
    usdMonthly: 7,
    usdYearly: 7,
    features: [
      "+5 GB Permanent Cloudflare R2 Storage",
      "Stacks unlimited times on top of your Business plan",
      "Ideal for 10,000+ SKU e-commerce catalogs",
      "Zero bandwidth or egress charges",
    ],
  },
];

const PLANS = [
  {
    id: "FREE" as PricingPlanId,
    name: "Free",
    tagline: "Everything you need to start hosting and sharing images.",
    inrMonthly: 0,
    inrYearly: 0,
    usdMonthly: 0,
    usdYearly: 0,
    badge: null,
    highlighted: false,
    ctaGuest: "Start Free",
    ctaAuth: "Included Free",
    features: [
      "100 MB Cloud Storage (10 MB / file)",
      "Permanent Direct Image URLs & Share Pages (/v/id)",
      "3 AI Background Removals / day (Zero Watermarks)",
      "Single-Image White BG, Compress & Resize",
      "Direct, Markdown, HTML & BBCode Embeds",
      "Real-Time Storage & Usage Analytics",
    ],
  },
  {
    id: "PRO" as PricingPlanId,
    name: "Pro",
    tagline: "For active sellers, developers, bloggers, and creators.",
    inrMonthly: 499,
    inrYearly: 399,
    usdMonthly: 9,
    usdYearly: 7,
    badge: "Most Popular",
    highlighted: true,
    ctaGuest: "Get Started with Pro",
    ctaAuth: "Upgrade to Pro",
    features: [
      "1 GB High-Speed Cloud Storage (25 MB / file)",
      "Unlimited HD AI Background Removal & White BG",
      "1-Click Excel / CSV Bulk URL Export",
      "Up to 5 Folders / Collections (Per-Folder CSV)",
      "Replace Image (Keep Same Live URL)",
      "Dashboard Marketplace Resize & WebP Compress",
      "Optional +1 GB Storage Add-Ons (₹149/mo)",
      "Zero Watermarks & Priority Email Support",
    ],
  },
  {
    id: "BUSINESS" as PricingPlanId,
    name: "Business",
    tagline: "Built for e-commerce brands, agencies, and growing teams.",
    inrMonthly: 999,
    inrYearly: 799,
    usdMonthly: 19,
    usdYearly: 15,
    badge: "Best Value",
    highlighted: false,
    ctaGuest: "Get Started with Business",
    ctaAuth: "Upgrade to Business",
    features: [
      "5 GB High-Speed Cloud Storage (50 MB / file)",
      "Unlimited Folders & Shareable Client Galleries",
      "Batch Bulk Studio (Process Multiple Photos Together)",
      "Custom Brand Logo / Text Watermark Protection",
      "Developer Upload API & Personal API Keys",
      "Password-Protected / Expiring Share Links",
      "Stackable +1 GB / +5 GB Storage Add-Ons",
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
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [paymentsEnabled, setPaymentsEnabled] = useState(false);
  const [plansAvailable, setPlansAvailable] = useState<Record<string, boolean>>({});
  const [loadingPlanId, setLoadingPlanId] = useState<PricingPlanId | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<SelectableOption | null>(null);
  const [requestSubmitted, setRequestSubmitted] = useState(false);
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [contactNote, setContactNote] = useState("");

  const normalizedTier = (currentTier || "").toUpperCase();

  useEffect(() => {
    // Auto-detect India vs Global timezone for smart currency default
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      if (tz && !tz.includes("Kolkata") && !tz.includes("Calcutta")) {
        setCurrency("USD");
      }
    } catch {}

    // Check if Dodo Payments live/test checkout is configured on backend
    api
      .getBillingConfig()
      .then((cfg) => {
        if (cfg && cfg.payments_enabled) {
          setPaymentsEnabled(true);
        }
        if (cfg && cfg.plans_available) {
          setPlansAvailable(cfg.plans_available);
        }
      })
      .catch(() => {});
  }, []);

  const getPrice = (plan: SelectableOption) => {
    if (currency === "INR") {
      return billing === "monthly" ? plan.inrMonthly : plan.inrYearly;
    }
    return billing === "monthly" ? plan.usdMonthly : plan.usdYearly;
  };

  const symbol = currency === "INR" ? "₹" : "$";

  const handlePlanAction = async (plan: SelectableOption) => {
    setCheckoutError(null);

    if (!isLoggedIn) {
      window.location.href = "/signup";
      return;
    }
    if (plan.id === "FREE" || normalizedTier === plan.id) {
      window.location.href = "/dashboard";
      return;
    }

    const isAddon = plan.id === "ADDON_1GB" || plan.id === "ADDON_5GB";
    if (isAddon) {
      if (normalizedTier !== "PRO" && normalizedTier !== "BUSINESS") {
        setCheckoutError(
          "Extra Storage Add-Ons are exclusive to Pro & Business subscribers. Please upgrade to Pro (₹499/mo) or Business (₹999/mo) first."
        );
        return;
      }
      if (plan.id === "ADDON_5GB" && normalizedTier !== "BUSINESS") {
        setCheckoutError(
          "+5 GB Add-On is exclusive to Business subscribers. Upgrade to Business (₹999/mo) to get 5 GB + Business tools!"
        );
        return;
      }
    }

    const canCheckoutOnline = paymentsEnabled && (!isAddon || Boolean(plansAvailable[plan.id]));

    // If Dodo Payments is active on the backend for this product, redirect directly to checkout
    if (canCheckoutOnline) {
      setLoadingPlanId(plan.id);
      try {
        const res = await api.createCheckoutSession(plan.id, isAddon ? "monthly" : billing);
        if (res.checkout_url) {
          window.location.href = res.checkout_url;
          return;
        }
        throw new Error("No checkout URL returned.");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Could not launch checkout.";
        setCheckoutError(msg);
      } finally {
        setLoadingPlanId(null);
      }
      return;
    }

    // Smooth fallback modal before Dodo Payments keys are added to Render
    setRequestSubmitted(false);
    setRequestError(null);
    setContactNote("");
    setSelectedPlan(plan);
  };

  const handleSubmitUpgradeRequest = async () => {
    if (!selectedPlan || selectedPlan.id === "FREE") return;
    setRequestSubmitting(true);
    setRequestError(null);
    try {
      const cycle =
        selectedPlan.id === "ADDON_1GB" || selectedPlan.id === "ADDON_5GB" ? "monthly" : billing;
      await api.submitUpgradeRequest(selectedPlan.id, cycle, currency, contactNote);
      setRequestSubmitted(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not submit request. Please try again.";
      setRequestError(msg);
    } finally {
      setRequestSubmitting(false);
    }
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
            GLOBAL PRICING
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Simple, transparent pricing for every stage
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mt-3 sm:mt-4 leading-relaxed">
            Start free with zero credit card required. Pay securely in INR (UPI/Cards) or globally
            in USD, EUR &amp; 150+ currencies.
          </p>

          {/* Controls: Monthly/Yearly + INR/USD Currency Switcher */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-6 sm:mt-8">
            <div className="inline-flex items-center gap-1 p-1.5 bg-white border border-slate-200 rounded-xl shadow-xs">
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

            <div className="inline-flex items-center gap-1 p-1.5 bg-white border border-slate-200 rounded-xl shadow-xs">
              <button
                type="button"
                onClick={() => setCurrency("INR")}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  currency === "INR"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                ₹ INR
              </button>
              <button
                type="button"
                onClick={() => setCurrency("USD")}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  currency === "USD"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                $ USD
              </button>
            </div>
          </div>

          {checkoutError && (
            <div className="mt-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium px-4 py-2.5 rounded-xl">
              {checkoutError}
            </div>
          )}
        </div>

        {/* 3 Perfectly Aligned Plan Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 w-full items-stretch">
          {PLANS.map((plan) => {
            const displayPrice = getPrice(plan);
            const isCurrent = isLoggedIn && normalizedTier === plan.id;
            const isBusy = loadingPlanId === plan.id;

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
                      {symbol}
                      {displayPrice}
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
                      Billed {symbol}
                      {displayPrice * 12} yearly (20% off)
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
                  disabled={isCurrent || isBusy}
                  className={`mt-7 sm:mt-9 w-full py-3.5 rounded-xl font-semibold text-sm transition-all cursor-pointer disabled:cursor-default ${
                    isCurrent
                      ? plan.highlighted
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : plan.highlighted
                      ? "bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/25 disabled:opacity-70"
                      : "bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-70"
                  }`}
                >
                  {isBusy
                    ? "Opening Secure Checkout..."
                    : isCurrent
                    ? "Current Active Plan"
                    : isLoggedIn
                    ? plan.ctaAuth
                    : plan.ctaGuest}
                </button>
              </div>
            );
          })}
        </div>

        {/* Extra Storage Add-On Packs */}
        <div
          id="storage-addons"
          className="w-full mt-10 sm:mt-14 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                SUBSCRIBER STORAGE ADD-ONS
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Need extra storage on your Pro or Business plan?
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Available exclusively for active Pro &amp; Business subscribers — stack extra
                Cloudflare R2 storage cleanly without changing your workflow.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {STORAGE_ADDONS.map((addon) => {
              const price = currency === "INR" ? addon.inrMonthly : addon.usdMonthly;
              const isBusy = loadingPlanId === addon.id;
              const isUnlocked =
                isLoggedIn &&
                (addon.requiredTier === "PRO"
                  ? normalizedTier === "PRO" || normalizedTier === "BUSINESS"
                  : normalizedTier === "BUSINESS");
              return (
                <div
                  key={addon.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-5 sm:p-6 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-base sm:text-lg font-bold text-slate-900">{addon.name}</h4>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700">
                        {addon.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{addon.tagline}</p>
                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-slate-900">
                        {symbol}
                        {price}
                      </span>
                      <span className="text-xs font-medium text-slate-500">/ month</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handlePlanAction(addon)}
                    className={`w-full py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                      isUnlocked
                        ? "bg-slate-900 hover:bg-slate-800 text-white"
                        : "bg-white hover:bg-slate-100 text-slate-700 border border-slate-300"
                    }`}
                  >
                    {isBusy
                      ? "Opening Secure Checkout..."
                      : isUnlocked
                      ? `Add ${addon.name.replace(" Extra Storage", "")}`
                      : `Requires ${addon.requiredTier === "PRO" ? "Pro or Business" : "Business"} Plan`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Global Payment Methods Trust Line */}
        <p className="mt-8 text-center text-xs text-slate-500 font-medium inline-flex items-center justify-center gap-1.5 flex-wrap">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="text-slate-500 shrink-0">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <span>
            Secure Global Checkout • Accepts UPI, RuPay, Visa, Mastercard, Apple Pay &amp; Google
            Pay across 150+ countries
          </span>
        </p>
      </div>

      {/* Fallback Upgrade Modal (shown only when Dodo API keys are not yet configured) */}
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
                  {selectedPlan.id.startsWith("ADDON_") ? "Storage Add-On" : "Plan Upgrade"}
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-2.5">
                  {selectedPlan.id.startsWith("ADDON_")
                    ? selectedPlan.name
                    : `Upgrade to ${selectedPlan.name} Plan`}
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  {symbol}
                  {selectedPlan.id.startsWith("ADDON_") || billing === "monthly"
                    ? `${getPrice(selectedPlan)} / month`
                    : `${getPrice(selectedPlan) * 12} / year`}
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
                  We&apos;ve recorded your upgrade request for{" "}
                  <strong>{userEmail || "your account"}</strong>. Our team reviews requests and
                  activates upgrades quickly. Reach us anytime at{" "}
                  <strong>supportgetimageshare@gmail.com</strong>.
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
                    Online auto-checkout is finishing final activation. Submit your request below
                    and our team will activate your plan directly.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    WhatsApp / Phone Number or Note (optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. +91 98765 43210 or preferred payment method"
                    value={contactNote}
                    onChange={(e) => setContactNote(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                {requestError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium px-3.5 py-2.5 rounded-xl">
                    {requestError}
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={() => setSelectedPlan(null)}
                    disabled={requestSubmitting}
                    className="flex-1 btn-secondary py-2.5 text-sm cursor-pointer disabled:opacity-60"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSubmitUpgradeRequest}
                    disabled={requestSubmitting}
                    className="flex-1 btn-primary py-2.5 text-sm cursor-pointer disabled:opacity-60"
                  >
                    {requestSubmitting ? "Sending..." : "Request Upgrade"}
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
