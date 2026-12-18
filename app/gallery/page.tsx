import Navbar from "@/components/Navbar";
import { Gallery } from "@/components/sections/Campus";
import Footer from "@/components/Footer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Gallery",
  description: "View activities and moments from life at A.R. Public School.",
  alternates: { canonical: "/gallery" },
};

export default function GalleryPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="pt-[9.5rem] xl:pt-[12.5rem]">
        <Gallery />
      </main>
      <Footer />
    </>
  );
}
