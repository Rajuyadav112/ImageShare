"use client";
import React, { useState, useRef, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import ImageViewer from "@/components/ImageViewer";
import { ToastContainer, ToastMessage } from "@/components/Toast";

type Message = { role: "user" | "ai"; text: string; imageUrl?: string };
type UploadedImage = {
  id: string;
  url: string;
  name: string;
  size?: number;
  mimeType?: string;
  createdAt?: string;
};

export default function DashboardPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [gallerySearch, setGallerySearch] = useState("");
  const [selectedImage, setSelectedImage] = useState<UploadedImage | null>(null);
  const [isSuperadmin, setIsSuperadmin] = useState(false);
  const [userName, setUserName] = useState("User");
  const [userEmail, setUserEmail] = useState("");
  const [userTier, setUserTier] = useState("FREE");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [processingImageId, setProcessingImageId] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState<string>("Removing BG...");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addToast = useCallback((type: ToastMessage["type"], text: string) => {
    setToasts((prev) => [...prev, { id: Date.now() + Math.random(), type, text }]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const handleOutsideClick = () => {
      setActiveMenuId(null);
      setIsDropdownOpen(false);
    };
    window.addEventListener("click", handleOutsideClick);
    return () => window.removeEventListener("click", handleOutsideClick);
  }, []);

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) {
      window.location.href = "/signup";
      return;
    }

    api
      .getMe()
      .then((profile) => {
        setConnectionError(null);
        setAuthChecked(true);
        if (profile.is_superadmin) setIsSuperadmin(true);
        if (profile.name) setUserName(profile.name);
        if (profile.email) setUserEmail(profile.email);
        if (profile.tier) setUserTier(profile.tier);

        api
          .getMyImages()
          .then((images) => {
            const mapped: UploadedImage[] = images.map((img: Record<string, unknown>) => ({
              id: String(img.id),
              url: String(img.url),
              name: String(img.url).split("/").pop() || String(img.id),
              size: typeof img.size === "number" ? img.size : undefined,
              mimeType: typeof img.mime_type === "string" ? img.mime_type : undefined,
              createdAt: typeof img.created_at === "string" ? img.created_at : undefined,
            }));
            setUploadedImages(mapped);
          })
          .catch((e) => {
            console.error(e);
            addToast("error", "Could not load your media gallery.");
          });
      })
      .catch((err: Error & { status?: number }) => {
        if (err.status === 0 || (err.status && err.status >= 500)) {
          setAuthChecked(true);
          setConnectionError(
            "Backend server is offline or unreachable. Please make sure it is running."
          );
        } else {
          localStorage.removeItem("token");
          window.location.href = "/signup";
        }
      });
  }, [addToast]);

  const uploadFiles = useCallback(
    async (files: File[]) => {
      const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
      const imageFiles = files.filter((f) => validTypes.includes(f.type));

      if (imageFiles.length === 0) {
        addToast("error", "Only JPEG, PNG, WEBP, or GIF images are supported.");
        return;
      }

      setIsUploading(true);
      let successCount = 0;

      try {
        for (let i = 0; i < imageFiles.length; i++) {
          const file = imageFiles[i];
          setUploadProgressText(
            imageFiles.length > 1
              ? `Uploading ${i + 1} of ${imageFiles.length}...`
              : `Uploading ${file.name}...`
          );
          try {
            const data = await api.uploadImage(file);
            setUploadedImages((prev) => [
              {
                id: data.id,
                url: data.url,
                name: file.name || data.url.split("/").pop() || data.id,
                size: data.size,
                mimeType: data.mime_type,
                createdAt: data.created_at,
              },
              ...prev,
            ]);
            successCount++;
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : `Failed to upload ${file.name}`;
            addToast("error", msg);
          }
        }

        if (successCount > 0) {
          addToast(
            "success",
            successCount === 1
              ? "Image uploaded! Ready to share."
              : `${successCount} images uploaded successfully!`
          );
        }
      } finally {
        setIsUploading(false);
        setUploadProgressText("");
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    },
    [addToast]
  );

  // Support Ctrl+V clipboard image paste anywhere on dashboard
  useEffect(() => {
    if (!authChecked) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pastedFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.kind === "file" && item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) pastedFiles.push(file);
        }
      }
      if (pastedFiles.length > 0) {
        uploadFiles(pastedFiles);
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [authChecked, uploadFiles]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/";
  };

  const getInitials = (name: string) => {
    if (!name) return "U";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0].substring(0, 2).toUpperCase();
  };

  const formatBytes = (bytes?: number) => {
    if (!bytes) return "";
    const units = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const userMsg = input.trim();
    setMessages((prev) => [...prev, { role: "user", text: userMsg }]);
    setInput("");
    setIsLoading(true);

    try {
      const data = await api.chat(userMsg);
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: data.message,
          imageUrl: data.generated_image_url,
        },
      ]);
      if (data.generated_image_url && data.image_id) {
        setUploadedImages((prev) => [
          {
            id: data.image_id,
            url: data.generated_image_url,
            name: `${data.image_id}.webp`,
            mimeType: "image/webp",
          },
          ...prev,
        ]);
        addToast("success", "AI image generated and added to your gallery!");
      }
    } catch (error: unknown) {
      const msg =
        error instanceof Error ? error.message : "Sorry, I encountered an error. Please try again.";
      setMessages((prev) => [...prev, { role: "ai", text: msg }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (imageId: string) => {
    if (!confirm("Are you sure you want to permanently delete this image?")) return;
    try {
      await api.deleteImage(imageId);
      setUploadedImages((prev) => prev.filter((img) => img.id !== imageId));
      addToast("success", "Image deleted successfully.");
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to delete image";
      addToast("error", msg);
    }
  };

  const handleRemoveBackground = async (imageId: string, imageName: string) => {
    setProcessingImageId(imageId);
    setProcessingStatus("Preparing image...");
    try {
      // 1. Fetch raw image bytes cleanly via CORS-safe authenticated endpoint
      const sourceBlob = await api.fetchImageBlob(imageId);

      // 2. Dynamically load client-side AI model in the browser (0 server RAM!)
      setProcessingStatus("Loading AI engine...");
      const { removeBackground } = await import("@imgly/background-removal");

      const resultBlob = await removeBackground(sourceBlob, {
        progress: (key: string, current: number, total: number) => {
          if (total > 0) {
            const pct = Math.min(99, Math.round((current / total) * 100));
            if (key.includes("fetch")) {
              setProcessingStatus(`Downloading AI ${pct}%...`);
            } else {
              setProcessingStatus(`Removing BG ${pct}%...`);
            }
          }
        },
      });

      // 3. Upload transparent PNG directly to Cloudflare R2 & save in Supabase
      setProcessingStatus("Saving to Cloud...");
      const baseName = imageName.replace(/\.[^.]+$/, "") || imageId;
      const transparentFile = new File([resultBlob], `${baseName}_nobg.png`, {
        type: "image/png",
      });

      const data = await api.uploadImage(transparentFile, { isBgRemoved: true });
      const newImg: UploadedImage = {
        id: data.id,
        url: data.url,
        name: `${baseName}_nobg.png`,
        size: data.size,
        mimeType: data.mime_type,
        createdAt: data.created_at,
      };
      setUploadedImages((prev) => [newImg, ...prev]);
      addToast("success", "Background removed! Transparent PNG saved to cloud.");
    } catch (error: unknown) {
      console.error(error);
      const msg = error instanceof Error ? error.message : "Failed to remove background";
      addToast("error", msg);
    } finally {
      setProcessingImageId(null);
      setProcessingStatus("Removing BG...");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    await uploadFiles(files);
  };

  const handleDrop = async (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length > 0) {
      await uploadFiles(files);
    }
  };

  const filteredImages = uploadedImages.filter((img) => {
    if (!gallerySearch.trim()) return true;
    const q = gallerySearch.toLowerCase();
    return img.name.toLowerCase().includes(q) || img.id.toLowerCase().includes(q);
  });

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <main className="flex flex-col min-h-screen sm:h-screen w-full overflow-x-hidden sm:overflow-hidden bg-slate-50 text-slate-900">
      {connectionError && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-3 text-red-800 text-xs sm:text-sm font-medium flex items-center justify-between gap-2 shrink-0 z-30">
          <div className="flex items-center gap-2">
            <span className="text-base sm:text-lg">⚠️</span>
            <span>{connectionError}</span>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="px-3 py-1 bg-red-100 hover:bg-red-200 text-red-800 rounded text-xs transition-colors cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* TOP NAVBAR */}
      <header className="sticky top-0 sm:static border-b border-slate-200 bg-white z-20 shrink-0">
        <div className="h-14 sm:h-16 flex items-center justify-between px-4 sm:px-8 gap-2">
          <a href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center font-bold text-lg text-white">
              I
            </div>
            <span className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
              ImageShare
            </span>
          </a>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            <a href="/dashboard" className="px-4 py-2 rounded-md bg-blue-50 text-blue-700">
              Dashboard
            </a>
            <a
              href="/analytics"
              className="px-4 py-2 rounded-md text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Usage Analytics
            </a>
            <a
              href="/pricing"
              className="px-4 py-2 rounded-md text-slate-600 hover:bg-slate-100 transition-colors flex items-center gap-1.5"
            >
              <span>Pricing</span>
              {userTier === "FREE" && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                  Upgrade
                </span>
              )}
            </a>
            {isSuperadmin && (
              <a
                href="/admin"
                className="px-4 py-2 rounded-md text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Control Panel
              </a>
            )}
          </nav>

          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={() => setIsChatOpen((prev) => !prev)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-lg border text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                isChatOpen
                  ? "bg-blue-50 border-blue-200 text-blue-700 font-semibold"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span>Media AI</span>
            </button>

            <div className="h-6 w-[1px] bg-slate-200 hidden sm:block" />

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
                  className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-lg py-2 z-40"
                >
                  <div className="px-4 py-2 border-b border-slate-100">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-slate-400">Signed in as</p>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                        {userTier}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-800 truncate mt-0.5">{userName}</p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{userEmail}</p>
                  </div>
                  <div className="py-1">
                    <a
                      href="/pricing"
                      className="w-full text-left px-4 py-2 text-sm text-blue-600 hover:bg-blue-50 font-medium transition-colors flex items-center gap-2"
                    >
                      ⚡ Plans &amp; Upgrade
                    </a>
                    <a
                      href="/"
                      className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 font-medium transition-colors flex items-center gap-2"
                    >
                      🏠 View Landing Page
                    </a>
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700 font-medium transition-colors cursor-pointer flex items-center gap-2 border-t border-slate-100 mt-1"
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

        {/* Clean Mobile Sub-Nav Bar */}
        <nav className="md:hidden flex items-center justify-around border-t border-slate-100 bg-slate-50/80 px-2 py-1.5 text-xs font-semibold">
          <a href="/dashboard" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white">
            Dashboard
          </a>
          <a href="/analytics" className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200/60">
            Analytics
          </a>
          <a href="/pricing" className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200/60">
            Pricing
          </a>
          {isSuperadmin && (
            <a href="/admin" className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200/60">
              Admin
            </a>
          )}
        </nav>
      </header>

      {/* WORKSPACE AREA */}
      <div className="flex-1 flex sm:overflow-hidden relative">
        <section className="flex-1 p-4 sm:p-8 overflow-y-auto">
          <div className="max-w-5xl w-full mx-auto flex flex-col gap-6 sm:gap-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="text-3xl sm:text-4xl">🚀</div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mb-1">
                    Hey {userName}, welcome to ImageShare!
                  </h1>
                  <p className="text-sm text-slate-600">
                    Upload images, drag &amp; drop, or press{" "}
                    <kbd className="px-1.5 py-0.5 bg-slate-200 rounded text-[11px] font-mono">
                      Ctrl+V
                    </kbd>{" "}
                    to paste directly from clipboard.
                  </p>
                </div>
              </div>
              {userTier === "FREE" && (
                <a
                  href="/pricing"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all shrink-0"
                >
                  ⚡ Upgrade to Pro (₹499/mo)
                </a>
              )}
            </div>

            {/* Upload Area with real Drag & Drop + Multi-file */}
            <div className="saas-panel p-5 sm:p-6 bg-white border border-slate-200 shadow-sm rounded-xl">
              <h2 className="text-base sm:text-lg font-semibold text-slate-800 mb-4">Upload Media</h2>

              <input
                type="file"
                id="file-upload"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
                multiple
                accept="image/jpeg, image/png, image/webp, image/gif"
              />

              <label
                htmlFor="file-upload"
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                }}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-8 sm:p-10 flex flex-col items-center justify-center text-center transition-all cursor-pointer group block ${
                  isDragging
                    ? "border-blue-500 bg-blue-50/70 scale-[1.01]"
                    : "border-slate-200 hover:bg-slate-50 hover:border-blue-300"
                }`}
              >
                <div className="bg-blue-50 p-4 rounded-full text-blue-600 mb-3 group-hover:scale-110 transition-transform">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                </div>
                <h3 className="text-slate-800 font-semibold mb-1">
                  {isUploading
                    ? uploadProgressText || "Uploading..."
                    : isDragging
                    ? "Drop your images here!"
                    : "Upload files, drag & drop, or paste (Ctrl+V)"}
                </h3>
                <p className="text-slate-500 text-xs sm:text-sm">
                  Supports JPEG, PNG, WEBP, GIF • Multiple files supported
                </p>
              </label>
            </div>

            {/* Gallery Area */}
            <div className="saas-panel p-5 sm:p-6 bg-white border border-slate-200 shadow-sm rounded-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <h2 className="text-base sm:text-lg font-semibold text-slate-800">
                  Media Collections{" "}
                  <span className="text-xs font-medium text-slate-400 ml-1">
                    ({uploadedImages.length})
                  </span>
                </h2>
                {uploadedImages.length > 0 && (
                  <input
                    type="text"
                    value={gallerySearch}
                    onChange={(e) => setGallerySearch(e.target.value)}
                    placeholder="Search by filename or ID..."
                    className="w-full sm:w-64 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                )}
              </div>

              {filteredImages.length === 0 ? (
                <div className="text-slate-500 text-sm py-12 text-center border border-slate-100 rounded-xl bg-slate-50">
                  {uploadedImages.length === 0
                    ? "No assets uploaded yet. Drop an image above or press Ctrl+V to paste one."
                    : "No images match your search."}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredImages.map((img) => (
                    <div
                      key={img.id}
                      className="border border-slate-200 rounded-xl p-3 flex flex-col gap-3 group bg-white shadow-sm hover:shadow-md transition-shadow relative"
                    >
                      <div
                        className="relative aspect-video rounded-lg overflow-hidden"
                        style={{
                          backgroundImage:
                            "linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)",
                          backgroundSize: "16px 16px",
                          backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
                        }}
                      >
                        <img
                          src={img.url}
                          className="absolute inset-0 w-full h-full object-contain cursor-zoom-in group-hover:scale-[1.02] transition-transform duration-200"
                          alt={img.name}
                          onClick={() => setSelectedImage(img)}
                          title="Click to preview & get embed codes"
                        />

                        {img.size ? (
                          <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-slate-900/70 text-white text-[10px] font-medium backdrop-blur-sm">
                            {formatBytes(img.size)}
                          </span>
                        ) : null}

                        <div className="absolute top-2 right-2 z-10">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenuId(activeMenuId === img.id ? null : img.id);
                            }}
                            className="w-8 h-8 rounded-lg bg-white/95 backdrop-blur-sm shadow-md border border-slate-200/50 flex items-center justify-center text-slate-600 hover:text-slate-900 transition-all cursor-pointer hover:scale-105"
                            title="Image Actions"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <circle cx="12" cy="12" r="1.5" />
                              <circle cx="12" cy="5" r="1.5" />
                              <circle cx="12" cy="19" r="1.5" />
                            </svg>
                          </button>

                          {activeMenuId === img.id && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-0 mt-1 w-40 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-20"
                            >
                              <button
                                onClick={() => {
                                  setSelectedImage(img);
                                  setActiveMenuId(null);
                                }}
                                className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer font-medium"
                              >
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                  <circle cx="12" cy="12" r="3" />
                                </svg>
                                Preview &amp; Embed
                              </button>
                              <a
                                href={`/v/${img.id}`}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => setActiveMenuId(null)}
                                className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer font-medium border-t border-slate-100"
                              >
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                  <polyline points="15 3 21 3 21 9" />
                                  <line x1="10" y1="14" x2="21" y2="3" />
                                </svg>
                                Open Share Page
                              </a>
                              <button
                                onClick={() => {
                                  handleRemoveBackground(img.id, img.name);
                                  setActiveMenuId(null);
                                }}
                                className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer font-medium border-t border-slate-100"
                              >
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-blue-600">
                                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                </svg>
                                Remove BG (AI)
                              </button>
                              <button
                                onClick={() => {
                                  handleDelete(img.id);
                                  setActiveMenuId(null);
                                }}
                                className="w-full text-left px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2 cursor-pointer font-semibold border-t border-slate-100"
                              >
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                  <polyline points="3 6 5 6 21 6" />
                                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                </svg>
                                Delete Image
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div>
                        <p className="text-slate-800 text-xs font-semibold truncate mb-2" title={img.name}>
                          {img.name}
                        </p>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            readOnly
                            value={img.url}
                            className="flex-1 min-w-0 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-600 outline-none font-mono"
                          />
                          <button
                            className="btn-secondary px-2.5 py-1 text-xs active:bg-slate-200 transition-colors cursor-pointer shrink-0"
                            onClick={() => {
                              navigator.clipboard.writeText(img.url);
                              addToast("info", "Direct image URL copied!");
                            }}
                          >
                            Copy
                          </button>
                        </div>
                      </div>

                      {processingImageId === img.id && (
                        <div className="absolute inset-0 bg-slate-900/65 backdrop-blur-sm rounded-xl z-20 flex flex-col items-center justify-center text-white gap-2 p-4">
                          <div className="relative w-10 h-10 flex items-center justify-center">
                            <div className="absolute w-full h-full rounded-full border-4 border-t-blue-500 border-r-transparent border-b-transparent border-l-transparent animate-spin" />
                            <div className="absolute w-full h-full rounded-full border-4 border-slate-500/30" />
                            <span className="text-xs">✨</span>
                          </div>
                          <span className="text-xs font-semibold tracking-wider uppercase animate-pulse text-center">
                            {processingStatus}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* SIDE-DOCKED COPILOT CHAT (Full-screen drawer on mobile) */}
        <aside
          className={`border-l border-slate-200 bg-white flex flex-col shrink-0 transition-all duration-300 ease-in-out ${
            isChatOpen
              ? "fixed inset-0 z-40 w-full h-full sm:static sm:inset-auto sm:z-auto sm:w-[380px] sm:h-full"
              : "hidden sm:flex sm:w-0 sm:overflow-hidden sm:border-l-0"
          }`}
        >
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center shrink-0">
            <div className="flex items-center gap-2">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-600">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <h2 className="text-sm font-semibold text-slate-800">Media AI Copilot</h2>
            </div>
            <button
              onClick={() => setIsChatOpen(false)}
              className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-slate-50">
            {messages.length === 0 && (
              <div className="text-slate-400 text-center mt-10 text-xs flex flex-col items-center gap-2 px-4">
                <p className="text-base text-slate-700 font-semibold">Hi there! 👋</p>
                <p className="leading-relaxed">
                  Describe any image you want to create. Generated images are saved automatically to
                  your gallery.
                </p>
              </div>
            )}
            {messages.map((msg, i) =>
              msg.role === "user" ? (
                <div
                  key={i}
                  className="self-end max-w-[85%] bg-blue-600 text-white p-3 rounded-2xl rounded-tr-none text-xs shadow-sm"
                >
                  <p className="leading-relaxed">{msg.text}</p>
                </div>
              ) : (
                <div
                  key={i}
                  className="self-start max-w-[90%] bg-white border border-slate-200 text-slate-800 p-3 rounded-2xl rounded-tl-none flex flex-col gap-3 text-xs shadow-sm"
                >
                  <p className="leading-relaxed">{msg.text}</p>
                  {msg.imageUrl && (
                    <div className="w-full bg-slate-100 rounded-lg border border-slate-200 flex flex-col overflow-hidden">
                      <img
                        src={msg.imageUrl}
                        alt="Generated"
                        className="w-full object-contain cursor-zoom-in hover:opacity-90 transition-opacity"
                        onClick={() =>
                          setSelectedImage({
                            id: msg.imageUrl?.split("/").pop()?.split(".")[0] || "ai",
                            url: msg.imageUrl || "",
                            name: "AI Generated Image",
                          })
                        }
                      />
                      <div className="p-2 bg-white border-t border-slate-100">
                        <input
                          type="text"
                          readOnly
                          value={msg.imageUrl}
                          className="w-full bg-transparent border-none text-[10px] text-slate-500 outline-none font-mono"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )
            )}
            {isLoading && (
              <div className="self-start flex items-center gap-1.5 text-slate-400 bg-white border border-slate-200 p-3 rounded-2xl rounded-tl-none shadow-sm">
                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
              </div>
            )}
          </div>

          <div className="p-4 bg-white border-t border-slate-200 shrink-0">
            <div className="relative flex items-end">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Ask Media AI to generate an image..."
                className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-12 py-3 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none"
                rows={2}
              />
              <button
                onClick={handleSend}
                disabled={isLoading || !input.trim()}
                className="absolute right-2 bottom-2 w-8 h-8 bg-blue-600 hover:bg-blue-700 rounded flex items-center justify-center text-white disabled:opacity-50 transition-colors cursor-pointer"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {selectedImage && (
        <ImageViewer
          imageId={selectedImage.id}
          imageUrl={selectedImage.url}
          imageName={selectedImage.name}
          onClose={() => setSelectedImage(null)}
          onCopied={(label) => addToast("info", `${label} copied to clipboard!`)}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </main>
  );
}
