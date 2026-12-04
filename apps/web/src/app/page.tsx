"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import PricingSection from "@/components/PricingSection";
import BrandLogo from "@/components/BrandLogo";
import LiveToolStudio from "@/components/LiveToolStudio";
import { api } from "@/lib/api";

const FAQS = [
  {
    q: "How do I start uploading images on ImageShare?",
    a: "Click 'Go to Dashboard' and create a free account in seconds using Email or 1-Click Google Sign-In. Inside your dashboard, you can drag & drop, browse files, or press Ctrl+V to paste images and get instant live links.",
  },
  {
    q: "Are the generated image URLs permanent and direct?",
    a: "Yes. Every uploaded image gets a clean, direct embeddable URL that works smoothly in websites, HTML <img> tags, Markdown docs, GitHub READMEs, blogs, and e-commerce product sheets until you delete it.",
  },
  {
    q: "Does ImageShare add any watermarks to my images?",
    a: "Never. Both your original uploads and AI background-removed transparent PNGs are 100% watermark-free across all plans, including Free.",
  },
  {
    q: "What image formats and file sizes are supported?",
    a: "ImageShare supports JPEG, PNG, WEBP, and GIF formats. Free accounts support up to 10 MB per image (100 MB total), Pro supports 25 MB per image (1 GB total), and Business supports 50 MB per image (5 GB total).",
  },
  {
    q: "How does the 1-Click AI Background Remover work?",
    a: "Inside your dashboard gallery, click the menu on any uploaded image and select 'Remove BG (AI)'. Our AI cleanly isolates the subject and saves a transparent PNG directly into your gallery with its own shareable URL.",
  },
  {
    q: "Can I use ImageShare for Amazon, Flipkart, Meesho, or Shopify listings?",
    a: "Yes! E-commerce sellers use ImageShare to remove cluttered backgrounds and immediately copy clean direct image links for catalog spreadsheets and storefronts.",
  },
  {
    q: "What is included in Free (₹0), Pro (₹499/mo), and Business (₹999/mo)?",
    a: "Free (₹0) includes 100 MB storage and 5 daily AI background removals. Pro (₹499/mo or $9/mo) unlocks 1 GB storage, 25 MB uploads, and unlimited HD AI background removals. Business (₹999/mo or $19/mo) scales up to 5 GB storage, 50 MB files, Developer API early access, and dedicated support.",
  },
  {
    q: "Can I delete my images or cancel a plan anytime?",
    a: "Yes. You own 100% of your content. You can permanently delete any image from your dashboard in one click, and plans come with zero lock-in contracts.",
  },
];

const FEATURES = [
  {
    title: "Instant Direct Image URLs",
    desc: "Get clean, permanent URLs that render directly inside websites, HTML <img> tags, Markdown docs, Slack, and e-commerce catalog sheets.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </svg>
    ),
  },
  {
    title: "1-Click AI Background Removal",
    desc: "Convert raw product shots and portraits into crisp transparent PNG cutouts inside your dashboard — zero watermarks, zero Photoshop.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polygon points="12 2 2 7 12 12 22 7 12 2" />
        <polyline points="2 17 12 22 22 17" />
        <polyline points="2 12 12 17 22 12" />
      </svg>
    ),
  },
  {
    title: "Drag, Drop & Ctrl+V Paste",
    desc: "Upload single or multiple images effortlessly — or capture a screenshot and press Ctrl+V anywhere in your dashboard for instant hosting.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
  },
  {
    title: "Share Pages & Embed Codes",
    desc: "Every image automatically gets a clean public viewer page (/v/id) plus 1-click copy tabs for Direct URL, Markdown, and HTML embed.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    ),
  },
  {
    title: "Live Storage & Usage Analytics",
    desc: "Track total hosted files, storage quota consumed, AI removals, and real 7-day upload activity from one clean analytics dashboard.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
  {
    title: "Secure Personal Workspace",
    desc: "Protected with JWT authentication and 1-click Google Sign-In. Search your entire library in milliseconds and delete any file permanently.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
];

const COMPARISON_ROWS = [
  ["Permanent Direct Image URLs", "Included", "Often expires / ads", "No hosting"],
  ["1-Click AI Background Removal", "Built-in", "Not available", "Low-res / paid"],
  ["Zero Watermarks", "Always clean", "Ad wrappers", "Watermarked free"],
  ["Ctrl+V Paste & Multi-Upload", "Instant", "Limited", "Single file"],
  ["Markdown & HTML Embed Codes", "1-Click Copy", "Basic", "None"],
  ["Personal Gallery + Analytics", "Full Dashboard", "Hard to manage", "Temporary"],
];

export default function LandingPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userTier, setUserTier] = useState<string | undefined>(undefined);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [demoCopied, setDemoCopied] = useState(false);
  const [demoRemovedBg, setDemoRemovedBg] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    api.warmUpBackend();
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) return;

    api
      .getMe()
      .then((profile) => {
        setIsLoggedIn(true);
        setUserTier(profile.tier);
        setUserEmail(profile.email);
      })
      .catch(() => {
        setIsLoggedIn(false);
      });
  }, []);

  const handleGoToDashboard = () => {
    if (isLoggedIn) {
      window.location.href = "/dashboard";
    } else {
      window.location.href = "/signup";
    }
  };

  const demoUrl = demoRemovedBg
    ? "https://i.getimageshare.com/sneaker_nobg.png"
    : "https://i.getimageshare.com/sneaker-hd.jpg";

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-white text-slate-900 flex flex-col scroll-smooth antialiased">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      {/* STICKY RESPONSIVE NAVBAR */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-8 lg:px-12 flex items-center justify-between gap-3">
          <a href="/" className="shrink-0">
            <BrandLogo size="md" showText />
          </a>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#live-studio" className="hover:text-slate-900 transition-colors">
              Try Live Studio
            </a>
            <Link href="/tools" className="hover:text-slate-900 transition-colors">
              Free Tools
            </Link>
            <Link href="/blog" className="hover:text-slate-900 transition-colors">
              Guides
            </Link>
            <a href="#features" className="hover:text-slate-900 transition-colors">
              Features
            </a>
            <a href="#pricing" className="hover:text-slate-900 transition-colors">
              Pricing
            </a>
            <a href="#faqs" className="hover:text-slate-900 transition-colors">
              FAQs
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            {!isLoggedIn && (
              <a
                href="/login"
                className="hidden sm:inline-block px-3.5 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors"
              >
                Sign In
              </a>
            )}
            <button
              onClick={handleGoToDashboard}
              className="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold shadow-xs transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
            >
              <span>Dashboard</span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>

            {/* Mobile Menu Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Collapsible Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 flex flex-col gap-2 shadow-lg">
            {[
              { href: "#live-studio", label: "Try Live Studio" },
              { href: "/tools", label: "All Free Tools" },
              { href: "/blog", label: "Guides & Blog" },
              { href: "#features", label: "Features" },
              { href: "#pricing", label: "Pricing" },
              { href: "#faqs", label: "FAQs" },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {link.label}
              </a>
            ))}
            <div className="pt-2 mt-1 border-t border-slate-100 flex flex-col gap-2">
              {!isLoggedIn && (
                <a
                  href="/login"
                  className="w-full text-center py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800"
                >
                  Sign In
                </a>
              )}
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleGoToDashboard();
                }}
                className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
              >
                Go to Dashboard →
              </button>
            </div>
          </div>
        )}
      </header>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-white pt-10 pb-16 sm:pt-20 sm:pb-24 lg:pt-28 lg:pb-32 px-4 sm:px-8 lg:px-12">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[90vw] max-w-[900px] h-[320px] sm:h-[420px] rounded-full bg-blue-100/60 blur-3xl" />

        <div className="relative max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Left Hero Content */}
          <div className="lg:col-span-7 flex flex-col items-start gap-5 sm:gap-7">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 shadow-2xs text-slate-700 text-[11px] sm:text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
              <span>Cloud Image Hosting &amp; 1-Click AI Background Removal</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-slate-900 leading-[1.12] sm:leading-[1.08]">
              Upload images, remove backgrounds, share{" "}
              <span className="text-blue-600">instant live links.</span>
            </h1>

            <p className="text-sm sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Replace slow image hosts and watermarked editors with one fast, reliable platform.
              Built for e-commerce sellers, developers, and modern creators.
            </p>

            <div className="flex flex-col sm:flex-row w-full sm:w-auto items-stretch sm:items-center gap-3 sm:gap-4 pt-1">
              <button
                onClick={handleGoToDashboard}
                className="w-full sm:w-auto px-6 sm:px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-base font-semibold shadow-md shadow-blue-600/20 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>Go to Dashboard</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
              <a
                href="#pricing"
                className="w-full sm:w-auto text-center px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 shadow-2xs text-sm sm:text-base font-semibold transition-all"
              >
                Explore Pricing
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-500 font-medium pt-1">
              <span className="flex items-center gap-1.5">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-600 shrink-0">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Free plan included
              </span>
              <span className="flex items-center gap-1.5">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-600 shrink-0">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Zero watermarks
              </span>
              <span className="flex items-center gap-1.5">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-600 shrink-0">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Direct embeddable links
              </span>
            </div>
          </div>

          {/* Right Sleek Interactive Studio Preview */}
          <div className="lg:col-span-5 w-full min-w-0">
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xl shadow-slate-200/60 overflow-hidden">
              <div className="px-4 sm:px-5 py-3 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300 shrink-0" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300 shrink-0" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300 shrink-0" />
                  <span className="ml-1.5 font-mono text-slate-500 text-[11px] truncate">
                    getimageshare.com/dashboard
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-[10px] shrink-0">
                  LIVE DEMO
                </span>
              </div>

              <div className="p-4 sm:p-6 flex flex-col gap-4 sm:gap-5">
                {/* Visual Preview Canvas */}
                <div
                  className={`relative h-48 sm:h-56 rounded-xl border border-slate-200/80 flex flex-col items-center justify-center transition-all duration-300 overflow-hidden px-3 ${
                    demoRemovedBg
                      ? ""
                      : "bg-gradient-to-br from-amber-100 via-orange-50 to-sky-100"
                  }`}
                  style={
                    demoRemovedBg
                      ? {
                          backgroundImage:
                            "linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)",
                          backgroundSize: "20px 20px",
                          backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
                        }
                      : undefined
                  }
                >
                  <div className="text-7xl sm:text-8xl drop-shadow-xl select-none transition-transform duration-300 hover:scale-105">
                    👟
                  </div>

                  <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                    <span
                      className={`px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-semibold shadow-2xs ${
                        demoRemovedBg
                          ? "bg-emerald-600 text-white"
                          : "bg-white/95 text-slate-700 border border-slate-200"
                      }`}
                    >
                      {demoRemovedBg ? "Transparent PNG Ready" : "Original Uploaded Photo"}
                    </span>
                    <span className="px-2 py-1 rounded-full text-[10px] sm:text-[11px] font-mono bg-white/90 text-slate-600 border border-slate-200">
                      {demoRemovedBg ? "214 KB" : "486 KB"}
                    </span>
                  </div>
                </div>

                {/* Interactive Action Toggle */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setDemoRemovedBg((prev) => !prev)}
                    className={`py-2.5 px-2.5 sm:px-3.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                      demoRemovedBg
                        ? "bg-white hover:bg-slate-50 text-slate-700 border-slate-200"
                        : "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
                    }`}
                  >
                    {demoRemovedBg ? "Show Original" : "Try AI Remove BG"}
                  </button>
                  <button
                    type="button"
                    onClick={handleGoToDashboard}
                    className="py-2.5 px-2.5 sm:px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-all cursor-pointer"
                  >
                    Upload Yours →
                  </button>
                </div>

                {/* Live URL Copy Row */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Direct Shareable URL
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={demoUrl}
                      className="flex-1 min-w-0 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[11px] sm:text-xs font-mono text-slate-700 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(demoUrl);
                        setDemoCopied(true);
                        setTimeout(() => setDemoCopied(false), 1800);
                      }}
                      className="px-3.5 sm:px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shrink-0 transition-colors"
                    >
                      {demoCopied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* METRICS STRIP */}
      <section className="border-y border-slate-200/80 bg-slate-50/70 py-10 sm:py-12 px-4 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 text-center">
          {[
            { value: "99.9%", label: "Cloud Uptime Reliability" },
            { value: "< 150ms", label: "Fast Global Delivery" },
            { value: "0%", label: "Watermarks on Any Plan" },
            { value: "1-Click", label: "AI Background Removal" },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col items-center gap-1">
              <span className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                {stat.value}
              </span>
              <span className="text-xs sm:text-sm text-slate-500 font-medium">{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* INTERACTIVE LIVE BROWSER STUDIO (TRY FREE ON LANDING PAGE -> SIGN IN TO DOWNLOAD / SHARE) */}
      <section className="py-16 sm:py-24 px-4 sm:px-8 lg:px-12 bg-white border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-xs font-semibold tracking-wide mb-3">
              TRY LIVE RIGHT NOW
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Test our browser image studio with your own photo
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-3 leading-relaxed">
              Remove backgrounds, apply pure #FFFFFF e-commerce white, compress to WebP, or resize
              for Amazon, Flipkart &amp; Meesho right here — then sign in free to download HD or
              get a permanent share URL.
            </p>
          </div>

          <LiveToolStudio defaultMode="remove-bg" />
        </div>
      </section>

      {/* CORE FEATURES */}
      <section id="features" className="py-16 sm:py-24 lg:py-32 px-4 sm:px-8 lg:px-12 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-xs font-semibold tracking-wide mb-3 sm:mb-4">
              FEATURES
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Everything you need to host, clean &amp; share media
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-3 sm:mt-4 leading-relaxed">
              Designed for speed and clarity — no bloated menus, no pop-up ads, no broken links.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8">
            {FEATURES.map((feat) => (
              <div
                key={feat.title}
                className="p-6 sm:p-8 rounded-2xl border border-slate-200/90 bg-white hover:border-slate-300 hover:shadow-md transition-all duration-200 flex flex-col gap-3.5 sm:gap-4"
              >
                <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
                  {feat.icon}
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                  {feat.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section
        id="how-it-works"
        className="py-16 sm:py-24 lg:py-32 px-4 sm:px-8 lg:px-12 bg-slate-950 text-white"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-blue-400 text-xs font-semibold tracking-wide mb-3 sm:mb-4">
              HOW IT WORKS
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
              From local file to live URL in 3 steps
            </h2>
            <p className="text-slate-400 text-sm sm:text-base mt-3 sm:mt-4 leading-relaxed">
              Zero setup time. Sign in once and streamline your entire image workflow.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8">
            {[
              {
                step: "01",
                title: "Create Your Free Account",
                desc: "Click 'Go to Dashboard' and sign up with Email or 1-click Google Sign-In. Your personal workspace opens immediately.",
              },
              {
                step: "02",
                title: "Upload, Drag-Drop or Paste",
                desc: "Drop multiple product images, designs, or screenshots into your gallery. Every upload is securely stored and indexed.",
              },
              {
                step: "03",
                title: "Remove BG & Share Anywhere",
                desc: "Clean backgrounds in 1 click, copy your direct link, Markdown, or HTML embed snippet, and publish anywhere online.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col gap-3.5 sm:gap-4"
              >
                <span className="inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-500/15 border border-blue-500/25 text-blue-400 font-mono font-bold text-sm">
                  {item.step}
                </span>
                <h3 className="text-lg sm:text-xl font-bold tracking-tight">{item.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* REAL-WORLD BENEFITS */}
      <section
        id="benefits"
        className="py-16 sm:py-24 lg:py-32 px-4 sm:px-8 lg:px-12 bg-slate-50/70 border-b border-slate-200/80"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-white border border-slate-200 text-emerald-700 text-xs font-semibold tracking-wide mb-3 sm:mb-4">
              WHO IT&apos;S BUILT FOR
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Built to save hours every single week
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-3 sm:mt-4 leading-relaxed">
              Practical media tools designed for sellers, developers, creators, and teams who want
              results without friction.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
            {[
              {
                tag: "E-Commerce Sellers",
                title: "Amazon, Flipkart, Meesho & Shopify Ready",
                points: [
                  "Remove busy product backgrounds in 1 click without Photoshop",
                  "Get permanent direct image URLs ready for CSV bulk catalog sheets",
                  "Keep all product variants neatly searchable inside one gallery",
                ],
              },
              {
                tag: "Developers & Bloggers",
                title: "Clean Direct Links Without Complex CDN Setup",
                points: [
                  "Paste screenshots (Ctrl+V) and instantly copy Markdown embed syntax",
                  "Direct raw links work in GitHub READMEs, Notion, blogs & web apps",
                  "Monitor storage consumption & uploads in a clean analytics view",
                ],
              },
              {
                tag: "Creators & Designers",
                title: "Share Transparent Cutouts & Visual Assets Fast",
                points: [
                  "Checkerboard preview for transparent PNGs so you inspect every edge",
                  "Send clean public viewer links (/v/id) to clients with Download buttons",
                  "No forced compression blur or intrusive third-party ad pages",
                ],
              },
              {
                tag: "Agencies & Teams",
                title: "One Central Hub Instead of 3 Paid Tools",
                points: [
                  "Replace separate image hosts and paid background-removal apps",
                  "Scale up to 5 GB cloud storage and 50 MB files on the Business plan",
                  "Flat transparent INR pricing with zero surprise bandwidth bills",
                ],
              },
            ].map((card) => (
              <div
                key={card.title}
                className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 lg:p-9 shadow-2xs hover:shadow-md transition-all flex flex-col gap-4 sm:gap-5"
              >
                <span className="self-start px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                  {card.tag}
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                  {card.title}
                </h3>
                <ul className="flex flex-col gap-2.5 sm:gap-3 text-sm text-slate-600">
                  {card.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 sm:gap-3">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        className="text-emerald-600 shrink-0 mt-0.5"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      <span className="leading-relaxed">{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE IMAGESHARE (MOBILE CARDS + DESKTOP TABLE) */}
      <section id="why-us" className="py-16 sm:py-24 lg:py-32 px-4 sm:px-8 lg:px-12 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-xs font-semibold tracking-wide mb-3 sm:mb-4">
              WHY IMAGESHARE
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
              One unified platform instead of scattered tools
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-3 sm:mt-4 leading-relaxed">
              See how ImageShare compares against basic free image hosts and standalone paid
              background removers.
            </p>
          </div>

          {/* Mobile Stacked Cards (Zero horizontal table scrolling on phones!) */}
          <div className="flex flex-col gap-3.5 md:hidden">
            {COMPARISON_ROWS.map(([cap, us, host, bg]) => (
              <div
                key={cap}
                className="border border-slate-200 rounded-2xl p-4 bg-white shadow-2xs flex flex-col gap-3"
              >
                <p className="font-bold text-sm text-slate-900">{cap}</p>
                <div className="grid grid-cols-1 gap-2 text-xs">
                  <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-blue-50/70 border border-blue-100">
                    <span className="font-bold text-blue-700">ImageShare</span>
                    <span className="font-semibold text-emerald-700">✓ {us}</span>
                  </div>
                  <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50">
                    <span className="text-slate-500">Free Image Hosts</span>
                    <span className="text-slate-600">{host}</span>
                  </div>
                  <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50">
                    <span className="text-slate-500">BG Remover Apps</span>
                    <span className="text-slate-600">{bg}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Comparison Table */}
          <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-2xl shadow-xs bg-white">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="py-4 px-6 font-semibold text-slate-700">Capability</th>
                  <th className="py-4 px-6 font-bold text-blue-700 bg-blue-50/50">ImageShare</th>
                  <th className="py-4 px-6 font-semibold text-slate-500">Free Image Hosts</th>
                  <th className="py-4 px-6 font-semibold text-slate-500">BG Remover Apps</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {COMPARISON_ROWS.map(([cap, us, host, bg]) => (
                  <tr key={cap} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6 font-medium text-slate-800">{cap}</td>
                    <td className="py-4 px-6 font-semibold text-emerald-700 bg-blue-50/25">
                      <span className="inline-flex items-center gap-2">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        {us}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-500">{host}</td>
                    <td className="py-4 px-6 text-slate-500">{bg}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* PRICING SECTION (FREE ₹0, PRO ₹499, BUSINESS ₹999) */}
      <PricingSection
        isLoggedIn={isLoggedIn}
        currentTier={userTier}
        userEmail={userEmail}
      />

      {/* FAQs SECTION */}
      <section id="faqs" className="py-16 sm:py-24 lg:py-32 px-4 sm:px-8 lg:px-12 bg-white">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-10 sm:mb-14">
            <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold tracking-wide mb-3 sm:mb-4">
              FAQS
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Frequently Asked Questions
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-3 sm:mt-4">
              Everything you need to know about hosting, AI background removal, and plans.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:gap-4">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className={`border rounded-2xl bg-white overflow-hidden transition-all ${
                    isOpen ? "border-slate-300 shadow-xs" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-4 sm:px-6 py-4 sm:py-5 text-left flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="font-semibold text-sm sm:text-base text-slate-900 leading-snug">
                      {item.q}
                    </span>
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      className={`text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-slate-900" : ""
                      }`}
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </button>
                  {isOpen && (
                    <div className="px-4 sm:px-6 pb-4 sm:pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3.5">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CLEAN FOOTER */}
      <footer className="bg-slate-950 text-slate-400 pt-14 pb-10 px-5 sm:px-8 lg:px-12 border-t border-slate-900">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-5 gap-8 sm:gap-10 pb-10 border-b border-slate-800/80">
          <div className="col-span-2 flex flex-col gap-4">
            <BrandLogo size="sm" showText darkText={false} />
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Fast, watermark-free cloud image hosting and 1-click AI background removal for
              e-commerce sellers, developers, creators, and teams.
            </p>
            <div className="pt-1">
              <button
                onClick={handleGoToDashboard}
                className="px-4 py-2.5 rounded-lg bg-white hover:bg-slate-100 text-slate-900 text-xs font-semibold transition-colors cursor-pointer"
              >
                Go to Dashboard →
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 text-sm">
            <h4 className="text-white font-semibold mb-1">Free Tools</h4>
            <Link href="/tools" className="hover:text-white transition-colors">
              All Free Tools
            </Link>
            <Link href="/tools/image-to-url" className="hover:text-white transition-colors">
              Image to URL
            </Link>
            <Link href="/tools/remove-background" className="hover:text-white transition-colors">
              AI BG Remover
            </Link>
            <Link href="/tools/white-background-maker" className="hover:text-white transition-colors">
              White BG Maker
            </Link>
            <Link href="/tools/image-compressor" className="hover:text-white transition-colors">
              Image Compressor
            </Link>
            <Link href="/tools/image-resizer" className="hover:text-white transition-colors">
              Marketplace Resizer
            </Link>
          </div>

          <div className="flex flex-col gap-2.5 text-sm">
            <h4 className="text-white font-semibold mb-1">Resources</h4>
            <Link href="/blog" className="hover:text-white transition-colors">
              Guides &amp; Blog
            </Link>
            <Link href="/tools/imgbb-alternative" className="hover:text-white transition-colors">
              ImageShare vs ImgBB
            </Link>
            <Link href="/tools/bulk-image-urls-csv" className="hover:text-white transition-colors">
              Bulk URLs to CSV
            </Link>
            <Link href="/pricing" className="hover:text-white transition-colors">
              Pricing Plans
            </Link>
            <a href="#faqs" className="hover:text-white transition-colors">
              FAQs
            </a>
          </div>

          <div className="flex flex-col gap-2.5 text-sm">
            <h4 className="text-white font-semibold mb-1">Legal &amp; Support</h4>
            <a href="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </a>
            <a href="/terms" className="hover:text-white transition-colors">
              Terms of Service
            </a>
            <a href="/refund" className="hover:text-white transition-colors">
              Refund Policy
            </a>
            <a href="/contact" className="hover:text-white transition-colors">
              Contact Us
            </a>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-7 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 text-center sm:text-left">
          <span>© {new Date().getFullYear()} ImageShare (getimageshare.com). All rights reserved.</span>
          <span>Built for fast, reliable media delivery.</span>
        </div>
      </footer>
    </main>
  );
}
