"use client";
import React, { useEffect } from "react";

export type ToastMessage = {
  id: number;
  type: "success" | "error" | "info";
  text: string;
};

type ToastContainerProps = {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
};

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastMessage;
  onDismiss: (id: number) => void;
}) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const styles =
    toast.type === "success"
      ? "bg-emerald-600 text-white border-emerald-700"
      : toast.type === "error"
      ? "bg-rose-600 text-white border-rose-700"
      : "bg-slate-900 text-white border-slate-800";

  return (
    <div
      className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium transition-all ${styles}`}
    >
      <span className="leading-snug">{toast.text}</span>
      <button
        onClick={() => onDismiss(toast.id)}
        className="text-white/80 hover:text-white shrink-0 cursor-pointer"
        aria-label="Close notification"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
}
