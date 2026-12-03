import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SITE_URL, SITE_NAME } from "@/lib/seo";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ImageShare — Fast Cloud Image Hosting & 1-Click AI Background Removal",
    template: "%s | ImageShare",
  },
  description:
    "Upload images, remove backgrounds with 1-click AI, create pure white e-commerce product photos, export bulk CSV URLs, and share permanent direct CDN links with zero watermarks on getimageshare.com.",
  keywords: [
    "image hosting",
    "image to url",
    "image to url converter",
    "free background remover",
    "remove bg no watermark",
    "white background maker",
    "meesho amazon product image url",
    "bulk image url csv",
    "direct image link",
    "cloud image cdn",
    "getimageshare",
  ],
  alternates: {
    canonical: SITE_URL,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    title: "ImageShare — Fast Cloud Image Hosting & 1-Click AI Background Removal",
    description:
      "Host images, remove backgrounds in 1 click, generate white e-commerce backgrounds, export CSV URLs, and share permanent direct URLs with zero watermarks.",
    url: SITE_URL,
    siteName: SITE_NAME,
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "ImageShare — Fast Cloud Image Hosting & 1-Click AI Background Removal",
    description:
      "Upload images, remove backgrounds in 1 click, and share permanent direct URLs with zero watermarks.",
  },
};

const jsonLdGraph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/logo-icon.png`,
      },
      sameAs: ["https://github.com/Rajuyadav112/ImageShare"],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#app`,
      name: "ImageShare",
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Web",
      url: SITE_URL,
      description:
        "Fast cloud image hosting, instant direct URL generator, 1-click AI background removal, white background e-commerce studio, and bulk CSV URL exporter.",
      offers: [
        {
          "@type": "Offer",
          name: "Free Plan",
          price: "0",
          priceCurrency: "INR",
        },
        {
          "@type": "Offer",
          name: "Pro Plan",
          price: "499",
          priceCurrency: "INR",
        },
        {
          "@type": "Offer",
          name: "Business Plan",
          price: "999",
          priceCurrency: "INR",
        },
      ],
    },
  ],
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
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdGraph) }}
        />
        {children}
      </body>
    </html>
  );
}
