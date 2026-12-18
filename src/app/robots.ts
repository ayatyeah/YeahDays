import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/lib/siteMetadata";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/oauth/"] },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
