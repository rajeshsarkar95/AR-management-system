import { NextRequest, NextResponse } from "next/server";

const PRIVATE_PREFIXES = [
  "/dashboard",
  "/login",
  "/enquiries",
  "/admission",
  "/attendance",
  "/certificateform",
  "/classes",
  "/departments",
  "/event",
  "/exams",
  "/fees",
  "/id-cards",
  "/leave",
  "/library",
  "/notices",
  "/payroll",
  "/reporthub",
  "/salary",
  "/settings",
  "/sms",
  "/staff",
  "/studentprom",
  "/students",
  "/students-menu",
  "/subjects",
  "/teachers",
  "/teachers-menu",
  "/teacharprom",
  "/timetable",
  "/transport",
];

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  if (PRIVATE_PREFIXES.some((prefix) => request.nextUrl.pathname === prefix || request.nextUrl.pathname.startsWith(`${prefix}/`))) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return response;
}
