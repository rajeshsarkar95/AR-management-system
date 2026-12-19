/**
 * Every school-specific fact lives here. Empty strings / empty arrays mean
 * "not verified yet": the page shows an honest placeholder instead of a guess.
 */
export const site = {
  name: "A.R. Public School",
  url: "https://www.arpublicschool.in",
  session: "2026–27",
  portalUrl: "/login",
  logo: "", // e.g. "/images/logo.png" (square). Empty = monogram.

  // To use real photos: drop them in public/images and change the paths (and alt text) here
  // and in stages/facilities below. Remove "Illustration" wording once they are photos.
  images: {
    hero: { src: "/images/school-building.jpg", alt: "A.R. Public School building" },
    about: { src: "/images/school/classroom-activity.jpg", alt: "Students taking part in a classroom activity" },
    aboutInset: { src: "/images/school/childrens-day.jpg", alt: "Students celebrating Children's Day at school"},
  },
  gallery: [
    { title: "School Assembly", image: "/images/school/hero-assembly.jpg", alt: "Students gathered for assembly at A.R. Public School" },
    { title: "Classroom Activity", image: "/images/school/classroom-activity.jpg", alt: "Students taking part in a classroom activity" },
    { title: "Children's Day", image: "/images/school/childrens-day.jpg", alt: "Students celebrating Children's Day at school" },
    { title: "Young Students", image: "/images/school/young-students.jpg", alt: "Young students learning together" },
    { title: "School Assembly", image: "/images/school/assembly-closeup.jpg", alt: "Students gathered during a school assembly" },
    { title: "Senior Students", image: "/images/school/senior-students.jpg", alt: "Senior students and teachers gathered at school" },
    { title: "Student Activity", image: "/images/gallery/activity-01.jpeg", alt: "A.R. Public School students taking part in a school activity" },
    { title: "Learning Together", image: "/images/gallery/activity-02.jpeg", alt: "A.R. Public School students learning together" },
    { title: "Classroom Moment", image: "/images/gallery/activity-03.jpeg", alt: "Students during a classroom moment at A.R. Public School" },
    { title: "Creative Activity", image: "/images/gallery/activity-04.jpeg", alt: "Students taking part in a creative school activity" },
    { title: "Student Participation", image: "/images/gallery/activity-05.jpeg", alt: "Students participating in a school activity" },
    { title: "Classroom Learning", image: "/images/gallery/activity-06.jpeg", alt: "Students engaged in classroom learning" },
    { title: "School Activity", image: "/images/gallery/activity-07.jpeg", alt: "Students taking part in an activity at A.R. Public School" },
    { title: "Learning in Groups", image: "/images/gallery/activity-08.jpeg", alt: "Students learning and working in groups" },
    { title: "Student Group", image: "/images/gallery/activity-09.jpeg", alt: "A.R. Public School student group" },
    { title: "Creative Learning", image: "/images/gallery/activity-10.jpeg", alt: "Students taking part in creative learning" },
    { title: "School Life", image: "/images/gallery/activity-11.jpeg", alt: "Students and school life at A.R. Public School" },
    { title: "School Community", image: "/images/gallery/activity-12.jpeg", alt: "A.R. Public School community activity" },
  ],
  contact: {
    phone: "+91 98378 45842",
    whatsapp: "",  // digits with country code, e.g. "91XXXXXXXXXX"
    email: "",
    address: "PR26+C9G, BhikariPur, Jangrauli Asha, Pilibhit, Uttar Pradesh 262001, India", // full postal address; also drives the Google map
    hours: "",
    mapQuery: "PR26+C9G, BhikariPur, Jangrauli Asha, Pilibhit, Uttar Pradesh 262001, India",  // exact Google Maps search text
  },

  social: { facebook: "", instagram: "", youtube: "" },
  stats: [
    { label: "Years of educational excellence", value: "" },
    { label: "Students enrolled", value: "" },
    { label: "Qualified teachers", value: "" },
    { label: "Academic programmes", value: "" },
  ],
  // Set offered:false to remove a stage the school does not run; verified:true once confirmed.
  stages: [
    { name: "Primary", classes: "Classes I–V", offered: true, verified: false, image: "/images/primary.svg", alt: "Illustration of building blocks and an open book",
      text: "Reading, number sense and curiosity, built through patient daily practice and plenty of doing." },
    { name: "Middle School", classes: "Classes VI–VIII", offered: true, verified: false, image: "/images/middle.svg", alt: "Illustration of a globe and drawing tools",
      text: "Subjects deepen. Students learn to question, explain their reasoning and work with others." },
    { name: "Secondary", classes: "Classes IX–X", offered: true, verified: false, image: "/images/secondary.svg", alt: "Illustration of laboratory glassware",
      text: "Focused preparation, steady feedback and the study habits that board examinations ask for." },
    { name: "Senior Secondary", classes: "Classes XI–XII", offered: true, verified: false, image: "/images/senior.svg", alt: "Illustration of a graduation cap on a stack of books",
      text: "Deeper subject study, and guidance on the choices that come after school." },
  ],
  // Set verified:true once confirmed; unverified items carry a visible note.
  facilities: [
    { name: "Smart classrooms", image: "/images/smart.svg", verified: false },
    { name: "Computer lab", image: "/images/computer.svg", verified: false },
    { name: "Science lab", image: "/images/science.svg", verified: false },
    { name: "Library", image: "/images/library.svg", verified: false },
    { name: "Sports and activities", image: "/images/sports.svg", verified: false },
    { name: "Transportation", image: "/images/transport-wide.svg", verified: false },
  ],

  // Genuine parent reviews only: { quote, parent, studentClass }
  testimonials: [] as { quote: string; parent: string; studentClass: string }[],
};
export const nav = [
  { label: "Home", href: "#home" },
  { label: "About Us", href: "#about" },
  { label: "Academics", href: "#academics" },
  { label: "Facilities", href: "#facilities" },
  { label: "Gallery", href: "#gallery" },
  { label: "Contact", href: "#contact" },
];
