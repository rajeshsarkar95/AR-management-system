import Navbar from "@/components/Navbar";
import { Academics } from "@/components/sections/Campus";
import Footer from "@/components/Footer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Academics",
  description: "Explore academic programmes and learning stages at A.R. Public School.",
  alternates: { canonical: "/academics" },
};

export default function AcademicsPage() {
  return (
    <>
      <Navbar />
      <main id="main" className="pt-[9.5rem] xl:pt-[12.5rem]">
        <Academics />
      </main>
      <Footer />
    </>
  );
}
