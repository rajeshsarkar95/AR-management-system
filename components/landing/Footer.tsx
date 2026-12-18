import { Clock,Mail,MapPin,Phone,Play,Smartphone } from "lucide-react";
import { site } from "@/lib/site";
import Brand from "./Brand";

const usefulLinks = [
  [
    { label: "About Us", href:"#about"},
    { label: "Academics", href:"#academics"},
    { label: "Kids Zone", href: "" },
    { label: "Admission", href:"#admissions"},
    { label: "Student Zone", href:""},
    { label: "FAQs", href: ""},
  ],
  [
    { label: "eCare Login", href: ""},
    { label: "Press Release", href: ""},
    { label: "Annual Report", href: ""},
    { label: "Enquire Now", href: "#contact"},
  ],
];

const schoolCode = "DPSPBT";

const apps = [
  { icon: Play, small: "Get it on", store: "Google Play", href: "" },
  { icon: Smartphone, small: "Download on the", store: "App Store", href: "" },
];

export default function Footer(){
  const { email, hours, mapQuery } = site.contact;
  const phone = site.contact.phone || "9520801444";
  const address = site.contact.address || "Village Tah, New Khatima By Pass, Pilibhit (U.P.)";
  const map = mapQuery || `${site.name}, ${address}`;
  const rows = [
    { icon: MapPin, label: "Campus", value: address, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(map)}` },
    { icon: Phone, label: "Phone", value: phone, href: `tel:${phone.replace(/\s/g, "")}` },
    { icon: Mail, label: "Email", value: email, href: email && `mailto:${email}`},
    { icon: Clock, label: "Office hours", value: hours, href: ""},
  ].filter((row) => row.value);
  const socials = Object.entries(site.social).filter(([, url]) => url);

  return (
    <footer id="contact" className="on-dark school-night-bg pt-14 text-white">
      <div className="wrap grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.1fr_1fr_.9fr]">
        <div className="flex flex-col items-center text-center">
          <Brand />
          <p className="mt-4 text-sm font-bold text-gold">Under the Aegis of The Delhi Public School Society, New Delhi</p>
          <p className="mt-1 text-sm font-bold text-gold">Affiliated to CBSE</p>
          {socials.length > 0 && (
            <p className="mt-5 flex flex-wrap justify-center gap-5 text-sm">
              {socials.map(([name, url]) => (
                <a key={name} href={url} target="_blank" rel="noopener noreferrer" className="font-bold capitalize underline underline-offset-4">{name}</a>
              ))}
            </p>
          )}
        </div>
        <nav aria-label="Useful links">
          <h2 className="font-display text-xl">Useful Links</h2>
          <span aria-hidden className="mt-2 block h-1 w-8 bg-white" />
          <div className="mt-4 grid grid-cols-2 gap-4">
            {usefulLinks.map((column, i) => (
              <ul key={i} className="space-y-2.5">
                {column.map((l) => (
                  <li key={l.label}>
                    {l.href ? <a href={l.href} className="hover:underline">{l.label}</a> : <span>{l.label}</span>}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </nav>
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.label} className="flex gap-3">
              <r.icon aria-hidden className="mt-1 h-5 w-5 shrink-0"/>
              <span>
                {r.label === "Campus" ? <strong className="block">Campus</strong> : <span className="sr-only">{r.label}: </span>}
                {r.href ? <a href={r.href} className="break-words underline-offset-4 hover:underline">{r.value}</a> : <span>{r.value}</span>}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col items-center text-center">
          <h2 className="text-3xl uppercase">School Code<span className="block">{schoolCode}</span></h2>
          <p className="mt-2 text-lg font-bold">Download Mobile App Now</p>
          <div className="mt-6 w-56 space-y-2">
            {apps.map((a) => {
              const content = (
                <>
                  <a.icon aria-hidden className="h-7 w-7 shrink-0" />
                  <span className="text-left leading-tight">
                    <span className="block text-xs">{a.small}</span>
                    <span className="block text-xl">{a.store}</span>
                  </span>
                </>
              );
              const box = "flex items-center gap-3 rounded-lg bg-black px-5 py-2.5";
              return a.href
                ? <a key={a.store} href={a.href} target="_blank" rel="noopener noreferrer" className={box}>{content}</a>
                : <div key={a.store} className={box}>{content}</div>;
            })}
          </div>
        </div>
      </div>
      <div className="wrap mt-10">
        <iframe title={`Map showing ${site.name}`} src={`https://www.google.com/maps?q=${encodeURIComponent(map)}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-80 w-full border-0" />
      </div>
      <p className="wrap mt-8 border-t border-white/10 py-6 text-sm text-white/65">© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
    </footer>
  );
}