import Navbar from "@/components/Navbar";
import { About, Why } from "@/components/sections/Intro";
import Footer from "@/components/Footer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About A.R. Public School",
  description: "Learn about A.R. Public School, our vision, mission and commitment to holistic education.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="pt-[9.5rem] xl:pt-[12.5rem]">
        <About />
        <Why />
      </main>
      <Footer />
    </>
  );
}
