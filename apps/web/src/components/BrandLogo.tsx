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
      <span
        className={`inline-flex items-center justify-center rounded-xl shrink-0 ${
          darkText ? "" : "bg-white p-1 shadow-xs"
        }`}
        style={{ width: dim, height: dim }}
      >
        <img
          src="/logo-icon.png"
          alt="ImageShare Logo"
          width={dim}
          height={dim}
          className="w-full h-full object-contain"
        />
      </span>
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
