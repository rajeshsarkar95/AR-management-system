import { nav, site } from "@/lib/site";

export type NavLink = { label: string; href: string; hint?: string };
export type NavGroup = {
  label: string;
  href: string;
  intro?: string;
  links?: NavLink[];
};

/* Optional values. Anything missing from lib/site is read safely. */
const extra = site as { portalUrl?: string };

const existing: readonly { label: string; href: string }[] = nav;
const used = new Set<string>();

/** Reuse the anchor/route already in lib/site; otherwise use the fallback. */
function section(match: RegExp, fallback: string) {
  const found = existing.find((l) => match.test(l.label));
  if (found) used.add(found.href);
  return found?.href ?? fallback;
}

const home = section(/home/i, "#home");
const about = section(/about/i, "#about");
const academics = section(/academic/i, "#academics");
const admissions = section(/admission/i, "#admissions");
const campus = section(/campus|facilit|student life/i, "#campus-life");
const gallery = section(/gallery/i, "#gallery");
const contact = section(/contact/i, "#contact");

export const school = {
  name: site.name,
  session: site.session,
  tagline: "Excellence in Education • Values for Life",
  phone: site.contact.phone,
  email: site.contact.email,
  emblem: site.logo,
  home,
  admissions,
  portal: extra.portalUrl ?? "",
};

/* Sub-links share their section's anchor. Replace an href when a dedicated page or id exists. */
export const menu: NavGroup[] = [
  { label: "Home", href: home },
  {
    label: "About Us",
    href: about,
    intro: "Who we are, what we stand for and the people who guide the school.",
    links: [
      { label: "Our Institution", href: about, hint: "The school at a glance" },
      { label: "Vision & Mission", href: about, hint: "What guides our work" },
      { label: "Principal's Message", href: about, hint: "A word from the Principal" },
      { label: "Leadership & Management", href: about, hint: "Those who lead the school" },
    ],
  },
  {
    label: "Academics",
    href: academics,
    intro: "A connected journey from the first day of school to the senior years.",
    links: [
      { label: "Pre-Primary", href: academics, hint: "Early years" },
      { label: "Primary School", href: academics, hint: "Strong foundations" },
      { label: "Middle School", href: academics, hint: "Growing independence" },
      { label: "Senior School", href: academics, hint: "Preparing for what follows" },
      { label: "Curriculum", href: academics, hint: "What students learn" },
    ],
  },
  {
    label: "Admissions",
    href: admissions,
    intro: `Everything families need to apply for the ${site.session} session.`,
    links: [
      { label: "Admission Procedure", href: admissions, hint: "Steps to apply" },
      { label: "Eligibility & Guidelines", href: admissions, hint: "Who can apply" },
      { label: "Fee Structure", href: admissions, hint: "Fees and payments" },
      { label: "Online Application", href: admissions, hint: "Begin your application" },
    ],
  },
  {
    label: "Campus Life",
    href: campus,
    intro: "The places and activities that shape each school day.",
    links: [
      { label: "Sports & Activities", href: campus, hint: "Beyond the classroom" },
      { label: "Library", href: campus, hint: "Reading and research" },
      { label: "Smart Classrooms", href: campus, hint: "Technology in learning" },
      { label: "Laboratories", href: campus, hint: "Learning by doing" },
    ],
  },
  { label: "Gallery", href: gallery },
  { label: "Contact", href: contact },
];

/* Links in lib/site that the new menu doesn't cover are kept, not dropped. */
export const otherLinks: NavLink[] = existing.filter((l) => !used.has(l.href));
