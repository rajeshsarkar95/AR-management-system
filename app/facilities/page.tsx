import Navbar from "@/components/Navbar";
import { Facilities } from "@/components/sections/Campus";
import Footer from "@/components/Footer";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata({
  title: "A.R. Public School Facilities | Pilibhit",
  description: "View facility information for A.R. Public School in Pilibhit, Uttar Pradesh.",
  path: "/facilities",
});

export default function FacilitiesPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="public-page">
        <h1 className="sr-only">A.R. Public School Facilities</h1>
        <Facilities />
      </main>
      <Footer />
    </>
  );
}
