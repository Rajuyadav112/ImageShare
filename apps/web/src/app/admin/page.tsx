"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { readCache, writeCache, clearAppCache } from "@/lib/cache";
import BrandLogo from "@/components/BrandLogo";

type UserRecord = {
  id: string;
  email: string;
  name: string | null;
  phone?: string | null;
  tier: string;
  storage_used: number;
  extra_storage_bytes?: number;
  is_active: boolean;
  is_superadmin: boolean;
  created_at?: string | null;
};

type StatsRecord = {
  total_users: number;
  total_images: number;
  total_storage_bytes: number;
  pending_upgrade_requests?: number;
};

type UpgradeRequestRecord = {
  id: string;
  user_id: string;
  user_email: string;
  user_name: string | null;
  requested_plan: string;
  billing_cycle: string;
  currency: string;
  contact_note: string | null;
  status: string;
  created_at: string;
};

export default function AdminDashboard() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [stats, setStats] = useState<StatsRecord | null>(null);
  const [upgradeRequests, setUpgradeRequests] = useState<UpgradeRequestRecord[]>([]);
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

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

    // Instant 0ms hydration from sessionStorage cache while fresh overview loads silently
    const cached = readCache<{
      profile: { name?: string; email?: string; is_superadmin?: boolean };
      stats: StatsRecord;
      users: UserRecord[];
      upgrade_requests: UpgradeRequestRecord[];
    }>("admin_overview");

    if (cached && cached.profile?.is_superadmin) {
      setIsAdmin(true);
      if (cached.profile.name) setUserName(cached.profile.name);
      if (cached.profile.email) setUserEmail(cached.profile.email);
      setStats(cached.stats);
      setUsers(cached.users);
      setUpgradeRequests(cached.upgrade_requests);
      setLoading(false);
    }

    loadAdminData(!cached);
  }, []);

  const handleLogout = () => {
    clearAppCache();
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  const getInitials = (name: string) => {
    if (!name) return "U";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].substring(0, 2).toUpperCase();
  };

  const loadAdminData = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const overview = await api.adminGetOverview();
      setIsAdmin(true);
      if (overview.profile?.name) setUserName(overview.profile.name);
      if (overview.profile?.email) setUserEmail(overview.profile.email);
      setUsers(overview.users || []);
      setStats(overview.stats || null);
      setUpgradeRequests(overview.upgrade_requests || []);
      writeCache("admin_overview", overview);
    } catch (err: unknown) {
      const status = (err as Error & { status?: number })?.status;
      if (status === 401) {
        clearAppCache();
        localStorage.removeItem("token");
        window.location.href = "/login";
      } else if (status === 403) {
        setIsAdmin(false);
        setTimeout(() => {
          window.location.href = "/";
        }, 2000);
      } else {
        alert("Failed to load admin dashboard data.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleApproveRequest = async (req: UpgradeRequestRecord) => {
    setBusyRequestId(req.id);
    try {
      const res = await api.adminApproveUpgradeRequest(req.id);
      setUpgradeRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: "approved" } : r))
      );
      setUsers((prev) =>
        prev.map((u) =>
          u.id === req.user_id
            ? {
                ...u,
                tier: res.new_tier ?? u.tier,
                extra_storage_bytes:
                  typeof res.extra_storage_bytes === "number"
                    ? res.extra_storage_bytes
                    : u.extra_storage_bytes,
              }
            : u
        )
      );
      setStats((prev) =>
        prev
          ? { ...prev, pending_upgrade_requests: Math.max((prev.pending_upgrade_requests || 1) - 1, 0) }
          : prev
      );
    } catch (err: any) {
      alert(err.message || "Failed to approve upgrade request.");
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleDismissRequest = async (req: UpgradeRequestRecord) => {
    setBusyRequestId(req.id);
    try {
      await api.adminDismissUpgradeRequest(req.id);
      setUpgradeRequests((prev) =>
        prev.map((r) => (r.id === req.id ? { ...r, status: "dismissed" } : r))
      );
      setStats((prev) =>
        prev
          ? { ...prev, pending_upgrade_requests: Math.max((prev.pending_upgrade_requests || 1) - 1, 0) }
          : prev
      );
    } catch (err: any) {
      alert(err.message || "Failed to dismiss upgrade request.");
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleStatusToggle = async (userId: string, currentStatus: boolean) => {
    const newStatus = !currentStatus;
    try {
      const updatedUser = await api.adminUpdateUserStatus(userId, newStatus);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_active: updatedUser.is_active } : u));
    } catch (err: any) {
      alert(err.message || "Failed to update status.");
    }
  };

  const handleTierChange = async (userId: string, newTier: string) => {
    try {
      const updatedUser = await api.adminUpdateUserTier(userId, newTier);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, tier: updatedUser.tier } : u));
    } catch (err: any) {
      alert(err.message || "Failed to update tier.");
    }
  };

  const handleExtraStorageChange = async (userId: string, deltaGb: number, reset = false) => {
    try {
      const updatedUser = await api.adminUpdateExtraStorage(userId, deltaGb, reset);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? { ...u, extra_storage_bytes: updatedUser.extra_storage_bytes ?? 0 }
            : u
        )
      );
    } catch (err: any) {
      alert(err.message || "Failed to update extra storage.");
    }
  };

  const handleDeleteUser = async (user: UserRecord) => {
    const confirmed = window.confirm(
      `Permanently delete ${user.email}?\n\nThis will permanently delete their account and all hosted images from cloud storage. This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingUserId(user.id);
    try {
      const res = await api.adminDeleteUser(user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      setUpgradeRequests((prev) => prev.filter((r) => r.user_id !== user.id));
      setStats((prev) =>
        prev
          ? {
              ...prev,
              total_users: Math.max(prev.total_users - 1, 0),
              total_images: Math.max(prev.total_images - (res.deleted_images || 0), 0),
              total_storage_bytes: Math.max(prev.total_storage_bytes - (res.freed_bytes || 0), 0),
            }
          : prev
      );
    } catch (err: any) {
      alert(err.message || "Failed to delete user.");
    } finally {
      setDeletingUserId(null);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const filteredUsers = users.filter(user => {
    const query = searchQuery.toLowerCase();
    return (
      user.email.toLowerCase().includes(query) ||
      (user.name && user.name.toLowerCase().includes(query))
    );
  });

  if (isAdmin === null || loading && users.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center font-medium text-slate-500">
        Loading Admin Workspace...
      </div>
    );
  }

  if (isAdmin === false) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4 text-center p-4">
        <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-slate-900">Access Denied</h1>
        <p className="text-slate-500">You do not have administrative permissions. Redirecting you home...</p>
      </div>
    );
  }

  return (
    <main className="flex flex-col min-h-screen w-full overflow-x-hidden bg-slate-50 text-slate-900">
      
      {/* HEADER */}
      <header className="sticky top-0 sm:static border-b border-slate-200 bg-white z-20 shrink-0">
        <div className="h-14 sm:h-16 flex items-center justify-between px-4 sm:px-8">
          <Link href="/" className="shrink-0">
            <BrandLogo size="sm" showText />
          </Link>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            <Link href="/dashboard" className="px-4 py-2 rounded-md text-slate-600 hover:bg-slate-100 transition-colors">
              Dashboard
            </Link>
            <Link href="/analytics" className="px-4 py-2 rounded-md text-slate-600 hover:bg-slate-100 transition-colors">
              Usage Analytics
            </Link>
            <Link href="/pricing" className="px-4 py-2 rounded-md text-slate-600 hover:bg-slate-100 transition-colors">
              Pricing
            </Link>
            <Link href="/admin" className="px-4 py-2 rounded-md bg-blue-50 text-blue-700">
              Control Panel
            </Link>
          </nav>

          {/* Right Info */}
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="relative">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setIsDropdownOpen(prev => !prev);
                }}
                className="flex items-center gap-1.5 sm:gap-2 p-1 rounded-lg hover:bg-slate-100 transition-colors focus:outline-none cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                  {getInitials(userName)}
                </div>
                <span className="text-sm font-semibold text-slate-800 hidden lg:inline max-w-[120px] truncate">{userName}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-slate-500 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}><polyline points="6 9 12 15 18 9"></polyline></svg>
              </button>

              {isDropdownOpen && (
                /* Dropdown Menu */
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
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <nav className="md:hidden flex items-center justify-around border-t border-slate-100 bg-slate-50/80 px-2 py-1.5 text-xs font-semibold">
          <Link href="/dashboard" className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200/60">Dashboard</Link>
          <Link href="/analytics" className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200/60">Analytics</Link>
          <Link href="/pricing" className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200/60">Pricing</Link>
          <Link href="/admin" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white">Admin</Link>
        </nav>
      </header>

      {/* ADMIN CONTENT */}
      <section className="flex-1 p-4 sm:p-8 overflow-y-auto">
        <div className="max-w-5xl w-full mx-auto flex flex-col gap-8">
          
          {/* Welcome Header */}
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 mb-1">Superadmin Control Center</h1>
              <p className="text-slate-600">As the software owner, manage user quotas, subscription tiers, and ban active sessions.</p>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="saas-panel p-6 bg-white border border-slate-200 shadow-sm rounded-xl flex flex-col">
              <h3 className="text-slate-500 text-sm font-medium">Total Platform Users</h3>
              <p className="text-3xl font-bold text-slate-900 mt-2">{stats ? stats.total_users : "..."}</p>
            </div>
            
            <div className="saas-panel p-6 bg-white border border-slate-200 shadow-sm rounded-xl flex flex-col">
              <h3 className="text-slate-500 text-sm font-medium">Total Images Hosted</h3>
              <p className="text-3xl font-bold text-slate-900 mt-2">{stats ? stats.total_images : "..."}</p>
            </div>
            
            <div className="saas-panel p-6 bg-white border border-slate-200 shadow-sm rounded-xl flex flex-col">
              <h3 className="text-slate-500 text-sm font-medium">Global Storage Consumed</h3>
              <p className="text-3xl font-bold text-slate-900 mt-2">
                {stats ? formatBytes(stats.total_storage_bytes) : "..."}
              </p>
            </div>

            <div className="saas-panel p-6 bg-white border border-slate-200 shadow-sm rounded-xl flex flex-col">
              <h3 className="text-slate-500 text-sm font-medium">Pending Upgrade Requests</h3>
              <p className="text-3xl font-bold text-blue-600 mt-2">
                {stats ? stats.pending_upgrade_requests ?? 0 : "..."}
              </p>
            </div>
          </div>

          {/* Upgrade Requests Inbox */}
          <div className="saas-panel bg-white border border-slate-200 shadow-sm rounded-xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-800">Plan Upgrade Requests</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Users who clicked Request Upgrade on Pricing appear here immediately. Approve in 1 click.
                </p>
              </div>
              <button
                type="button"
                onClick={() => loadAdminData(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Refresh
              </button>
            </div>

            {upgradeRequests.length === 0 ? (
              <div className="border border-dashed border-slate-200 rounded-lg py-6 px-4 text-center text-xs text-slate-400">
                No upgrade requests yet. When a user requests Pro or Business, it will appear here and trigger an email alert to supportgetimageshare@gmail.com.
              </div>
            ) : (
              <div className="overflow-x-auto w-full border border-slate-100 rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Plan</th>
                      <th className="px-4 py-3">Contact / Note</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {upgradeRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3">
                          <div className="flex flex-col">
                            <span className="font-semibold text-slate-800">{req.user_name || "User"}</span>
                            <span className="text-slate-500">{req.user_email}</span>
                            <span className="text-[10px] text-slate-400 mt-0.5">
                              {new Date(req.created_at).toLocaleString()}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {req.requested_plan}
                          <span className="block text-[10px] font-normal text-slate-500">
                            {req.billing_cycle} • {req.currency}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 max-w-[220px] break-words">
                          {req.contact_note || <span className="text-slate-400">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded font-semibold text-[10px] uppercase ${
                              req.status === "pending"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : req.status === "approved"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {req.status === "pending" ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={busyRequestId === req.id}
                                onClick={() => handleApproveRequest(req)}
                                className="px-3 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer disabled:opacity-60"
                              >
                                {busyRequestId === req.id ? "..." : "Approve & Upgrade"}
                              </button>
                              <button
                                type="button"
                                disabled={busyRequestId === req.id}
                                onClick={() => handleDismissRequest(req)}
                                className="px-2.5 py-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 font-medium cursor-pointer disabled:opacity-60"
                              >
                                Dismiss
                              </button>
                            </div>
                          ) : (
                            <span className="text-slate-400">Handled</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* User Directory */}
          <div className="saas-panel bg-white border border-slate-200 shadow-sm rounded-xl p-6 flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-lg font-semibold text-slate-800">User Management Directory</h2>
              
              {/* Search Bar */}
              <div className="relative w-full sm:w-72">
                <input 
                  type="text" 
                  placeholder="Search user by name or email..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto w-full border border-slate-100 rounded-lg">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                    <th className="px-6 py-4">User</th>
                    <th className="px-6 py-4">Tier Status</th>
                    <th className="px-6 py-4">Storage Used</th>
                    <th className="px-6 py-4">Access Status</th>
                    <th className="px-6 py-4">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center text-slate-400 py-8">
                        No registered users match your search query.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                        {/* Name/Email */}
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="font-semibold text-slate-800">{user.name || "Anonymous User"}</span>
                            <span className="text-slate-400 mt-0.5">{user.email}</span>
                            {user.phone && <span className="text-slate-500 font-mono text-[10px] mt-0.5">{user.phone}</span>}
                            {user.created_at && (
                              <span className="text-slate-400 text-[10px] mt-0.5">
                                Joined {new Date(user.created_at).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </td>
                        
                        {/* Tier Selector */}
                        <td className="px-6 py-4">
                          {user.email === "rajuyadav84211@gmail.com" ? (
                            <span className="bg-blue-100 text-blue-800 font-semibold px-2.5 py-1 rounded text-[10px]">
                              PRO (SYSTEM OWNER)
                            </span>
                          ) : (
                            <select 
                              value={user.tier} 
                              onChange={(e) => handleTierChange(user.id, e.target.value)}
                              className="bg-white border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-700 outline-none focus:border-blue-500"
                            >
                              <option value="FREE">FREE TIER (₹0)</option>
                              <option value="PRO">PRO TIER (₹499)</option>
                              <option value="BUSINESS">BUSINESS TIER (₹999)</option>
                            </select>
                          )}
                        </td>
                        
                        {/* Storage bytes + Quick Extra Storage Add-On Controls */}
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1.5">
                            <span className="font-mono text-slate-700 font-semibold">
                              {formatBytes(user.storage_used)}
                            </span>
                            {(user.extra_storage_bytes || 0) > 0 && (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded self-start">
                                +{Math.round((user.extra_storage_bytes || 0) / (1024 * 1024 * 1024))} GB Add-On
                              </span>
                            )}
                            <div className="flex items-center gap-1 pt-0.5">
                              <button
                                type="button"
                                onClick={() => handleExtraStorageChange(user.id, 1)}
                                className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-700 text-[10px] font-semibold cursor-pointer"
                              >
                                +1GB
                              </button>
                              <button
                                type="button"
                                onClick={() => handleExtraStorageChange(user.id, 5)}
                                className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-blue-700 text-[10px] font-semibold cursor-pointer"
                              >
                                +5GB
                              </button>
                              {(user.extra_storage_bytes || 0) > 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleExtraStorageChange(user.id, 0, true)}
                                  className="px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-600 text-[10px] font-semibold cursor-pointer"
                                >
                                  Reset
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                        
                        {/* Active/Banned Toggle + Permanent Delete */}
                        <td className="px-6 py-4">
                          {user.email === "rajuyadav84211@gmail.com" ? (
                            <span className="text-emerald-600 font-medium">Protected</span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleStatusToggle(user.id, user.is_active)}
                                className={`px-3 py-1 rounded font-medium cursor-pointer transition-colors ${
                                  user.is_active 
                                    ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" 
                                    : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                                }`}
                              >
                                {user.is_active ? "Active" : "Banned"}
                              </button>
                              <button
                                onClick={() => handleDeleteUser(user)}
                                disabled={deletingUserId === user.id}
                                className="px-2.5 py-1 rounded bg-rose-50 text-rose-700 hover:bg-rose-100 font-medium cursor-pointer transition-colors disabled:opacity-60"
                              >
                                {deletingUserId === user.id ? "..." : "Delete"}
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Role */}
                        <td className="px-6 py-4 font-medium text-slate-500">
                          {user.is_superadmin ? (
                            <span className="text-purple-600 font-bold">Superadmin</span>
                          ) : (
                            <span>User</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </section>
    </main>
  );
}
