import type { Metadata } from "next";

export const SITE_ORIGIN = "https://yeahgrind.site";
export const SOCIAL_IMAGE = "/og-final.png?v=original-yg";

export const INDEXABLE_PATHS = ["/", "/research", "/privacy", "/terms"] as const;

export function publicPageMetadata({
  path,
  title,
  description,
  locale = "ru_RU",
}: {
  path: (typeof INDEXABLE_PATHS)[number];
  title: string;
  description: string;
  locale?: "ru_RU" | "en_US";
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      url: path,
      siteName: "YeahGrind",
      title,
      description,
      locale,
      images: [{ url: SOCIAL_IMAGE, width: 1200, height: 630, alt: "YeahGrind" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [SOCIAL_IMAGE] },
  };
}
