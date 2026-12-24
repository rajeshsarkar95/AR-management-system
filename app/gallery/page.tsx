import Navbar from "@/components/Navbar";
import { Gallery } from "@/components/sections/Campus";
import Footer from "@/components/Footer";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata({
  title: "A.R. Public School Gallery | Pilibhit",
  description: "View photo and activity highlights from A.R. Public School in Pilibhit.",
  path: "/gallery",
});

export default function GalleryPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="public-page">
        <h1 className="sr-only">A.R. Public School Gallery</h1>
        <Gallery />
      </main>
      <Footer />
    </>
  );
}
