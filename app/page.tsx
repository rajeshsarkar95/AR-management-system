import Navbar from "@/components/Navbar";
import Hero from "@/components/hero/Hero";
import { Stats, About, Why } from "@/components/sections/Intro";
import { Academics, Facilities, Gallery } from "@/components/sections/Campus";
import { Admissions, Testimonials } from "@/components/sections/Join";
import FAQ from "@/components/sections/FAQ";
import Teachers from "@/components/sections/Teachers";
import Footer from "@/components/Footer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "A.R. Public School | Education, Values & Excellence" },
  description: "Explore admissions, academics, facilities and school life at A.R. Public School.",
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <Navbar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "School",
            name: "A.R. Public School",
            url: "https://www.arpublicschool.in/",
            image: "https://www.arpublicschool.in/images/school-building.jpg",
            telephone: "+91 98378 45842",
            address: {
              "@type": "PostalAddress",
              streetAddress: "Village & Post: Bhikaripur, Block & Tahsil: Amaira",
              addressLocality: "Pilibhit",
              addressRegion: "Uttar Pradesh",
              postalCode: "262001",
              addressCountry: "IN",
            },
          }),
        }}
      />
      <main id="main">
        <Hero />
        <Stats />
        <About />
        <Why />
        <Teachers />
        <Academics />
        <Facilities />
        <Gallery />
        <FAQ />
        <Admissions />
        <Testimonials />
      </main>
      <Footer />
    </>
  );
}
