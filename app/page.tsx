import Navbar from "@/components/Navbar";
import Hero from "@/components/hero/Hero";
import { Stats, About, Why } from "@/components/sections/Intro";
import { Academics, Facilities, Gallery } from "@/components/sections/Campus";
import { Admissions, Testimonials } from "@/components/sections/Join";
import FAQ from "@/components/sections/FAQ";
import Teachers from "@/components/sections/Teachers";
import Footer from "@/components/Footer";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata({
  title: "A.R. Public School | Bhikaripur, Pilibhit",
  description: "Explore admissions, academics, facilities and school life at A.R. Public School.",
  path: "/",
});

export default function Home() {
  return (
    <>
      <Navbar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "School",
                "@id": "https://www.arpublicschool.in/#school",
                name: "A.R. Public School",
                url: "https://www.arpublicschool.in/",
                image: "https://www.arpublicschool.in/images/school-building.jpg",
                telephone: "+91 98378 45842",
                address: {
                  "@type": "PostalAddress",
                  streetAddress: "Village & Post Bhikaripur, Block & Tahsil Amaira",
                  addressLocality: "Pilibhit",
                  addressRegion: "Uttar Pradesh",
                  postalCode: "262001",
                  addressCountry: "IN",
                },
              },
              {
                "@type": "WebSite",
                "@id": "https://www.arpublicschool.in/#website",
                url: "https://www.arpublicschool.in/",
                name: "A.R. Public School",
                publisher: { "@id": "https://www.arpublicschool.in/#school" },
              },
              {
                "@type": "WebPage",
                "@id": "https://www.arpublicschool.in/#webpage",
                url: "https://www.arpublicschool.in/",
                name: "A.R. Public School | Bhikaripur, Pilibhit",
                isPartOf: { "@id": "https://www.arpublicschool.in/#website" },
                about: { "@id": "https://www.arpublicschool.in/#school" },
              },
            ],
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
