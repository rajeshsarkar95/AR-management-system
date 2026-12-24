import Navbar from "@/components/Navbar";
import { Admissions } from "@/components/sections/Join";
import Footer from "@/components/Footer";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata({
  title: "A.R. Public School Admission Information | Pilibhit",
  description: "Find admission information and submit an enquiry to A.R. Public School in Bhikaripur, Pilibhit.",
  path: "/admissions",
});

export default function AdmissionsPage(){
  return (
    <>
      <Navbar />
      <main id="main" className="public-page">
        <h1 className="sr-only">A.R. Public School Admissions</h1>
        <Admissions />
      </main>
      <Footer />
    </>
  );
}
