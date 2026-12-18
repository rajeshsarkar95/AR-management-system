import Navbar from "@/components/Navbar";
import { Facilities } from "@/components/sections/Campus";
import Footer from "@/components/Footer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "School Facilities",
  description: "View classrooms, laboratories, library, sports and other facilities at A.R. Public School.",
  alternates: { canonical: "/facilities" },
};

export default function FacilitiesPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="pt-[9.5rem] xl:pt-[12.5rem]">
        <Facilities />
      </main>
      <Footer />
    </>
  );
}
