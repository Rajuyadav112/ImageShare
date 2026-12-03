import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/pricing", "/privacy", "/terms", "/refund", "/contact", "/v/"],
        disallow: ["/dashboard", "/admin", "/analytics", "/auth/"],
      },
    ],
    sitemap: "https://getimageshare.com/sitemap.xml",
  };
}
