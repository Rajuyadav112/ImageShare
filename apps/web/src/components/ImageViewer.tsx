"use client";
import React, { useState } from "react";

type ImageViewerProps = {
  imageId?: string;
  imageUrl: string;
  imageName?: string;
  onClose: () => void;
  onCopied?: (label: string) => void;
};

export default function ImageViewer({
  imageId,
  imageUrl,
  imageName = "image",
  onClose,
  onCopied,
}: ImageViewerProps) {
  const [activeTab, setActiveTab] = useState<"direct" | "viewer" | "markdown" | "html" | "bbcode">("direct");

  const viewerUrl =
    typeof window !== "undefined" && imageId
      ? `${window.location.origin}/v/${imageId}`
      : imageUrl;

  const snippetMap = {
    direct: imageUrl,
    viewer: viewerUrl,
    markdown: `![${imageName}](${imageUrl})`,
    html: `<img src="${imageUrl}" alt="${imageName}" />`,
    bbcode: `[img]${imageUrl}[/img]`,
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(snippetMap[activeTab]);
    onCopied?.(activeTab.toUpperCase());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 truncate">{imageName}</h3>
            {imageId && <p className="text-[11px] text-slate-500 font-mono">ID: {imageId}</p>}
          </div>
          <div className="flex items-center gap-2">
            <a
              href={imageUrl}
              download={imageName}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors"
            >
              Download
            </a>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* Image Preview with subtle checkerboard for transparent PNGs */}
        <div
          className="flex-1 flex items-center justify-center p-6 overflow-auto min-h-[260px]"
          style={{
            backgroundImage:
              "linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)",
            backgroundSize: "20px 20px",
            backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
          }}
        >
          <img
            src={imageUrl}
            alt={imageName}
            className="max-w-full max-h-[58vh] object-contain rounded-lg shadow-md"
          />
        </div>

        {/* Share & Embed Tabs */}
        <div className="p-4 border-t border-slate-200 bg-white flex flex-col gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { key: "direct" as const, label: "Direct URL" },
                ...(imageId ? [{ key: "viewer" as const, label: "Share Page" }] : []),
                { key: "markdown" as const, label: "Markdown" },
                { key: "html" as const, label: "HTML Embed" },
                { key: "bbcode" as const, label: "BBCode" },
              ]
            ).map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${activeTab === tab.key
                  ? "bg-blue-50 text-blue-700 border border-blue-200"
                  : "text-slate-600 hover:bg-slate-100 border border-transparent"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={snippetMap[activeTab]}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-700 outline-none"
            />
            <button
              onClick={handleCopy}
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              Copy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
