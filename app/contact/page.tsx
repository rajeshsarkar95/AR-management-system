import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { publicPageMetadata } from "@/lib/seo";
import { MapPin, Phone } from "lucide-react";
import { site } from "@/lib/site";

export const metadata = publicPageMetadata({
  title: "Contact A.R. Public School | Pilibhit",
  description: "Contact A.R. Public School in Bhikaripur, Pilibhit for school and admission enquiries.",
  path: "/contact",
});

export default function ContactPage(){
  return (
    <>
      <Navbar />
      <main id="main" className="public-page bg-warm">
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
