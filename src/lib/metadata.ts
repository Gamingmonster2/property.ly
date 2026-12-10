import type { Metadata } from "next";

export const SITE = {
  name: "Property.ly",
  nameAr: "بروبرتي.لاي",
  url: "https://property.ly",
  // Default social share image — a real high-quality property photo
  // (Pexels, free license; no people).
  defaultImage:
    "https://images.pexels.com/photos/106399/pexels-photo-106399.jpeg?auto=compress&cs=tinysrgb&w=1200",
};

interface PageMetaInput {
  locale: string;
  /** Path WITHOUT locale prefix, e.g. "/properties" or "/property/x" or "/" */
  path: string;
  title: string;
  description: string;
  /** Absolute image URL for og:image / twitter:image */
  image?: string | null;
  imageWidth?: number;
  imageHeight?: number;
  type?: "website" | "article";
  keywords?: string[];
  noindex?: boolean;
}

function localizedUrl(locale: string, path: string): string {
  const prefix = locale === "ar" ? "/ar" : "/en";
  return `${SITE.url}${prefix}${path === "/" ? "" : path}`;
}

/**
 * Builds full SEO metadata for a page: dynamic title/description,
 * Open Graph + Twitter cards with the page's main image, canonical URL
 * and hreflang alternates — so deep links are self-contained entities,
 * never duplicates of the homepage.
 */
export function buildPageMetadata({
  locale,
  path,
  title,
  description,
  image,
  imageWidth,
  imageHeight,
  type = "website",
  keywords,
  noindex = false,
}: PageMetaInput): Metadata {
  const url = localizedUrl(locale, path);
  const arUrl = localizedUrl("ar", path);
  const enUrl = localizedUrl("en", path);

  const images = image
    ? [
        {
          url: image,
          width: imageWidth ?? 1200,
          height: imageHeight ?? 630,
          alt: title,
        },
      ]
    : undefined;

  return {
    metadataBase: new URL(SITE.url),
    title,
    description,
    keywords,
    alternates: {
      canonical: url,
      languages: {
        ar: arUrl,
        en: enUrl,
      },
    },
    openGraph: {
      type,
      url,
      title,
      description,
      siteName: locale === "ar" ? SITE.nameAr : SITE.name,
      locale: locale === "ar" ? "ar_LY" : "en_US",
      images,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [image] : undefined,
    },
    robots: noindex ? { index: false, follow: false } : { index: true, follow: true },
  };
}

/** Absolute URL for a stored listing image. */
export function listingImageUrl(imageId: number): string {
  return `${SITE.url}/api/image/${imageId}`;
}

/** Absolute URL for og:image / JSON-LD: leaves remote links untouched. */
export function absoluteImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.startsWith("http") ? url : `${SITE.url}${url}`;
}
