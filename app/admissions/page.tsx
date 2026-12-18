import Navbar from "@/components/Navbar";
import { Admissions } from "@/components/sections/Join";
import Footer from "@/components/Footer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admissions",
  description: "Admission information and online enquiry for A.R. Public School.",
  alternates: { canonical: "/admissions" },
};

export default function AdmissionsPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="pt-[9.5rem] xl:pt-[12.5rem]">
        <Admissions />
      </main>
      <Footer />
    </>
  );
}
