"use client";
import React, { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { startGoogleAuth } from "@/lib/googleAuth";
import {
  clearPendingStudioAsset,
  loadPendingStudioAsset,
  savePendingStudioAsset,
  setPostAuthRedirect,
} from "@/lib/pendingAsset";

export type StudioMode = "remove-bg" | "white-bg" | "compress" | "resize";

type LiveToolStudioProps = {
  defaultMode?: StudioMode;
  compact?: boolean;
};

const MODES: { id: StudioMode; label: string; shortDesc: string }[] = [
  { id: "remove-bg", label: "Remove BG (PNG)", shortDesc: "Transparent HD cutout" },
  { id: "white-bg", label: "White BG (E-Com)", shortDesc: "Pure #FFFFFF studio" },
  { id: "compress", label: "Compress / WebP", shortDesc: "Shrink file size fast" },
  { id: "resize", label: "Marketplace Resize", shortDesc: "Amazon / Flipkart / Meesho" },
];

const RESIZE_PRESETS = [
  { label: "Amazon (2000×2000)", w: 2000, h: 2000 },
  { label: "Shopify (2048×2048)", w: 2048, h: 2048 },
  { label: "Flipkart (1500×1500)", w: 1500, h: 1500 },
  { label: "Meesho (1000×1000)", w: 1000, h: 1000 },
  { label: "Instagram (1080×1080)", w: 1080, h: 1080 },
];

function formatBytes(bytes: number): string {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), 2);
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

async function resizeBlobMaxDim(blob: Blob, maxDim = 1400): Promise<Blob> {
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
    canvas.toBlob((out) => resolve(out || blob), "image/jpeg", 0.92);
  });
}

async function compositeOnPureWhite(transparentBlob: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(transparentBlob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return transparentBlob;
  }
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return new Promise((resolve) => {
    canvas.toBlob((out) => resolve(out || transparentBlob), "image/jpeg", 0.95);
  });
}

async function compressImageBlob(
  file: Blob,
  format: "image/webp" | "image/jpeg" | "image/png",
  quality: number
): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }
  if (format === "image/jpeg") {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return new Promise((resolve) => {
    canvas.toBlob((out) => resolve(out || file), format, quality);
  });
}

async function resizeCanvasFit(
  file: Blob,
  targetW: number,
  targetH: number,
  fillWhite: boolean
): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(64, Math.min(4000, targetW));
  canvas.height = Math.max(64, Math.min(4000, targetH));
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }
  if (fillWhite) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  const scale = Math.min(canvas.width / bitmap.width, canvas.height / bitmap.height);
  const drawW = bitmap.width * scale;
  const drawH = bitmap.height * scale;
  const offsetX = (canvas.width - drawW) / 2;
  const offsetY = (canvas.height - drawH) / 2;
  ctx.drawImage(bitmap, offsetX, offsetY, drawW, drawH);
  bitmap.close();
  return new Promise((resolve) => {
    canvas.toBlob(
      (out) => resolve(out || file),
      fillWhite ? "image/jpeg" : "image/png",
      0.94
    );
  });
}

export default function LiveToolStudio({
  defaultMode = "remove-bg",
  compact = false,
}: LiveToolStudioProps) {
  const [mode, setMode] = useState<StudioMode>(defaultMode);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalPreviewUrl, setOriginalPreviewUrl] = useState<string | null>(null);
  const [originalSize, setOriginalSize] = useState<number>(0);

  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null);
  const [processedPreviewUrl, setProcessedPreviewUrl] = useState<string | null>(null);
  const [processedFilename, setProcessedFilename] = useState<string>("imageshare-result.png");
  const [processedSize, setProcessedSize] = useState<number>(0);

  const [viewMode, setViewMode] = useState<"after" | "before">("after");
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusLabel, setStatusLabel] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Compress & Resize controls
  const [compressQuality, setCompressQuality] = useState<number>(78);
  const [compressFormat, setCompressFormat] = useState<"image/webp" | "image/jpeg">("image/webp");
  const [resizeWidth, setResizeWidth] = useState<number>(2000);
  const [resizeHeight, setResizeHeight] = useState<number>(2000);
  const [resizeWhitePad, setResizeWhitePad] = useState<boolean>(true);

  // Auth Gate Modal + Share URL result
  const [authModalAction, setAuthModalAction] = useState<"download" | "share" | null>(null);
  const [googleAuthBusy, setGoogleAuthBusy] = useState(false);
  const [isUploadingShare, setIsUploadingShare] = useState(false);
  const [hostedUrl, setHostedUrl] = useState<string | null>(null);
  const [copiedHosted, setCopiedHosted] = useState(false);
  const [restoredBanner, setRestoredBanner] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    setIsLoggedIn(Boolean(token));

    // If user just signed in to unlock a pending studio result, restore it seamlessly!
    if (token) {
      loadPendingStudioAsset().then((pending) => {
        if (!pending) return;
        const url = URL.createObjectURL(pending.blob);
        setProcessedBlob(pending.blob);
        setProcessedPreviewUrl(url);
        setProcessedFilename(pending.filename);
        setProcessedSize(pending.processedSize);
        setOriginalSize(pending.originalSize);
        if (
          pending.toolMode === "remove-bg" ||
          pending.toolMode === "white-bg" ||
          pending.toolMode === "compress" ||
          pending.toolMode === "resize"
        ) {
          setMode(pending.toolMode);
        }
        setViewMode("after");
        setRestoredBanner(true);
        clearPendingStudioAsset();
      });
    }
  }, []);

  const runProcessing = async (
    fileToProcess: File,
    targetMode: StudioMode,
    opts?: {
      quality?: number;
      format?: "image/webp" | "image/jpeg";
      w?: number;
      h?: number;
      whitePad?: boolean;
    }
  ) => {
    setErrorMsg(null);
    setHostedUrl(null);
    setRestoredBanner(false);
    setIsProcessing(true);

    const baseName = fileToProcess.name.replace(/\.[^/.]+$/, "") || "image";

    try {
      let outBlob: Blob;
      let outName: string;

      if (targetMode === "remove-bg" || targetMode === "white-bg") {
        setStatusLabel("Optimizing image...");
        const prepped = await resizeBlobMaxDim(fileToProcess, 1400);
        setStatusLabel("Running browser AI model (first run downloads once)...");
        const { removeBackground } = await import("@imgly/background-removal");
        const transparentBlob = await removeBackground(prepped, {
          model: "isnet_quint8",
          output: { format: "image/png", quality: 0.9 },
        });
        if (targetMode === "white-bg") {
          setStatusLabel("Compositing pure #FFFFFF background...");
          outBlob = await compositeOnPureWhite(transparentBlob);
          outName = `${baseName}_white_bg.jpg`;
        } else {
          outBlob = transparentBlob;
          outName = `${baseName}_nobg.png`;
        }
      } else if (targetMode === "compress") {
        const fmt = opts?.format || compressFormat;
        const qual = (opts?.quality ?? compressQuality) / 100;
        setStatusLabel("Compressing image in browser...");
        outBlob = await compressImageBlob(fileToProcess, fmt, qual);
        outName = `${baseName}_compressed.${fmt === "image/webp" ? "webp" : "jpg"}`;
      } else {
        const w = opts?.w ?? resizeWidth;
        const h = opts?.h ?? resizeHeight;
        const pad = opts?.whitePad ?? resizeWhitePad;
        setStatusLabel(`Resizing to ${w}×${h}...`);
        outBlob = await resizeCanvasFit(fileToProcess, w, h, pad);
        outName = `${baseName}_${w}x${h}.${pad ? "jpg" : "png"}`;
      }

      if (processedPreviewUrl) URL.revokeObjectURL(processedPreviewUrl);
      const nextUrl = URL.createObjectURL(outBlob);
      setProcessedBlob(outBlob);
      setProcessedPreviewUrl(nextUrl);
      setProcessedFilename(outName);
      setProcessedSize(outBlob.size);
      setViewMode("after");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Could not process image. Please try another photo.";
      setErrorMsg(msg);
    } finally {
      setIsProcessing(false);
      setStatusLabel("");
    }
  };

  const handleSelectFile = async (file: File) => {
    const valid = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!valid.includes(file.type)) {
      setErrorMsg("Please choose a JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setErrorMsg("Image is larger than 25 MB. Please try a smaller file.");
      return;
    }

    if (originalPreviewUrl) URL.revokeObjectURL(originalPreviewUrl);
    setOriginalFile(file);
    setOriginalPreviewUrl(URL.createObjectURL(file));
    setOriginalSize(file.size);
    await runProcessing(file, mode);
  };

  const handleModeSwitch = async (nextMode: StudioMode) => {
    setMode(nextMode);
    if (originalFile && !isProcessing) {
      await runProcessing(originalFile, nextMode);
    }
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const openLoginGate = async (action: "download" | "share") => {
    if (processedBlob) {
      await savePendingStudioAsset({
        blob: processedBlob,
        filename: processedFilename,
        mimeType: processedBlob.type || "image/png",
        toolMode: mode,
        originalSize,
        processedSize,
      });
    }
    if (typeof window !== "undefined") {
      setPostAuthRedirect(`${window.location.pathname}#live-studio`);
    }
    setAuthModalAction(action);
  };

  const handleDownloadClick = async () => {
    if (!processedBlob) return;
    if (!isLoggedIn) {
      await openLoginGate("download");
      return;
    }
    triggerDownload(processedBlob, processedFilename);
  };

  const handleSaveAndShareClick = async () => {
    if (!processedBlob) return;
    if (!isLoggedIn) {
      await openLoginGate("share");
      return;
    }

    setIsUploadingShare(true);
    setErrorMsg(null);
    try {
      const file = new File([processedBlob], processedFilename, {
        type: processedBlob.type || "image/png",
      });
      const uploaded = await api.uploadImage(file, {
        isBgRemoved: mode === "remove-bg" || mode === "white-bg",
      });
      setHostedUrl(uploaded.url);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save image to cloud.";
      setErrorMsg(msg);
    } finally {
      setIsUploadingShare(false);
    }
  };

  const handleModalGoogleAuth = async () => {
    setGoogleAuthBusy(true);
    try {
      await startGoogleAuth();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Google sign-in failed.");
      setGoogleAuthBusy(false);
    }
  };

  const savingsPct =
    originalSize > 0 && processedSize > 0
      ? Math.round(((originalSize - processedSize) / originalSize) * 100)
      : null;

  return (
    <div id="live-studio" className="w-full">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-lg shadow-slate-200/50 overflow-hidden">
        {/* Tool Mode Switcher Bar */}
        <div className="bg-slate-50 border-b border-slate-200 px-3 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                disabled={isProcessing}
                onClick={() => handleModeSwitch(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                  mode === m.id
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-medium text-slate-500 hidden sm:inline">
            Runs privately in your browser • Free to try
          </span>
        </div>

        {/* Mode-Specific Controls (Compress or Resize) */}
        {mode === "compress" && (
          <div className="px-4 sm:px-6 py-3 bg-blue-50/40 border-b border-slate-200/80 flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700">Format:</span>
              <select
                value={compressFormat}
                onChange={(e) => {
                  const fmt = e.target.value as "image/webp" | "image/jpeg";
                  setCompressFormat(fmt);
                  if (originalFile) runProcessing(originalFile, "compress", { format: fmt });
                }}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-800 outline-none"
              >
                <option value="image/webp">WebP (Smallest)</option>
                <option value="image/jpeg">JPEG (Universal)</option>
              </select>
            </div>
            <div className="flex items-center gap-2.5 flex-1 min-w-[180px] max-w-xs">
              <span className="font-semibold text-slate-700 shrink-0">
                Quality: {compressQuality}%
              </span>
              <input
                type="range"
                min={35}
                max={95}
                value={compressQuality}
                onChange={(e) => setCompressQuality(Number(e.target.value))}
                onMouseUp={() => {
                  if (originalFile) runProcessing(originalFile, "compress", { quality: compressQuality });
                }}
                onTouchEnd={() => {
                  if (originalFile) runProcessing(originalFile, "compress", { quality: compressQuality });
                }}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </div>
          </div>
        )}

        {mode === "resize" && (
          <div className="px-4 sm:px-6 py-3 bg-blue-50/40 border-b border-slate-200/80 flex flex-wrap items-center gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {RESIZE_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setResizeWidth(p.w);
                    setResizeHeight(p.h);
                    if (originalFile) runProcessing(originalFile, "resize", { w: p.w, h: p.h });
                  }}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                    resizeWidth === p.w && resizeHeight === p.h
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                value={resizeWidth}
                onChange={(e) => setResizeWidth(Number(e.target.value) || 1000)}
                className="w-16 bg-white border border-slate-200 rounded px-2 py-1 text-xs font-mono text-slate-800"
                min={64}
                max={4000}
              />
              <span className="text-slate-400">×</span>
              <input
                type="number"
                value={resizeHeight}
                onChange={(e) => setResizeHeight(Number(e.target.value) || 1000)}
                className="w-16 bg-white border border-slate-200 rounded px-2 py-1 text-xs font-mono text-slate-800"
                min={64}
                max={4000}
              />
              <label className="flex items-center gap-1 text-[11px] text-slate-600 ml-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={resizeWhitePad}
                  onChange={(e) => {
                    setResizeWhitePad(e.target.checked);
                    if (originalFile) {
                      runProcessing(originalFile, "resize", { whitePad: e.target.checked });
                    }
                  }}
                />
                White BG
              </label>
              {originalFile && (
                <button
                  type="button"
                  onClick={() => runProcessing(originalFile, "resize")}
                  className="px-2.5 py-1 rounded bg-slate-900 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Apply
                </button>
              )}
            </div>
          </div>
        )}

        {/* Main Interactive Body */}
        <div className={compact ? "p-4 sm:p-6" : "p-5 sm:p-8"}>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleSelectFile(f);
            }}
          />

          {restoredBanner && processedPreviewUrl && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center justify-between gap-2">
              <span>Signed in! Your processed HD image is unlocked — download or get a direct URL below.</span>
              <button
                type="button"
                onClick={() => setRestoredBanner(false)}
                className="text-emerald-700 font-bold cursor-pointer"
              >
                ×
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {!processedPreviewUrl && !isProcessing ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleSelectFile(f);
              }}
              onClick={() => inputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-3 ${
                isDragging
                  ? "border-blue-500 bg-blue-50/70"
                  : "border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-blue-50/30"
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 shadow-xs text-blue-600 flex items-center justify-center">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <div>
                <p className="text-sm sm:text-base font-bold text-slate-900">
                  Drop an image here or click to try live
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Supports JPG, PNG, WEBP up to 25 MB • Instant preview with zero signup required
                </p>
              </div>
              <span className="mt-1 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors">
                Select Photo to Test Free
              </span>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {/* Preview Viewport */}
              <div
                onContextMenu={(e) => {
                  if (!isLoggedIn) e.preventDefault();
                }}
                className="relative w-full h-72 sm:h-96 rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center select-none"
                style={{
                  backgroundImage:
                    mode === "remove-bg" && viewMode === "after"
                      ? "linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)"
                      : undefined,
                  backgroundSize: "18px 18px",
                  backgroundPosition: "0 0, 0 9px, 9px -9px, -9px 0px",
                  backgroundColor: mode === "white-bg" && viewMode === "after" ? "#ffffff" : "#f8fafc",
                }}
              >
                {isProcessing ? (
                  <div className="flex flex-col items-center gap-3 p-6 text-center">
                    <div className="w-10 h-10 rounded-full border-3 border-slate-200 border-t-blue-600 animate-spin" />
                    <p className="text-sm font-semibold text-slate-800">{statusLabel || "Processing..."}</p>
                    <p className="text-xs text-slate-500">100% browser-side — your photo stays private</p>
                  </div>
                ) : (
                  <>
                    <img
                      src={viewMode === "before" && originalPreviewUrl ? originalPreviewUrl : processedPreviewUrl || ""}
                      alt="Processed preview"
                      draggable={false}
                      className="max-w-full max-h-full object-contain pointer-events-none select-none"
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 text-white text-[11px] font-semibold backdrop-blur-xs">
                        {viewMode === "before" ? "Original" : "Processed HD"}
                      </span>
                      {processedSize > 0 && viewMode === "after" && (
                        <span className="px-2.5 py-1 rounded-lg bg-white/95 border border-slate-200 text-slate-700 text-[11px] font-mono">
                          {formatBytes(processedSize)}
                          {savingsPct !== null && savingsPct > 0 ? ` (-${savingsPct}%)` : ""}
                        </span>
                      )}
                    </div>
                    {originalPreviewUrl && (
                      <div className="absolute top-3 right-3 inline-flex rounded-lg bg-white/95 border border-slate-200 p-0.5 shadow-xs">
                        <button
                          type="button"
                          onClick={() => setViewMode("after")}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                            viewMode === "after" ? "bg-slate-900 text-white" : "text-slate-600"
                          }`}
                        >
                          After
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMode("before")}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                            viewMode === "before" ? "bg-slate-900 text-white" : "text-slate-600"
                          }`}
                        >
                          Before
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Action Buttons Bar (Auth-Gated Download & Direct Share Link) */}
              {!isProcessing && processedBlob && (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
                    >
                      Try Another Photo
                    </button>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleDownloadClick}
                        className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors flex items-center justify-center gap-2"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                        <span>{isLoggedIn ? "Download HD Image" : "Sign In Free to Download HD"}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isUploadingShare}
                        onClick={handleSaveAndShareClick}
                        className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                        </svg>
                        <span>
                          {isUploadingShare
                            ? "Generating Live URL..."
                            : isLoggedIn
                            ? "Save & Get Direct URL"
                            : "Get Direct Share URL"}
                        </span>
                      </button>
                    </div>
                  </div>

                  {hostedUrl && (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={hostedUrl}
                        className="flex-1 min-w-0 bg-white border border-emerald-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-800 outline-none"
                      />
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(hostedUrl);
                            setCopiedHosted(true);
                            setTimeout(() => setCopiedHosted(false), 1800);
                          }}
                          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          {copiedHosted ? "Copied" : "Copy Direct URL"}
                        </button>
                        <a
                          href="/dashboard"
                          className="px-3 py-2 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
                        >
                          Open Gallery
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Sign-In Gate Modal (Shown when guest clicks Download or Get Direct URL) */}
      {authModalAction && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setAuthModalAction(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 sm:p-7 flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
                  Free Account Required
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-2.5">
                  {authModalAction === "download"
                    ? "Sign in free to download HD image"
                    : "Sign in free to generate a permanent URL"}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                  Your processed image is saved safely — sign in takes 5 seconds and immediately
                  unlocks full-resolution watermark-free downloads &amp; 100 MB cloud hosting.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalAction(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                disabled={googleAuthBusy}
                onClick={handleModalGoogleAuth}
                className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-semibold text-sm py-3 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
              >
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                {googleAuthBusy ? "Redirecting to Google..." : "Continue with Google (Fastest)"}
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href="/signup"
                  className="text-center py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors"
                >
                  Sign Up Free
                </a>
                <a
                  href="/login"
                  className="text-center py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold transition-colors"
                >
                  Log In
                </a>
              </div>
            </div>

            <p className="text-[11px] text-center text-slate-400">
              Free forever plan • Zero watermarks • No credit card required
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
