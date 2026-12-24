import Navbar from "@/components/Navbar";
import { Academics } from "@/components/sections/Campus";
import Footer from "@/components/Footer";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata({
  title: "Academics at A.R. Public School | Pilibhit",
  description: "Explore academic information and learning stages at A.R. Public School in Pilibhit, Uttar Pradesh.",
  path: "/academics",
});

export default function AcademicsPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="public-page">
        <h1 className="sr-only">Academics at A.R. Public School</h1>
        <Academics />
      </main>
      <Footer />
    </>
  );
}
