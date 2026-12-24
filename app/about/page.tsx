import Navbar from "@/components/Navbar";
import { About, Why } from "@/components/sections/Intro";
import Footer from "@/components/Footer";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata({
  title: "About A.R. Public School | Pilibhit, Uttar Pradesh",
  description: "Learn about A.R. Public School in Bhikaripur, Pilibhit, and its vision for holistic education.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="public-page">
        <h1 className="sr-only">About A.R. Public School</h1>
        <About />
        <Why />
      </main>
      <Footer />
    </>
  );
}
