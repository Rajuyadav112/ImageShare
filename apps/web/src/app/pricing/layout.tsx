import type { Metadata } from "next";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Pricing Plans — Free (₹0), Pro (₹499/mo) & Business (₹999/mo)",
  description:
    "Compare ImageShare cloud image hosting and AI background removal plans. Start free with 100 MB storage or upgrade to Pro (10 GB, ₹499/mo) or Business (100 GB, ₹999/mo).",
  alternates: { canonical: `${SITE_URL}/pricing` },
  openGraph: {
    title: "ImageShare Pricing — Free, Pro (₹499/mo) & Business (₹999/mo)",
    description:
      "Transparent INR pricing for fast cloud image hosting, unlimited HD AI background removal, white background e-commerce photos, and CSV URL exports.",
    url: `${SITE_URL}/pricing`,
  },
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
