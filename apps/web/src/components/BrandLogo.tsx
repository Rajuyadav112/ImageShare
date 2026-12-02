import React from "react";

type BrandLogoProps = {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  darkText?: boolean;
};

export default function BrandLogo({
  size = "md",
  showText = false,
  darkText = true,
}: BrandLogoProps) {
  const dim = size === "lg" ? 48 : size === "sm" ? 32 : 36;

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-xs"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="imageshare-brand-grad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#imageshare-brand-grad)" />
        <rect x="13" y="15" width="38" height="34" rx="7" stroke="#FFFFFF" strokeWidth="3.6" />
        <circle cx="24" cy="26" r="3.5" fill="#93C5FD" />
        <path
          d="M16.5 44.5L26.5 34.5C27.9 33.1 30.1 33.1 31.5 34.5L35 38L41.5 31.5C42.9 30.1 45.1 30.1 46.5 31.5L49 34V43C49 45.5 47 47.5 44.5 47.5H19.5C17.8 47.5 16.5 46.2 16.5 44.5Z"
          fill="#FFFFFF"
        />
        <circle cx="48" cy="17" r="7" fill="#0F172A" />
        <path
          d="M48 20.5V13.8M48 13.8L45.2 16.6M48 13.8L50.8 16.6"
          stroke="#60A5FA"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showText && (
        <span
          className={`font-bold tracking-tight ${
            size === "lg" ? "text-xl" : "text-base sm:text-lg"
          } ${darkText ? "text-slate-900" : "text-white"}`}
        >
          ImageShare
        </span>
      )}
    </span>
  );
}
