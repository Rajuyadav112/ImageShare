import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://getimageshare.com"),
  title: {
    default: "ImageShare — Fast Cloud Image Hosting & 1-Click AI Background Removal",
    template: "%s | ImageShare",
  },
  description:
    "Upload images, remove backgrounds with 1-click AI, create pure white e-commerce product photos, and share permanent direct CDN links with zero watermarks on getimageshare.com.",
  keywords: [
    "image hosting",
    "image to url",
    "free background remover",
    "white background maker",
    "meesho amazon product image url",
    "direct image link",
    "cloud image cdn",
    "getimageshare",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "ImageShare — Fast Cloud Image Hosting & 1-Click AI Background Removal",
    description:
      "Host images, remove backgrounds in 1 click, generate white e-commerce backgrounds, and share permanent direct URLs with zero watermarks.",
    url: "https://getimageshare.com",
    siteName: "ImageShare",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "ImageShare — Fast Cloud Image Hosting & 1-Click AI Background Removal",
    description:
      "Upload images, remove backgrounds in 1 click, and share permanent direct URLs with zero watermarks.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
