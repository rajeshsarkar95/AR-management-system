
import { z } from "zod";

import {
  ACADEMIC_SESSIONS,
  ADMISSION_TYPES,
  COURSES,
  DEPARTMENTS,
  GENDERS,
  GRADE_TYPES,
  QUALIFICATIONS,
  SCHOOL_CLASSES,
  SCHOOL_DEPARTMENT,
  courseByName,
  termsForCourse,
} from "./constants";

export const fileSchema = z.object({
  name: z.string().default(""),
  size: z.number().nonnegative().default(0),
  type: z.string().default(""),
  url: z.string().optional(),
  dataUrl: z.string().optional(),
});

export type FileMeta = z.infer<typeof fileSchema>;

const requiredFile = (message: string) =>
  z.preprocess(
    (value) => value === undefined ? null : value,
    fileSchema.nullable().refine((value) => value !== null, {
      message,
    })
  );

const optionalFile = z.preprocess(
  (value) => value === undefined ? null : value,
  fileSchema.nullable()
);

const requiredString = (label: string, min = 1, max = 120) =>
  z.preprocess(
    (value) => value ?? "",
    z.string()
      .trim()
      .min(min, `${label} is required`)
      .max(max, `${label} is too long`)
  );

const phone = (label: string) =>
  z.preprocess(
    (value) => value ?? "",
    z.string()
      .trim()
      .min(1, `${label} is required`)
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number")
  );

const personName = (label:string) =>
  z.preprocess(
    (value) => value ?? "",
    z.string()
      .trim()
      .min(2, `${label} must be at least 2 characters`)
      .max(80, `${label} is too long`)
      .regex(
        /^[A-Za-z][A-Za-z .'-]*$/,
        `${label} can only contain letters`
      )
  );

const requiredEnum = <T extends readonly [string, ...string[]]>(
  values: T,
  message: string
) =>
  z.preprocess(
    (value) => value ?? "",
    z.enum(values, { message })
  );

const MIN_AGE = 3;
const MAX_AGE = 60;
function ageFrom(dob: string) {
  const date = new Date(`${dob}T00:00:00`);
  const now = new Date();
  let age = now.getFullYear() - date.getFullYear();
  const monthDifference = now.getMonth() - date.getMonth();
  if (
    monthDifference < 0 ||
    (monthDifference === 0 && now.getDate() < date.getDate())
  ) {
    age--;
  }
  return age;
}

const dobSchema = z.preprocess(
  (value) => value ?? "",
  z.string()
    .trim()
    .min(1, "Date of birth is required")
    .regex(
      /^\d{4}-\d{2}-\d{2}$/,
      "Enter a valid date"
    )
    .refine((value) => {
      const [year, month, day] = value.split("-").map(Number);

      const date = new Date(year, month - 1, day);

      return (
        date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day
      );
    }, "Enter a valid date")
    .refine(
      (value) => ageFrom(value) >= MIN_AGE,
      `Student must be at least ${MIN_AGE} years old`
    )
    .refine(
      (value) => ageFrom(value) <= MAX_AGE,
      `Student age cannot exceed ${MAX_AGE} years`
    )
    .refine(
      (value) => {
        const [year, month, day] = value.split("-").map(Number);
        const dob = new Date(year, month - 1, day);
        const today = new Date();

        today.setHours(0, 0, 0, 0);

        return dob <= today;
      },
      "Date of birth cannot be in the future"
    )
);

export const personalSchema = z.object({
  fullName: personName("Full name"),

  dob: dobSchema,

  gender: requiredEnum(
    GENDERS,
    "Select a gender"
  ),

  email: z.preprocess(
    (value) => value ?? "",
    z.string()
      .trim()
      .min(1, "Email is required")
      .email("Enter a valid email address")
  ),

  mobile: z
    .string()
    .trim()
    .min(1, "Mobile number is required")
    .regex(
      /^[6-9]\d{9}$/,
      "Enter a valid 10-digit Indian mobile number"
    ),

  photo: requiredFile("Student photograph is required"),
});





export const parentSchema = z.object({
  fatherName: personName("Father's name"),

  motherName: personName("Mother's name"),

  guardianName: personName("Guardian name"),

  guardianMobile: phone("Guardian mobile number"),

  parentOccupation: requiredString(
    "Parent occupation",
    2,
    80
  ),
});


const thisYear = new Date().getFullYear();

const optionalAcademicString = (max: number) =>
  z.preprocess(
    (value) => value ?? "",
    z.string().trim().max(max, "This field is too long")
  );

export const academicSchema = z.object({
  previousSchool: optionalAcademicString(120),
  qualification: z.preprocess(
    (value) => value ?? "",
    z.union([z.enum(QUALIFICATIONS), z.literal("")])
  ),
  board: optionalAcademicString(120),
  passingYear: optionalAcademicString(4),
  gradeType: requiredEnum(GRADE_TYPES, "Select a grade type"),
  score: optionalAcademicString(20),
});

function validateAcademic(
  value: {
    course?: string;
    previousSchool: string;
    qualification: string;
    board: string;
    passingYear: string;
    gradeType: string;
    score: string;
  },
  ctx: z.RefinementCtx
) {
  if (["Nursery", "LKG", "UKG"].includes(value.course ?? "")) return;

  if (value.previousSchool.length < 3) {
    ctx.addIssue({ code: "custom", path: ["previousSchool"], message: "Previous school/college is required" });
  }
  if (!(QUALIFICATIONS as readonly string[]).includes(value.qualification)) {
    ctx.addIssue({ code: "custom", path: ["qualification"], message: "Select a qualification" });
  }
  if (value.board.length < 2) {
    ctx.addIssue({ code: "custom", path: ["board"], message: "Board/University is required" });
  }
  if (!/^\d{4}$/.test(value.passingYear) || Number(value.passingYear) < 1990 || Number(value.passingYear) > thisYear) {
    ctx.addIssue({ code: "custom", path: ["passingYear"], message: `Year must be between 1990 and ${thisYear}` });
  }
  if (!(GRADE_TYPES as readonly string[]).includes(value.gradeType)) {
    ctx.addIssue({ code: "custom", path: ["gradeType"], message: "Select a grade type" });
  }
  if (!/^\d+(\.\d{1,2})?$/.test(value.score)) {
    ctx.addIssue({ code: "custom", path: ["score"], message: "Enter a valid score (maximum 2 decimals)" });
    return;
  }

  const score = Number(value.score);
  if (value.gradeType === "Percentage" && (score < 33 || score > 100)) {
    ctx.addIssue({ code: "custom", path: ["score"], message: "Percentage must be between 33 and 100" });
  }
  if (value.gradeType === "CGPA" && (score < 3 || score > 10)) {
    ctx.addIssue({ code: "custom", path: ["score"], message: "CGPA must be between 3 and 10" });
  }
}

const academicStepSchema = z
  .object({ ...academicSchema.shape, course: z.string().optional() })
  .superRefine(validateAcademic);

export const courseSchema = z
  .object({
    session: requiredEnum(
      ACADEMIC_SESSIONS,
      "Select an academic session"
    ),

    department: requiredEnum(
      DEPARTMENTS,
      "Select a department"
    ),

    course: requiredString(
      "Course",
      1,
      120
    ),

    term: requiredString(
      "Class/Semester",
      1,
      80
    ),

    admissionType: requiredEnum(
      ADMISSION_TYPES,
      "Select an admission type"
    ),
  })
  .superRefine((value, ctx) => {
    const course = courseByName(value.course);

    if (
      value.course &&
      (value.department === SCHOOL_DEPARTMENT
        ? !SCHOOL_CLASSES.includes(value.course as (typeof SCHOOL_CLASSES)[number])
        : !course || course.department !== value.department)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["course"],
        message: "Course does not belong to this department",
      });
    }

    if (
      value.department === SCHOOL_DEPARTMENT &&
      value.course &&
      value.term !== value.course
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["term"],
        message: "Select a valid class",
      });
    } else if (
      value.course &&
      value.department !== SCHOOL_DEPARTMENT &&
      value.term &&
      !termsForCourse(value.course).includes(value.term)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["term"],
        message: "Select a valid class/semester",
      });
    }
  });

/* =========================================
   DOCUMENT INFORMATION
========================================= */

export const documentsSchema = z.object({
  photo: requiredFile("Student photograph is required"),

  marksheet: optionalFile,

  transferCertificate: optionalFile,

  migrationCertificate: optionalFile,

  identityProof: requiredFile("Identity proof is required"),

  addressProof: requiredFile("Address proof is required"),
});

function validateDocuments(
  value: { course?: string; marksheet: FileMeta | null },
  ctx: z.RefinementCtx
) {
  if (!["Nursery", "LKG", "UKG"].includes(value.course ?? "") && !value.marksheet) {
    ctx.addIssue({
      code: "custom",
      path: ["marksheet"],
      message: "Previous marksheet is required",
    });
  }
}

const documentsStepSchema = z
  .object({ ...documentsSchema.shape, course: z.string().optional() })
  .superRefine(validateDocuments);

/* =========================================
   DECLARATION
========================================= */

export const reviewSchema = z.object({
  declaration: z.preprocess(
    (value) => value ?? false,
    z.boolean().refine(
      (value) => value === true,
      "You must accept the declaration to submit"
    )
  ),
});

/* =========================================
   COMPLETE ADMISSION FORM
========================================= */

export const admissionFormSchema = z
  .object({
    ...personalSchema.shape,
    ...parentSchema.shape,
    ...academicSchema.shape,
    ...courseSchema.shape,
    ...documentsSchema.shape,
    ...reviewSchema.shape,
  })
  .superRefine((value, ctx) => {
    validateAcademic(value, ctx);
    validateDocuments(value, ctx);
  });

/* =========================================
   TYPESCRIPT TYPES
========================================= */

export type AdmissionFormValues = {
  fullName: string;
  dob: string;
  gender: (typeof GENDERS)[number] | "";
  email: string;
  mobile: string;
  photo: FileMeta | null;

  fatherName: string;
  motherName: string;
  guardianName: string;
  guardianMobile: string;
  parentOccupation: string;

  previousSchool: string;
  qualification: (typeof QUALIFICATIONS)[number] | "";
  board: string;
  passingYear: string;
  gradeType: (typeof GRADE_TYPES)[number];
  score: string;

  session: (typeof ACADEMIC_SESSIONS)[number] | "";
  department: (typeof DEPARTMENTS)[number] | "";
  course: string;
  term: string;
  admissionType: (typeof ADMISSION_TYPES)[number] | "";

  marksheet: FileMeta | null;
  transferCertificate: FileMeta | null;
  migrationCertificate: FileMeta | null;
  identityProof: FileMeta | null;
  addressProof: FileMeta | null;

  declaration: boolean;
};

/* =========================================
   EMPTY FORM VALUES
========================================= */

export const emptyFormValues: AdmissionFormValues = {
  fullName: "",
  dob: "",
  gender: "",
  email: "",
  mobile: "",
  photo: null,

  fatherName: "",
  motherName: "",
  guardianName: "",
  guardianMobile: "",
  parentOccupation: "",

  previousSchool: "",
  qualification: "",
  board: "",
  passingYear: "",
  gradeType: "Percentage",
  score: "",

  session: "",
  department: "",
  course: "",
  term: "",
  admissionType: "",

  marksheet: null,
  transferCertificate: null,
  migrationCertificate: null,
  identityProof: null,
  addressProof: null,

  declaration: false,
};

/* =========================================
   MULTI-STEP FORM CONFIGURATION
========================================= */

export const FORM_STEPS = [
  {
    id: "personal",
    title: "Personal",
    description: "Student details",
    schema: personalSchema,
    fields: Object.keys(personalSchema.shape),
  },
  {
    id: "parent",
    title: "Parent",
    description: "Family details",
    schema: parentSchema,
    fields: Object.keys(parentSchema.shape),
  },
  {
    id: "course",
    title: "Class",
    description: "School class selection",
    schema: courseSchema,
    fields: [
      "session",
      "department",
      "course",
      "term",
      "admissionType",
    ],
  },
  {
    id: "academic",
    title: "Academic",
    description: "Previous education",
    schema: academicStepSchema,
    fields: Object.keys(academicSchema.shape),
  },
  {
    id: "documents",
    title: "Documents",
    description: "Document uploads",
    schema: documentsStepSchema,
    fields: Object.keys(documentsSchema.shape),
  },
  {
    id: "review",
    title: "Review",
    description: "Confirm & submit",
    schema: reviewSchema,
    fields: ["declaration"],
  },
] as const;

export { COURSES };
