import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Authenticated, per-user areas shouldn't be crawled.
      disallow: ["/dashboard", "/api/", "/analyze/", "/match/", "/interview/", "/recommendations/", "/roadmap/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
