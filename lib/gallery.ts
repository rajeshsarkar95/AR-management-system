export type GalleryCategory =
  | "Classrooms"
  | "Activities"
  | "Events"
  | "Assembly"
  | "Campus";

export type GalleryPhoto = {
  id: string;
  src: string;
  alt: string;
  caption: string;
  category: GalleryCategory;
  shape: "wide" | "regular" | "portrait";
};

export const galleryCategoryOrder: readonly GalleryCategory[] = [
  "Classrooms",
  "Activities",
  "Events",
  "Assembly",
  "Campus",
];

export const galleryPhotos: readonly GalleryPhoto[] = [
  {
    id: "classroom-activity",
    src: "/images/school/classroom-activity.jpg",
    alt: "Students taking part in a classroom activity",
    caption: "Classroom Activity",
    category: "Classrooms",
    shape: "wide",
  },
  {
    id: "school-assembly",
    src: "/images/school/hero-assembly.jpg",
    alt: "Students gathered for assembly at A.R. Public School",
    caption: "School Assembly",
    category: "Assembly",
    shape: "wide",
  },
  {
    id: "childrens-day",
    src: "/images/school/childrens-day.jpg",
    alt: "Students celebrating Children's Day at school",
    caption: "Children's Day",
    category: "Events",
    shape: "regular",
  },
  {
    id: "school-building",
    src: "/images/school-building.jpg",
    alt: "A.R. Public School building",
    caption: "A.R. Public School building",
    category: "Campus",
    shape: "wide",
  },
  {
    id: "young-students",
    src: "/images/school/young-students.jpg",
    alt: "Young students learning together",
    caption: "Young Students",
    category: "Classrooms",
    shape: "portrait",
  },
  {
    id: "assembly-closeup",
    src: "/images/school/assembly-closeup.jpg",
    alt: "Students gathered during a school assembly",
    caption: "School Assembly",
    category: "Assembly",
    shape: "wide",
  },
  {
    id: "senior-students",
    src: "/images/school/senior-students.jpg",
    alt: "Senior students and teachers gathered at school",
    caption: "Senior Students",
    category: "Activities",
    shape: "wide",
  },
];
