"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { readCache, writeCache, clearAppCache } from "@/lib/cache";
import BrandLogo from "@/components/BrandLogo";

type DailyUsageItem = {
  date: string;
  label: string;
  uploads: number;
  bytes_uploaded: number;
};

type AnalyticsData = {
  total_uploads: number;
  total_bandwidth_bytes: number;
  ai_quota_used: number;
  ai_quota_total: number;
  storage_limit_bytes: number;
  tier: string;
  daily_usage: DailyUsageItem[];
};

export default function Analytics() {
  const [stats, setStats] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSuperadmin, setIsSuperadmin] = useState(false);
  const [userName, setUserName] = useState("User");
  const [userEmail, setUserEmail] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    const closeMenu = () => setIsDropdownOpen(false);
    window.addEventListener("click", closeMenu);
    return () => window.removeEventListener("click", closeMenu);
  }, []);

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) {
      window.location.href = "/login";
      return;
    }

    // Instant 0ms hydration from cache while fresh analytics load in parallel
    const cachedProfile = readCache<{ is_superadmin?: boolean; name?: string; email?: string }>("profile");
    if (cachedProfile) {
      if (cachedProfile.is_superadmin) setIsSuperadmin(true);
      if (cachedProfile.name) setUserName(cachedProfile.name);
      if (cachedProfile.email) setUserEmail(cachedProfile.email);
    }
    const cachedStats = readCache<AnalyticsData>("analytics");
    if (cachedStats) {
      setStats(cachedStats);
    }

    Promise.all([api.getMe(), api.getAnalytics()])
      .then(([profile, data]) => {
        if (profile.is_superadmin) setIsSuperadmin(true);
        if (profile.name) setUserName(profile.name);
        if (profile.email) setUserEmail(profile.email);
        setStats(data);
        setError(null);
        writeCache("profile", profile);
        writeCache("analytics", data);
      })
      .catch((err) => {
        if (err.status === 401 || err.status === 403) {
          clearAppCache();
          window.location.href = "/login";
        } else {
          setError(err.message || "Failed to load usage analytics.");
        }
      });
  }, []);

  const handleLogout = () => {
    clearAppCache();
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  const getInitials = (name: string) => {
    if (!name) return "U";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0].substring(0, 2).toUpperCase();
  };

  const mbUsed = stats ? (stats.total_bandwidth_bytes / (1024 * 1024)).toFixed(2) : "0.00";
  const limitMb = stats ? (stats.storage_limit_bytes / (1024 * 1024)).toFixed(0) : "100";
  const bandwidthPercentage = stats
    ? Math.min((stats.total_bandwidth_bytes / Math.max(stats.storage_limit_bytes, 1)) * 100, 100)
    : 0;
  const aiPercentage = stats
    ? Math.min((stats.ai_quota_used / Math.max(stats.ai_quota_total, 1)) * 100, 100)
    : 0;

  const dailyUsage = stats?.daily_usage || [];
  const maxDailyBytes = Math.max(...dailyUsage.map((d) => d.bytes_uploaded), 1);

  return (
    <main className="flex flex-col min-h-screen sm:h-screen w-full overflow-x-hidden sm:overflow-hidden bg-slate-50 text-slate-900">
      <header className="sticky top-0 sm:static border-b border-slate-200 bg-white z-20 shrink-0">
        <div className="h-14 sm:h-16 flex items-center justify-between px-4 sm:px-8">
          <Link href="/" className="shrink-0">
            <BrandLogo size="sm" showText />
          </Link>

          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            <Link href="/dashboard" className="px-4 py-2 rounded-md text-slate-600 hover:bg-slate-100 transition-colors">
              Dashboard
            </Link>
            <Link href="/analytics" className="px-4 py-2 rounded-md bg-blue-50 text-blue-700">
              Usage Analytics
            </Link>
            <Link href="/pricing" className="px-4 py-2 rounded-md text-slate-600 hover:bg-slate-100 transition-colors">
              Pricing
            </Link>
            {isSuperadmin && (
              <Link href="/admin" className="px-4 py-2 rounded-md text-slate-600 hover:bg-slate-100 transition-colors">
                Control Panel
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2 sm:gap-4">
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
                    <p className="text-xs font-medium text-slate-400">Signed in as</p>
                    <p className="text-sm font-semibold text-slate-800 truncate">{userName}</p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{userEmail}</p>
                  </div>
                  <div className="py-1">
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700 font-medium transition-colors cursor-pointer flex items-center gap-2"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <nav className="md:hidden flex items-center justify-around border-t border-slate-100 bg-slate-50/80 px-2 py-1.5 text-xs font-semibold">
          <Link href="/dashboard" className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200/60">
            Dashboard
          </Link>
          <Link href="/analytics" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white">
            Analytics
          </Link>
          <Link href="/pricing" className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200/60">
            Pricing
          </Link>
          {isSuperadmin && (
            <Link href="/admin" className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200/60">
              Admin
            </Link>
          )}
        </nav>
      </header>

      <section className="flex-1 p-4 sm:p-8 overflow-y-auto">
        <div className="max-w-4xl w-full mx-auto flex flex-col gap-8">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 mb-1">Usage Analytics</h1>
              <p className="text-slate-600 font-normal">
                Real-time storage usage, upload volume, and AI processing stats.
              </p>
            </div>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="saas-panel p-6 bg-white border border-slate-200 shadow-sm rounded-xl flex flex-col justify-center">
              <h3 className="text-slate-500 text-sm font-medium">Total Images Hosted</h3>
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {stats ? stats.total_uploads : "..."}
              </p>
            </div>

            <div className="saas-panel p-6 bg-white border border-slate-200 shadow-sm rounded-xl flex flex-col justify-center">
              <h3 className="text-slate-500 text-sm font-medium">
                Storage Used ({stats ? stats.tier : "FREE"})
              </h3>
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {mbUsed} <span className="text-base text-slate-400 font-normal">MB / {limitMb} MB</span>
              </p>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-4">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all duration-700"
                  style={{ width: `${bandwidthPercentage}%` }}
                />
              </div>
            </div>

            <div className="saas-panel p-6 bg-white border border-slate-200 shadow-sm rounded-xl flex flex-col justify-center">
              <h3 className="text-slate-500 text-sm font-medium">AI BG Removals</h3>
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {stats ? stats.ai_quota_used : "..."}{" "}
                <span className="text-base text-slate-400 font-normal">
                  / {stats ? stats.ai_quota_total : "50"}
                </span>
              </p>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-4">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all duration-700"
                  style={{ width: `${aiPercentage}%` }}
                />
              </div>
            </div>
          </div>

          {/* Real 7-Day Upload Activity Chart */}
          <div className="saas-panel p-6 bg-white border border-slate-200 shadow-sm rounded-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-800">Last 7 Days Upload Activity</h3>
              <span className="text-xs text-slate-400">Live from database</span>
            </div>

            <div className="w-full h-56 border border-slate-100 rounded-xl flex items-end justify-between px-4 sm:px-8 pt-10 pb-4 gap-3 sm:gap-5 bg-slate-50">
              {dailyUsage.length === 0 ? (
                <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                  Loading chart data...
                </div>
              ) : (
                dailyUsage.map((day) => {
                  const pct =
                    day.bytes_uploaded > 0
                      ? Math.max((day.bytes_uploaded / maxDailyBytes) * 100, 10)
                      : 4;
                  const mbLabel = (day.bytes_uploaded / (1024 * 1024)).toFixed(2);
                  return (
                    <div key={day.date} className="flex-1 h-full flex flex-col items-center justify-end gap-2">
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-md transition-all cursor-pointer group relative ${
                            day.uploads > 0
                              ? "bg-blue-500 hover:bg-blue-600"
                              : "bg-slate-200 hover:bg-slate-300"
                          }`}
                          style={{ height: `${pct}%` }}
                        >
                          <div className="absolute -top-11 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 px-2.5 py-1 rounded text-[10px] text-white whitespace-nowrap shadow-md z-10 pointer-events-none">
                            {day.uploads} {day.uploads === 1 ? "file" : "files"} ({mbLabel} MB)
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-medium text-slate-500">{day.label}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
