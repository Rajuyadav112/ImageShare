"use client";
import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { readCache, writeCache, clearAppCache } from "@/lib/cache";
import ImageViewer from "@/components/ImageViewer";
import BrandLogo from "@/components/BrandLogo";
import { ToastContainer, ToastMessage } from "@/components/Toast";

type UploadedImage = {
  id: string;
  url: string;
  name: string;
  size?: number;
  mimeType?: string;
  createdAt?: string;
  folderId?: string | null;
  version?: number;
};

type FolderRecord = {
  id: string;
  name: string;
  is_public: boolean;
  image_count: number;
  created_at: string;
};

type AiQuotaRecord = {
  used_today: number;
  daily_limit: number | null;
  remaining: number | null;
  unlimited: boolean;
  tier: string;
};

const DASHBOARD_RESIZE_PRESETS = [
  { label: "Amazon (2000×2000)", w: 2000, h: 2000 },
  { label: "Shopify (2048×2048)", w: 2048, h: 2048 },
  { label: "Flipkart (1500×1500)", w: 1500, h: 1500 },
  { label: "Meesho (1000×1000)", w: 1000, h: 1000 },
  { label: "Instagram (1080×1080)", w: 1080, h: 1080 },
];

export default function DashboardPage() {
  const [authChecked, setAuthChecked] = useState(false);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [folders, setFolders] = useState<FolderRecord[]>([]);
  const [activeFolderId, setActiveFolderId] = useState<string>("ALL");
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [aiQuota, setAiQuota] = useState<AiQuotaRecord | null>(null);
  const [upgradePrompt, setUpgradePrompt] = useState<{
    title: string;
    desc: string;
    plan: "PRO" | "BUSINESS";
  } | null>(null);
  const [resizeTarget, setResizeTarget] = useState<UploadedImage | null>(null);
  const [moveTarget, setMoveTarget] = useState<UploadedImage | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<UploadedImage | null>(null);
  const [gallerySearch, setGallerySearch] = useState("");
  const [selectedImage, setSelectedImage] = useState<UploadedImage | null>(null);
  const [isSuperadmin, setIsSuperadmin] = useState(false);
  const [userName, setUserName] = useState("User");
  const [userEmail, setUserEmail] = useState("");
  const [userTier, setUserTier] = useState("FREE");
  const [storageUsed, setStorageUsed] = useState<number>(0);
  const [storageLimit, setStorageLimit] = useState<number>(100 * 1024 * 1024);
  const [extraStorageBytes, setExtraStorageBytes] = useState<number>(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [processingImageId, setProcessingImageId] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState<string>("Removing BG...");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const isPaidTier =
    isSuperadmin || userTier.toUpperCase() === "PRO" || userTier.toUpperCase() === "BUSINESS";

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

    // Handle return from Dodo Payments checkout
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("payment") === "success") {
        const plan = params.get("plan") || "PRO";
        addToast("success", `Payment confirmed! Your ${plan} plan is being activated.`);
        window.history.replaceState({}, "", "/dashboard");
      }
    }

    // Instant 0ms hydration from per-session cache while fresh data fetches in parallel
    const cachedProfile = readCache<{
      is_superadmin?: boolean;
      name?: string;
      email?: string;
      tier?: string;
      storage_used?: number;
      storage_limit_bytes?: number;
      extra_storage_bytes?: number;
    }>("profile");
    const cachedImages = readCache<UploadedImage[]>("images");
    if (cachedProfile) {
      setAuthChecked(true);
      if (cachedProfile.is_superadmin) setIsSuperadmin(true);
      if (cachedProfile.name) setUserName(cachedProfile.name);
      if (cachedProfile.email) setUserEmail(cachedProfile.email);
      if (cachedProfile.tier) setUserTier(cachedProfile.tier);
      if (typeof cachedProfile.storage_used === "number") setStorageUsed(cachedProfile.storage_used);
      if (typeof cachedProfile.storage_limit_bytes === "number") setStorageLimit(cachedProfile.storage_limit_bytes);
      if (typeof cachedProfile.extra_storage_bytes === "number") setExtraStorageBytes(cachedProfile.extra_storage_bytes);
    }
    if (cachedImages) {
      setUploadedImages(cachedImages);
    }

    // Parallel fetch: profile + gallery + folders + AI quota load together
    Promise.all([api.getMe(), api.getMyImages(), api.getFolders(), api.getAiQuota()])
      .then(([profile, images, foldersData, quotaData]) => {
        setConnectionError(null);
        setAuthChecked(true);
        if (profile.is_superadmin) setIsSuperadmin(true);
        if (profile.name) setUserName(profile.name);
        if (profile.email) setUserEmail(profile.email);
        if (profile.tier) setUserTier(profile.tier);
        if (typeof profile.storage_used === "number") setStorageUsed(profile.storage_used);
        if (typeof profile.storage_limit_bytes === "number") setStorageLimit(profile.storage_limit_bytes);
        if (typeof profile.extra_storage_bytes === "number") setExtraStorageBytes(profile.extra_storage_bytes);
        writeCache("profile", profile);

        const mapped: UploadedImage[] = images.map((img: Record<string, unknown>) => ({
          id: String(img.id),
          url: String(img.url),
          name: String(img.url).split("/").pop() || String(img.id),
          size: typeof img.size === "number" ? img.size : undefined,
          mimeType: typeof img.mime_type === "string" ? img.mime_type : undefined,
          createdAt: typeof img.created_at === "string" ? img.created_at : undefined,
          folderId: typeof img.folder_id === "string" ? img.folder_id : null,
        }));
        setUploadedImages(mapped);
        setFolders(foldersData || []);
        setAiQuota(quotaData || null);
        writeCache("images", mapped);
      })
      .catch((err: Error & { status?: number }) => {
        if (err.status === 0 || (err.status && err.status >= 500)) {
          setAuthChecked(true);
          setConnectionError(
            "Backend server is waking up or unreachable. Please click Retry in a moment."
          );
        } else {
          clearAppCache();
          localStorage.removeItem("token");
          window.location.href = "/signup";
        }
      });
  }, [addToast]);

  useEffect(() => {
    if (authChecked) {
      writeCache("images", uploadedImages);
      const totalBytes = uploadedImages.reduce((acc, item) => acc + (item.size || 0), 0);
      setStorageUsed(totalBytes);
    }
  }, [authChecked, uploadedImages]);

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
            const targetFolderId =
              activeFolderId !== "ALL" && activeFolderId !== "UNFILED" ? activeFolderId : null;
            const data = await api.uploadImage(file, { folderId: targetFolderId });
            setUploadedImages((prev) => [
              {
                id: data.id,
                url: data.url,
                name: file.name || data.url.split("/").pop() || data.id,
                size: data.size,
                mimeType: data.mime_type,
                createdAt: data.created_at,
                folderId: data.folder_id || null,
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
    [addToast, activeFolderId]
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

  const formatBytes = (bytes?: number) => {
    if (!bytes) return "";
    const units = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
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

  const optimizeImageForAi = async (blob: Blob, maxDim = 1400): Promise<Blob> => {
    const bitmap = await createImageBitmap(blob);
    const { width, height } = bitmap;
    if (width <= maxDim && height <= maxDim) {
      bitmap.close();
      return blob;
    }
    const scale = Math.min(maxDim / width, maxDim / height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return blob;
    }
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return new Promise((resolve) => {
      canvas.toBlob((out) => resolve(out || blob), "image/png");
    });
  };

  const compositeOnWhiteBackground = async (transparentBlob: Blob): Promise<Blob> => {
    const bitmap = await createImageBitmap(transparentBlob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Failed to render white background"))),
        "image/jpeg",
        0.95
      );
    });
  };

  const handleRemoveBackground = async (
    imageId: string,
    imageName: string,
    imageUrl: string,
    mode: "transparent" | "white" = "transparent"
  ) => {
    if (!isPaidTier && aiQuota && !aiQuota.unlimited && (aiQuota.remaining ?? 0) <= 0) {
      setUpgradePrompt({
        title: "Daily Free AI Limit Reached (3/3)",
        desc: "Free accounts include 3 HD AI background removals per day. Upgrade to Pro (₹499/mo or $9/mo) for unlimited HD removals, folders, and 1-click CSV export.",
        plan: "PRO",
      });
      return;
    }

    setProcessingImageId(imageId);
    setProcessingStatus("Preparing image...");
    try {
      // 1. Fetch image directly from R2 CDN first (super fast), fallback to authenticated backend proxy
      let rawBlob: Blob;
      try {
        const directRes = await fetch(imageUrl, { mode: "cors" });
        if (!directRes.ok) throw new Error("Direct fetch failed");
        rawBlob = await directRes.blob();
      } catch {
        rawBlob = await api.fetchImageBlob(imageId);
      }

      // 2. Optimize huge 4K photos down to crisp 1400px HD for 4x faster browser AI
      const optimizedBlob = await optimizeImageForAi(rawBlob, 1400);

      // 3. Dynamically load fast quantized AI model (isnet_quint8 = ~40MB, cached after 1st run)
      setProcessingStatus("Loading fast AI...");
      const { removeBackground } = await import("@imgly/background-removal");

      const transparentBlob = await removeBackground(optimizedBlob, {
        model: "isnet_quint8",
        device: "cpu",
        rescale: true,
        output: {
          format: "image/png",
          quality: 0.9,
        },
        progress: (key: string, current: number, total: number) => {
          if (total > 0) {
            const pct = Math.min(99, Math.round((current / total) * 100));
            if (key.includes("fetch")) {
              setProcessingStatus(`Loading AI ${pct}%...`);
            } else {
              setProcessingStatus(`Removing BG ${pct}%...`);
            }
          }
        },
      });

      const baseName = imageName.replace(/\.[^.]+$/, "") || imageId;
      let finalBlob: Blob = transparentBlob;
      let finalFilename = `${baseName}_nobg.png`;
      let finalMime = "image/png";

      if (mode === "white") {
        setProcessingStatus("Applying White BG...");
        finalBlob = await compositeOnWhiteBackground(transparentBlob);
        finalFilename = `${baseName}_whitebg.jpg`;
        finalMime = "image/jpeg";
      }

      // 3. Upload directly to Cloudflare R2 & save in Supabase
      setProcessingStatus("Saving to Cloud...");
      const finalFile = new File([finalBlob], finalFilename, { type: finalMime });
      const targetFolderId =
        activeFolderId !== "ALL" && activeFolderId !== "UNFILED" ? activeFolderId : null;

      const data = await api.uploadImage(finalFile, {
        isBgRemoved: true,
        folderId: targetFolderId,
      });
      const newImg: UploadedImage = {
        id: data.id,
        url: data.url,
        name: finalFilename,
        size: data.size,
        mimeType: data.mime_type,
        createdAt: data.created_at,
        folderId: data.folder_id || null,
      };
      setUploadedImages((prev) => [newImg, ...prev]);
      setAiQuota((prev) =>
        prev && !prev.unlimited
          ? {
              ...prev,
              used_today: prev.used_today + 1,
              remaining: Math.max(0, (prev.remaining ?? 1) - 1),
            }
          : prev
      );
      addToast(
        "success",
        mode === "white"
          ? "Pure White BG product photo saved to cloud!"
          : "Background removed! Transparent PNG saved to cloud."
      );
    } catch (error: unknown) {
      console.error(error);
      const msg = error instanceof Error ? error.message : "Failed to remove background";
      addToast("error", msg);
    } finally {
      setProcessingImageId(null);
      setProcessingStatus("Removing BG...");
    }
  };

  const fetchSourceBlob = async (imageId: string, imageUrl: string): Promise<Blob> => {
    try {
      const directRes = await fetch(imageUrl, { mode: "cors" });
      if (!directRes.ok) throw new Error("Direct fetch failed");
      return await directRes.blob();
    } catch {
      return await api.fetchImageBlob(imageId);
    }
  };

  const handleCompressWebP = async (img: UploadedImage) => {
    setProcessingImageId(img.id);
    setProcessingStatus("Compressing to WebP...");
    try {
      const rawBlob = await fetchSourceBlob(img.id, img.url);
      const bitmap = await createImageBitmap(rawBlob);
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();

      const webpBlob: Blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("WebP compression failed"))),
          "image/webp",
          0.8
        );
      });

      const baseName = img.name.replace(/\.[^.]+$/, "") || img.id;
      const outName = `${baseName}_compressed.webp`;
      const outFile = new File([webpBlob], outName, { type: "image/webp" });

      setProcessingStatus("Saving compressed WebP...");
      const data = await api.uploadImage(outFile, { folderId: img.folderId || null });
      setUploadedImages((prev) => [
        {
          id: data.id,
          url: data.url,
          name: outName,
          size: data.size,
          mimeType: data.mime_type,
          createdAt: data.created_at,
          folderId: data.folder_id || null,
        },
        ...prev,
      ]);
      const savedPct =
        img.size && data.size < img.size
          ? ` (-${Math.round(((img.size - data.size) / img.size) * 100)}%)`
          : "";
      addToast("success", `Compressed WebP saved${savedPct}!`);
    } catch (err: unknown) {
      addToast("error", err instanceof Error ? err.message : "Compression failed.");
    } finally {
      setProcessingImageId(null);
      setProcessingStatus("Removing BG...");
    }
  };

  const handleMarketplaceResize = async (img: UploadedImage, targetW: number, targetH: number) => {
    setResizeTarget(null);
    setProcessingImageId(img.id);
    setProcessingStatus(`Resizing ${targetW}×${targetH}...`);
    try {
      const rawBlob = await fetchSourceBlob(img.id, img.url);
      const bitmap = await createImageBitmap(rawBlob);
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, targetW, targetH);
      const scale = Math.min(targetW / bitmap.width, targetH / bitmap.height);
      const drawW = bitmap.width * scale;
      const drawH = bitmap.height * scale;
      ctx.drawImage(bitmap, (targetW - drawW) / 2, (targetH - drawH) / 2, drawW, drawH);
      bitmap.close();

      const resizedBlob: Blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Resize failed"))),
          "image/jpeg",
          0.94
        );
      });

      const baseName = img.name.replace(/\.[^.]+$/, "") || img.id;
      const outName = `${baseName}_${targetW}x${targetH}.jpg`;
      const outFile = new File([resizedBlob], outName, { type: "image/jpeg" });

      setProcessingStatus("Saving resized photo...");
      const data = await api.uploadImage(outFile, { folderId: img.folderId || null });
      setUploadedImages((prev) => [
        {
          id: data.id,
          url: data.url,
          name: outName,
          size: data.size,
          mimeType: data.mime_type,
          createdAt: data.created_at,
          folderId: data.folder_id || null,
        },
        ...prev,
      ]);
      addToast("success", `Resized ${targetW}×${targetH} photo saved to cloud!`);
    } catch (err: unknown) {
      addToast("error", err instanceof Error ? err.message : "Resize failed.");
    } finally {
      setProcessingImageId(null);
      setProcessingStatus("Removing BG...");
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setCreatingFolder(true);
    try {
      const created = await api.createFolder(newFolderName.trim());
      setFolders((prev) => [created, ...prev]);
      setActiveFolderId(created.id);
      setNewFolderName("");
      setShowNewFolderInput(false);
      addToast("success", `Folder "${created.name}" created.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not create folder.";
      if (msg.toLowerCase().includes("upgrade") || msg.toLowerCase().includes("business")) {
        setUpgradePrompt({
          title: "Folder Limit Reached",
          desc: msg,
          plan: msg.toLowerCase().includes("business") ? "BUSINESS" : "PRO",
        });
      } else {
        addToast("error", msg);
      }
    } finally {
      setCreatingFolder(false);
    }
  };

  const handleDeleteFolder = async (folder: FolderRecord) => {
    if (!confirm(`Delete folder "${folder.name}"? Your images inside will stay safe in All Images.`)) {
      return;
    }
    try {
      await api.deleteFolder(folder.id);
      setFolders((prev) => prev.filter((f) => f.id !== folder.id));
      setUploadedImages((prev) =>
        prev.map((img) => (img.folderId === folder.id ? { ...img, folderId: null } : img))
      );
      if (activeFolderId === folder.id) setActiveFolderId("ALL");
      addToast("info", `Folder "${folder.name}" removed.`);
    } catch (err: unknown) {
      addToast("error", err instanceof Error ? err.message : "Failed to delete folder.");
    }
  };

  const handleMoveToFolder = async (img: UploadedImage, folderId: string | null) => {
    setMoveTarget(null);
    try {
      await api.moveImageToFolder(img.id, folderId);
      setUploadedImages((prev) =>
        prev.map((item) => (item.id === img.id ? { ...item, folderId } : item))
      );
      const targetName = folderId
        ? folders.find((f) => f.id === folderId)?.name || "folder"
        : "Unfiled";
      addToast("success", `Moved image to ${targetName}.`);
    } catch (err: unknown) {
      addToast("error", err instanceof Error ? err.message : "Could not move image.");
    }
  };

  const handleReplaceFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const target = replaceTarget;
    if (replaceInputRef.current) replaceInputRef.current.value = "";
    setReplaceTarget(null);
    if (!file || !target) return;

    setProcessingImageId(target.id);
    setProcessingStatus("Replacing image (keeping same URL)...");
    try {
      const updated = await api.replaceImage(target.id, file);
      setUploadedImages((prev) =>
        prev.map((item) =>
          item.id === target.id
            ? {
                ...item,
                size: updated.size,
                mimeType: updated.mime_type,
                version: Date.now(),
              }
            : item
        )
      );
      addToast("success", "Image replaced! Your existing live URL stayed identical.");
    } catch (err: unknown) {
      addToast("error", err instanceof Error ? err.message : "Failed to replace image.");
    } finally {
      setProcessingImageId(null);
      setProcessingStatus("Removing BG...");
    }
  };

  const handleExportCsv = () => {
    if (!isPaidTier) {
      setUpgradePrompt({
        title: "Unlock 1-Click Excel / CSV URL Export",
        desc: "Export all live direct image URLs (or any single folder) into an Amazon, Flipkart, Meesho & Shopify ready Excel CSV on Pro (₹499/mo or $9/mo).",
        plan: "PRO",
      });
      return;
    }
    if (filteredImages.length === 0) {
      addToast("info", "No images available to export.");
      return;
    }
    const origin = typeof window !== "undefined" ? window.location.origin : "https://getimageshare.com";
    const escapeCell = (val: string | number | undefined) => {
      const str = String(val ?? "");
      return `"${str.replace(/"/g, '""')}"`;
    };

    const headers = [
      "Image ID",
      "Filename",
      "Direct Image URL",
      "Share Page URL",
      "MIME Type",
      "Size (Bytes)",
      "Uploaded At",
    ];
    const rows = filteredImages.map((img) =>
      [
        escapeCell(img.id),
        escapeCell(img.name),
        escapeCell(img.url),
        escapeCell(`${origin}/v/${img.id}`),
        escapeCell(img.mimeType || ""),
        escapeCell(img.size ?? ""),
        escapeCell(img.createdAt || ""),
      ].join(",")
    );

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `imageshare-urls-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast("success", `Exported ${filteredImages.length} image URLs to CSV!`);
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
    if (activeFolderId === "UNFILED" && img.folderId) return false;
    if (activeFolderId !== "ALL" && activeFolderId !== "UNFILED" && img.folderId !== activeFolderId) {
      return false;
    }
    if (!gallerySearch.trim()) return true;
    const q = gallerySearch.toLowerCase();
    return img.name.toLowerCase().includes(q) || img.id.toLowerCase().includes(q);
  });

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <div className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between">
          <BrandLogo size="sm" showText />
          <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse" />
        </div>
        <div className="max-w-5xl w-full mx-auto p-4 sm:p-8 flex flex-col gap-6">
          <div className="h-12 w-72 bg-slate-200/70 rounded-xl animate-pulse" />
          <div className="h-44 w-full bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-52 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="flex flex-col min-h-screen sm:h-screen w-full overflow-x-hidden sm:overflow-hidden bg-slate-50 text-slate-900">
      {connectionError && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-3 text-red-800 text-xs sm:text-sm font-medium flex items-center justify-between gap-2 shrink-0 z-30">
          <div className="flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="text-red-600 shrink-0">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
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
          <Link href="/" className="shrink-0">
            <BrandLogo size="sm" showText />
          </Link>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            <Link href="/dashboard" className="px-4 py-2 rounded-md bg-blue-50 text-blue-700">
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
              className="px-4 py-2 rounded-md text-slate-600 hover:bg-slate-100 transition-colors flex items-center gap-1.5"
            >
              <span>Pricing</span>
              {userTier === "FREE" && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                  Upgrade
                </span>
              )}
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
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
                        <rect x="2" y="5" width="20" height="14" rx="2" />
                        <line x1="2" y1="10" x2="22" y2="10" />
                      </svg>
                      Plans &amp; Upgrade
                    </a>
                    <a
                      href="/"
                      className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 font-medium transition-colors flex items-center gap-2"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
                        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                        <polyline points="9 22 9 12 15 12 15 22" />
                      </svg>
                      View Landing Page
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
          <Link href="/dashboard" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white">
            Dashboard
          </Link>
          <Link href="/analytics" className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-200/60">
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

      {/* WORKSPACE AREA */}
      <div className="flex-1 flex sm:overflow-hidden relative">
        <section className="flex-1 p-4 sm:p-8 overflow-y-auto">
          <div className="max-w-5xl w-full mx-auto flex flex-col gap-6 sm:gap-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mb-1">
                  Hey {userName}, welcome to ImageShare
                </h1>
                <p className="text-sm text-slate-600">
                  Upload images, drag &amp; drop, or press{" "}
                  <kbd className="px-1.5 py-0.5 bg-slate-200 rounded text-[11px] font-mono">
                    Ctrl+V
                  </kbd>{" "}
                  to paste directly from clipboard.
                </p>
              </div>
              {userTier === "FREE" && (
                <a
                  href="/pricing"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold shadow-sm transition-all shrink-0"
                >
                  <span>Upgrade to Pro (₹499/mo)</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </a>
              )}
            </div>

            {/* Live Storage Bar + 90% Capacity Alert */}
            {(() => {
              const safeLimit = Math.max(storageLimit, 1);
              const pct = Math.min(100, Math.round((storageUsed / safeLimit) * 100));
              const isNearLimit = pct >= 90;
              const extraGb = Math.round(extraStorageBytes / (1024 * 1024 * 1024));
              return (
                <div className="flex flex-col gap-3">
                  {isNearLimit && (
                    <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="text-rose-600 shrink-0 mt-0.5">
                          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                          <line x1="12" y1="9" x2="12" y2="13" />
                          <line x1="12" y1="17" x2="12.01" y2="17" />
                        </svg>
                        <div>
                          <p className="text-xs sm:text-sm font-bold text-rose-900">
                            Storage almost full ({pct}% used)
                          </p>
                          <p className="text-xs text-rose-700 mt-0.5">
                            You&apos;ve used {formatBytes(storageUsed) || "0 B"} of{" "}
                            {formatBytes(safeLimit)}.{" "}
                            {isPaidTier
                              ? "Add +1 GB / +5 GB extra storage or upgrade your plan so new uploads never pause."
                              : "Upgrade to Pro (1 GB, ₹499/mo) or Business (5 GB) so new uploads never pause."}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {isPaidTier ? (
                          <Link
                            href="/pricing#storage-addons"
                            className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
                          >
                            + Add Storage
                          </Link>
                        ) : (
                          <Link
                            href="/pricing"
                            className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
                          >
                            Upgrade to Pro
                          </Link>
                        )}
                        {isPaidTier && userTier !== "BUSINESS" && (
                          <Link
                            href="/pricing"
                            className="px-3.5 py-2 rounded-lg bg-white border border-rose-200 hover:bg-rose-100/60 text-rose-800 text-xs font-semibold transition-colors"
                          >
                            Upgrade to Business
                          </Link>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-3.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-slate-700">Cloud Storage</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 uppercase">
                            {userTier}
                          </span>
                          {extraGb > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                              +{extraGb} GB Add-On
                            </span>
                          )}
                        </div>
                        <span
                          className={`font-mono font-semibold ${
                            isNearLimit ? "text-rose-600" : "text-slate-600"
                          }`}
                        >
                          {formatBytes(storageUsed) || "0 B"} / {formatBytes(safeLimit)} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isNearLimit ? "bg-rose-600" : "bg-blue-600"
                          }`}
                          style={{ width: `${Math.max(pct, storageUsed > 0 ? 2 : 0)}%` }}
                        />
                      </div>
                    </div>
                    <Link
                      href={isPaidTier ? "/pricing#storage-addons" : "/pricing"}
                      className="px-3.5 py-2 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 text-slate-700 hover:text-blue-700 text-xs font-semibold transition-colors text-center shrink-0"
                    >
                      {isPaidTier ? "+ Add Extra Storage" : "Upgrade Plan"}
                    </Link>
                  </div>
                </div>
              );
            })()}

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

            {/* Hidden input for Pro Replace Image (Keep Same URL) */}
            <input
              type="file"
              ref={replaceInputRef}
              onChange={handleReplaceFileSelected}
              className="hidden"
              accept="image/jpeg, image/png, image/webp, image/gif"
            />

            {/* Gallery Area */}
            <div className="saas-panel p-5 sm:p-6 bg-white border border-slate-200 shadow-sm rounded-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-base sm:text-lg font-semibold text-slate-800">
                    Media Collections{" "}
                    <span className="text-xs font-medium text-slate-400 ml-1">
                      ({filteredImages.length})
                    </span>
                  </h2>
                  {!isPaidTier && aiQuota && !aiQuota.unlimited && (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                      AI BG Today: {aiQuota.remaining ?? 0}/{aiQuota.daily_limit ?? 3} left
                    </span>
                  )}
                </div>
                {uploadedImages.length > 0 && (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                    <input
                      type="text"
                      value={gallerySearch}
                      onChange={(e) => setGallerySearch(e.target.value)}
                      placeholder="Search by filename or ID..."
                      className="w-full sm:w-56 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                      title="Export live image URLs for Excel, Amazon, Flipkart & Meesho"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      <span>Export CSV</span>
                      {!isPaidTier && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-500/30 text-blue-200 uppercase">
                          PRO
                        </span>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Folders / Collections Bar */}
              <div className="flex flex-wrap items-center gap-2 mb-5 pb-4 border-b border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveFolderId("ALL")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    activeFolderId === "ALL"
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                  }`}
                >
                  All Images ({uploadedImages.length})
                </button>
                {folders.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveFolderId("UNFILED")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      activeFolderId === "UNFILED"
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                    }`}
                  >
                    Unfiled ({uploadedImages.filter((i) => !i.folderId).length})
                  </button>
                )}
                {folders.map((folder) => {
                  const count = uploadedImages.filter((i) => i.folderId === folder.id).length;
                  return (
                    <div
                      key={folder.id}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        activeFolderId === folder.id
                          ? "bg-blue-600 text-white"
                          : "bg-blue-50 text-blue-700 hover:bg-blue-100"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveFolderId(folder.id)}
                        className="cursor-pointer flex items-center gap-1.5"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                        </svg>
                        <span>
                          {folder.name} ({count})
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteFolder(folder)}
                        title="Delete folder"
                        className="opacity-70 hover:opacity-100 cursor-pointer ml-0.5"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}

                {showNewFolderInput ? (
                  <form onSubmit={handleCreateFolder} className="inline-flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      placeholder="Folder name (e.g. Shoes)"
                      maxLength={50}
                      autoFocus
                      className="bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs text-slate-800 outline-none focus:border-blue-500 w-44"
                    />
                    <button
                      type="submit"
                      disabled={creatingFolder}
                      className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {creatingFolder ? "..." : "Create"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowNewFolderInput(false);
                        setNewFolderName("");
                      }}
                      className="px-2 py-1 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isPaidTier) {
                        setUpgradePrompt({
                          title: "Organize Catalogs With Folders",
                          desc: "Group product images into collections (e.g. Shoes, Kurtis, Shopify-New) and export CSV per folder. Up to 5 folders on Pro (₹499/mo) and unlimited on Business.",
                          plan: "PRO",
                        });
                        return;
                      }
                      setShowNewFolderInput(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-slate-300 hover:border-blue-400 text-slate-600 hover:text-blue-600 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span>+ New Folder</span>
                    {!isPaidTier && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 uppercase">
                        PRO
                      </span>
                    )}
                  </button>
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
                      className={`border border-slate-200 rounded-xl p-3 flex flex-col gap-3 group bg-white shadow-sm hover:shadow-md transition-shadow relative ${
                        activeMenuId === img.id ? "z-30" : "z-0"
                      }`}
                    >
                      <div className="relative">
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
                            src={img.version ? `${img.url}?v=${img.version}` : img.url}
                            loading="lazy"
                            decoding="async"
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
                        </div>

                        {/* Floating 3-Dots Menu OUTSIDE overflow-hidden so all 5 options (including Delete) never clip */}
                        <div className="absolute top-2 right-2 z-20">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenuId(activeMenuId === img.id ? null : img.id);
                            }}
                            className="w-8 h-8 rounded-lg bg-white/95 backdrop-blur-sm shadow-md border border-slate-200/80 flex items-center justify-center text-slate-700 hover:text-slate-900 transition-all cursor-pointer hover:scale-105"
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
                              className="absolute right-0 mt-1.5 w-48 bg-white border border-slate-200 rounded-xl shadow-xl py-1 z-40"
                            >
                              <button
                                onClick={() => {
                                  setSelectedImage(img);
                                  setActiveMenuId(null);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer font-medium"
                              >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" className="shrink-0">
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
                                className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer font-medium border-t border-slate-100"
                              >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" className="shrink-0">
                                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                  <polyline points="15 3 21 3 21 9" />
                                  <line x1="10" y1="14" x2="21" y2="3" />
                                </svg>
                                Open Share Page
                              </a>
                              <button
                                onClick={() => {
                                  handleRemoveBackground(img.id, img.name, img.url, "transparent");
                                  setActiveMenuId(null);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer font-medium border-t border-slate-100"
                              >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="text-blue-600 shrink-0">
                                  <circle cx="6" cy="6" r="3" />
                                  <circle cx="6" cy="18" r="3" />
                                  <line x1="20" y1="4" x2="8.12" y2="15.88" />
                                  <line x1="14.47" y1="14.48" x2="20" y2="20" />
                                  <line x1="8.12" y1="8.12" x2="12" y2="12" />
                                </svg>
                                Remove BG (PNG)
                              </button>
                              <button
                                onClick={() => {
                                  handleRemoveBackground(img.id, img.name, img.url, "white");
                                  setActiveMenuId(null);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer font-medium border-t border-slate-100"
                              >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" className="text-emerald-600 shrink-0">
                                  <rect x="3" y="3" width="18" height="18" rx="3" />
                                </svg>
                                White BG (E-Com)
                              </button>
                              <button
                                onClick={() => {
                                  setResizeTarget(img);
                                  setActiveMenuId(null);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer font-medium border-t border-slate-100"
                              >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="text-slate-600 shrink-0">
                                  <polyline points="15 3 21 3 21 9" />
                                  <polyline points="9 21 3 21 3 15" />
                                  <line x1="21" y1="3" x2="14" y2="10" />
                                  <line x1="3" y1="21" x2="10" y2="14" />
                                </svg>
                                Resize (Marketplace)
                              </button>
                              <button
                                onClick={() => {
                                  handleCompressWebP(img);
                                  setActiveMenuId(null);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-2 cursor-pointer font-medium border-t border-slate-100"
                              >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="text-slate-600 shrink-0">
                                  <polyline points="4 14 10 14 10 20" />
                                  <polyline points="20 10 14 10 14 4" />
                                  <line x1="14" y1="10" x2="21" y2="3" />
                                  <line x1="3" y1="21" x2="10" y2="14" />
                                </svg>
                                Compress (WebP)
                              </button>
                              <button
                                onClick={() => {
                                  setActiveMenuId(null);
                                  if (!isPaidTier) {
                                    setUpgradePrompt({
                                      title: "Organize Into Folders (Pro)",
                                      desc: "Move images into collections and export clean per-folder CSV sheets on Pro (₹499/mo).",
                                      plan: "PRO",
                                    });
                                    return;
                                  }
                                  setMoveTarget(img);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-between gap-2 cursor-pointer font-medium border-t border-slate-100"
                              >
                                <span className="flex items-center gap-2">
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="text-slate-600 shrink-0">
                                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                                  </svg>
                                  Move to Folder
                                </span>
                                {!isPaidTier && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">PRO</span>
                                )}
                              </button>
                              <button
                                onClick={() => {
                                  setActiveMenuId(null);
                                  if (!isPaidTier) {
                                    setUpgradePrompt({
                                      title: "Replace Image Without Changing URL (Pro)",
                                      desc: "Update any product photo while keeping your exact live Amazon, Shopify, or website URL unchanged — available on Pro (₹499/mo).",
                                      plan: "PRO",
                                    });
                                    return;
                                  }
                                  setReplaceTarget(img);
                                  setTimeout(() => replaceInputRef.current?.click(), 10);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-between gap-2 cursor-pointer font-medium border-t border-slate-100"
                              >
                                <span className="flex items-center gap-2">
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="text-slate-600 shrink-0">
                                    <polyline points="23 4 23 10 17 10" />
                                    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                                  </svg>
                                  Replace (Same URL)
                                </span>
                                {!isPaidTier && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">PRO</span>
                                )}
                              </button>
                              <button
                                onClick={() => {
                                  handleDelete(img.id);
                                  setActiveMenuId(null);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2 cursor-pointer font-semibold border-t border-slate-100"
                              >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" className="shrink-0">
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
                          <div className="relative w-9 h-9 flex items-center justify-center">
                            <div className="absolute w-full h-full rounded-full border-3 border-slate-400/30" />
                            <div className="absolute w-full h-full rounded-full border-3 border-t-blue-500 border-r-transparent border-b-transparent border-l-transparent animate-spin" />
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

      {/* Marketplace Resize Modal */}
      {resizeTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setResizeTarget(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Marketplace Resize</h3>
              <button
                type="button"
                onClick={() => setResizeTarget(null)}
                className="text-slate-400 hover:text-slate-700 text-lg cursor-pointer"
              >
                ×
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Fits <strong className="text-slate-700">{resizeTarget.name}</strong> into exact
              square marketplace dimensions with pure white padding (zero cropping).
            </p>
            <div className="flex flex-col gap-2">
              {DASHBOARD_RESIZE_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => handleMarketplaceResize(resizeTarget, p.w, p.h)}
                  className="w-full text-left px-4 py-2.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 text-xs font-semibold text-slate-800 flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span>{p.label}</span>
                  <span className="text-blue-600">Apply →</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Move to Folder Modal */}
      {moveTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setMoveTarget(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Move to Folder</h3>
              <button
                type="button"
                onClick={() => setMoveTarget(null)}
                className="text-slate-400 hover:text-slate-700 text-lg cursor-pointer"
              >
                ×
              </button>
            </div>
            {folders.length === 0 ? (
              <p className="text-xs text-slate-500">
                Create a folder first using the <strong>+ New Folder</strong> button above your gallery.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => handleMoveToFolder(moveTarget, null)}
                  className="w-full text-left px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Unfiled (No Folder)
                </button>
                {folders.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleMoveToFolder(moveTarget, f.id)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                      moveTarget.folderId === f.id
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-slate-200 hover:bg-slate-50 text-slate-800"
                    }`}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pro / Business Upgrade Prompt Modal */}
      {upgradePrompt && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setUpgradePrompt(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
                {upgradePrompt.plan} Feature
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-2.5">{upgradePrompt.title}</h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                {upgradePrompt.desc}
              </p>
            </div>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setUpgradePrompt(null)}
                className="flex-1 btn-secondary py-2.5 text-xs sm:text-sm cursor-pointer"
              >
                Maybe Later
              </button>
              <Link
                href="/pricing"
                className="flex-1 btn-primary py-2.5 text-xs sm:text-sm text-center"
              >
                View {upgradePrompt.plan} Plan →
              </Link>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </main>
  );
}
