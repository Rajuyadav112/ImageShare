"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import PricingSection from "@/components/PricingSection";
import BrandLogo from "@/components/BrandLogo";
import SiteFooter from "@/components/SiteFooter";
import { api } from "@/lib/api";
import { readCache, writeCache, clearAppCache } from "@/lib/cache";

export default function PricingPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isSuperadmin, setIsSuperadmin] = useState(false);
  const [userName, setUserName] = useState("User");
  const [userEmail, setUserEmail] = useState("");
  const [userTier, setUserTier] = useState<string | undefined>(undefined);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    const closeMenu = () => setIsDropdownOpen(false);
    window.addEventListener("click", closeMenu);
    return () => window.removeEventListener("click", closeMenu);
  }, []);

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) {
      api.warmUpBackend();
      return;
    }

    const cached = readCache<{ is_superadmin?: boolean; name?: string; email?: string; tier?: string }>("profile");
    if (cached) {
      setIsLoggedIn(true);
      if (cached.is_superadmin) setIsSuperadmin(true);
      if (cached.name) setUserName(cached.name);
      if (cached.email) setUserEmail(cached.email);
      if (cached.tier) setUserTier(cached.tier);
    }

    api
      .getMe()
      .then((profile) => {
        setIsLoggedIn(true);
        if (profile.is_superadmin) setIsSuperadmin(true);
        if (profile.name) setUserName(profile.name);
        if (profile.email) setUserEmail(profile.email);
        if (profile.tier) setUserTier(profile.tier);
        writeCache("profile", profile);
      })
      .catch(() => {
        setIsLoggedIn(false);
      });
  }, []);

  const handleLogout = () => {
    clearAppCache();
    localStorage.removeItem("token");
    window.location.href = "/";
  };

  const getInitials = (name: string) => {
    if (!name) return "U";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0].substring(0, 2).toUpperCase();
  };

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-900 flex flex-col">
      {/* Dynamic Header: Dashboard Nav if logged in, Landing Nav if guest */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-20 shrink-0">
        <div className="h-14 sm:h-16 flex items-center justify-between px-4 sm:px-8">
          <Link href="/" className="shrink-0">
            <BrandLogo size="sm" showText />
          </Link>

          {isLoggedIn ? (
            <>
              <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
                <Link
                  href="/dashboard"
                  className="px-4 py-2 rounded-md text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Dashboard
                </Link>
                <Link
                  href="/analytics"
                  className="px-4 py-2 rounded-md text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Usage Analytics
                </Link>
                <Link
                  href="/pricing"
                  className="px-4 py-2 rounded-md bg-blue-50 text-blue-700"
                >
                  Pricing
                </Link>
                {isSuperadmin && (
                  <Link
                    href="/admin"
                    className="px-4 py-2 rounded-md text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    Control Panel
                  </Link>
                )}
              </nav>

              <div className="relative">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsDropdownOpen((prev) => !prev);
                  }}
                  className="flex items-center gap-1.5 sm:gap-2 p-1 rounded-lg hover:bg-slate-100 transition-colors focus:outline-none cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                    {getInitials(userName)}
                  </div>
                  <span className="text-sm font-semibold text-slate-800 hidden lg:inline max-w-[120px] truncate">
                    {userName}
                  </span>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className={`text-slate-500 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`}
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>

                {isDropdownOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-2 z-40"
                  >
                    <div className="px-4 py-2 border-b border-slate-100">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-medium text-slate-400">Signed in as</p>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                          {userTier || "FREE"}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-800 truncate mt-0.5">{userName}</p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{userEmail}</p>
                    </div>
                    <div className="py-1">
                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 font-medium transition-colors cursor-pointer"
                      >
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2.5 sm:gap-3">
              <a href="/login" className="text-xs sm:text-sm font-semibold text-slate-700 hover:text-slate-900">
                Sign In
              </a>
              <a
                href="/signup"
                className="px-3.5 sm:px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold"
              >
                Dashboard →
              </a>
            </div>
          )}
        </div>

        {isLoggedIn && (
          <nav className="md:hidden flex items-center justify-around border-t border-slate-100 bg-slate-50/80 px-2 py-1.5 text-xs font-semibold">
            <Link href="/dashboard" className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200/60">
              Dashboard
            </Link>
            <Link href="/analytics" className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200/60">
              Analytics
            </Link>
            <Link href="/pricing" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white">
              Pricing
            </Link>
            {isSuperadmin && (
              <Link href="/admin" className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200/60">
                Admin
              </Link>
            )}
          </nav>
        )}
      </header>

      <div className="flex-1 py-6">
        <PricingSection
          isLoggedIn={isLoggedIn}
          currentTier={userTier}
          userEmail={userEmail}
          compactHeader
        />

        {/* Plan Comparison Highlights */}
        <section className="max-w-5xl mx-auto px-4 sm:px-8 pb-16">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900 mb-4">
              All Paid Plans Include
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-slate-600">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <p className="font-semibold text-slate-900 mb-1">Zero Watermarks</p>
                <p className="text-xs leading-relaxed">
                  Clean, full-resolution direct URLs and transparent PNG cutouts for commercial use.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <p className="font-semibold text-slate-900 mb-1">Cancel Anytime</p>
                <p className="text-xs leading-relaxed">
                  No hidden contracts or lock-in fees. Switch or downgrade plans whenever you like.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <p className="font-semibold text-slate-900 mb-1">Fast Support</p>
                <p className="text-xs leading-relaxed">
                  Direct assistance for storage migrations, bulk catalogs, and custom domain setup.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
