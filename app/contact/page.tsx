import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import type { Metadata } from "next";
import { MapPin, Phone } from "lucide-react";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact A.R. Public School for admissions and general enquiries.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage(){
  return (
    <>
      <Navbar />
      <main id="main" className="bg-warm pt-[9.5rem] xl:pt-[12.5rem]">
        <section className="mx-auto max-w-5xl px-5 py-16 sm:px-8">
          <p className="label text-[#7A5F28]">Contact us</p>
          <h1 className="mt-3 font-display text-5xl text-navy">We would be happy to hear from you</h1>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            <a href={`tel:${site.contact.phone.replace(/\s/g, "")}`} className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-700 shadow-sm">
              <Phone className="size-6 text-royal"/>
              <h2 className="mt-4 text-lg font-bold text-navy">Phone</h2>
              <p className="mt-2">{site.contact.phone}</p>
            </a>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.contact.mapQuery || site.contact.address)}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-700 shadow-sm"
            >
              <MapPin className="size-6 text-royal"/>
              <h2 className="mt-4 text-lg font-bold text-navy">Campus</h2>
              <p className="mt-2">{site.contact.address}</p>
            </a>
          </div>
        </section>
      </main>
      <Footer/>
    </>
  );
}
