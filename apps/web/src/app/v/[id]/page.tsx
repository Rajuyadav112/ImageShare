"use client";
import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";

type PublicImage = {
  id: string;
  url: string;
  mime_type: string;
  size: number;
  created_at: string;
};

export default function PublicImageViewerPage() {
  const params = useParams();
  const imageId = typeof params?.id === "string" ? params.id : "";

  const [image, setImage] = useState<PublicImage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!imageId) return;
    api
      .getPublicImage(imageId)
      .then((data) => {
        setImage(data);
        setError(null);
      })
      .catch((err) => {
        setError(err.message || "Image not found or deleted.");
      })
      .finally(() => setLoading(false));
  }, [imageId]);

  const formatBytes = (bytes: number) => {
    if (!bytes) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
  };

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500 text-sm">
        Loading shared image...
      </div>
    );
  }

  if (error || !image) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center text-2xl font-bold">
          !
        </div>
        <h1 className="text-xl font-bold text-slate-900">Image Not Found</h1>
        <p className="text-slate-500 text-sm max-w-md">{error}</p>
        <a href="/" className="btn-primary px-5 py-2.5">
          Go to ImageShare
        </a>
      </div>
    );
  }

  const markdownEmbed = `![ImageShare](${image.url})`;
  const htmlEmbed = `<img src="${image.url}" alt="ImageShare" />`;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center font-bold text-lg text-white">
            I
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">ImageShare</span>
        </a>
        <div className="flex items-center gap-2">
          <a
            href={image.url}
            download
            target="_blank"
            rel="noreferrer"
            className="btn-primary px-4 py-2 text-xs sm:text-sm"
          >
            Download Original
          </a>
          <a href="/signup" className="btn-secondary px-4 py-2 text-xs sm:text-sm">
            Upload Your Own
          </a>
        </div>
      </header>

      <section className="flex-1 p-4 sm:p-8 flex flex-col items-center">
        <div className="w-full max-w-4xl flex flex-col gap-6">
          <div
            className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm flex items-center justify-center min-h-[320px]"
            style={{
              backgroundImage:
                "linear-gradient(45deg, #f8fafc 25%, transparent 25%), linear-gradient(-45deg, #f8fafc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f8fafc 75%), linear-gradient(-45deg, transparent 75%, #f8fafc 75%)",
              backgroundSize: "20px 20px",
              backgroundPosition: "0 0, 0 10px, 10px -10px, -10px 0px",
            }}
          >
            <img
              src={image.url}
              alt={image.id}
              className="max-w-full max-h-[70vh] object-contain rounded-xl shadow"
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3 text-xs text-slate-600">
                <span className="px-2.5 py-1 rounded-full bg-slate-100 font-mono font-medium">
                  ID: {image.id}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-medium">
                  {image.mime_type}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 font-medium">
                  {formatBytes(image.size)}
                </span>
              </div>
              <span className="text-xs text-slate-400">
                Uploaded {new Date(image.created_at).toLocaleDateString()}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {[
                { key: "direct", label: "Direct Image URL", value: image.url },
                { key: "markdown", label: "Markdown Embed", value: markdownEmbed },
                { key: "html", label: "HTML Embed", value: htmlEmbed },
              ].map((item) => (
                <div key={item.key} className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-600">{item.label}</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={item.value}
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono text-slate-700 outline-none"
                    />
                    <button
                      onClick={() => copyText(item.key, item.value)}
                      className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium cursor-pointer shrink-0 transition-colors"
                    >
                      {copiedKey === item.key ? "Copied!" : "Copy"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
