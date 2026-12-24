import type { Metadata } from "next";

const SITE_URL = "https://www.arpublicschool.in";
const DEFAULT_IMAGE = `${SITE_URL}/images/school-building.jpg`;

type PublicPageMetadata = {
  title: string;
  description: string;
  path: string;
  image?: string;
};

export function publicPageMetadata({
  title,
  description,
  path,
  image = DEFAULT_IMAGE,
}: PublicPageMetadata): Metadata {
  const url = path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url,
      siteName: "A.R. Public School",
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: "A.R. Public School" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
