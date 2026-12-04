import React from "react";
import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";

export default function SiteFooter() {
  return (
    <footer className="mt-auto bg-slate-950 text-slate-400 pt-14 pb-10 px-5 sm:px-8 lg:px-12 border-t border-slate-900">
      <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-5 gap-8 sm:gap-10 pb-10 border-b border-slate-800/80">
        <div className="col-span-2 flex flex-col gap-4">
          <Link href="/" className="self-start">
            <BrandLogo size="sm" showText darkText={false} />
          </Link>
          <p className="text-sm text-slate-400 max-w-md leading-relaxed">
            Fast, watermark-free cloud image hosting, 1-click AI background removal, pure white
            e-commerce studio, and bulk CSV image URL exports for sellers, creators, and developers.
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard"
              className="px-4 py-2.5 rounded-lg bg-white hover:bg-slate-100 text-slate-900 text-xs font-semibold transition-colors"
            >
              Go to Dashboard →
            </Link>
            <Link
              href="/tools"
              className="px-4 py-2.5 rounded-lg border border-slate-800 hover:border-slate-700 text-slate-200 hover:text-white text-xs font-semibold transition-colors"
            >
              Browse Free Tools
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 text-sm">
          <h4 className="text-white font-semibold mb-1">Free Tools</h4>
          <Link href="/tools" className="hover:text-white transition-colors">
            All Free Tools
          </Link>
          <Link href="/tools/image-to-url" className="hover:text-white transition-colors">
            Image to URL
          </Link>
          <Link href="/tools/remove-background" className="hover:text-white transition-colors">
            AI BG Remover
          </Link>
          <Link href="/tools/white-background-maker" className="hover:text-white transition-colors">
            White BG Maker
          </Link>
          <Link href="/tools/image-compressor" className="hover:text-white transition-colors">
            Image Compressor
          </Link>
          <Link href="/tools/image-resizer" className="hover:text-white transition-colors">
            Marketplace Resizer
          </Link>
        </div>

        <div className="flex flex-col gap-2.5 text-sm">
          <h4 className="text-white font-semibold mb-1">Resources</h4>
          <Link href="/blog" className="hover:text-white transition-colors">
            Guides &amp; Blog
          </Link>
          <Link href="/tools/jpg-to-url" className="hover:text-white transition-colors">
            JPG to URL
          </Link>
          <Link href="/tools/png-to-url" className="hover:text-white transition-colors">
            PNG to URL
          </Link>
          <Link href="/tools/bulk-image-urls-csv" className="hover:text-white transition-colors">
            Bulk URLs to CSV
          </Link>
          <Link href="/tools/amazon-shopify-meesho-image-urls" className="hover:text-white transition-colors">
            Seller URL Studio
          </Link>
          <Link href="/pricing" className="hover:text-white transition-colors">
            Pricing Plans
          </Link>
        </div>

        <div className="flex flex-col gap-2.5 text-sm">
          <h4 className="text-white font-semibold mb-1">Legal &amp; Support</h4>
          <Link href="/privacy" className="hover:text-white transition-colors">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-white transition-colors">
            Terms of Service
          </Link>
          <Link href="/refund" className="hover:text-white transition-colors">
            Refund Policy
          </Link>
          <Link href="/contact" className="hover:text-white transition-colors">
            Contact Support
          </Link>
          <a
            href="mailto:supportgetimageshare@gmail.com"
            className="text-xs text-slate-500 hover:text-slate-300 transition-colors pt-1 break-all"
          >
            supportgetimageshare@gmail.com
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-7 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 text-center sm:text-left">
        <span>© {new Date().getFullYear()} ImageShare (getimageshare.com). All rights reserved.</span>
        <span>Built for fast, reliable global image delivery.</span>
      </div>
    </footer>
  );
}
