import {
  Award, BookOpen, Compass, GraduationCap, HeartHandshake, Handshake, Palette,
  Shield, ShieldCheck, Sparkles, Star, Target, Trophy, Users,
} from "lucide-react";

export const values = [
  { icon: Trophy, title: "Academic Excellence", text: "Encouraging every student to achieve their full potential." },
  { icon: Shield, title: "Integrity", text: "Building honesty and strong moral character." },
  { icon: Target, title: "Discipline", text: "Developing responsibility and self-discipline." },
  { icon: Palette, title: "Creativity", text: "Encouraging imagination and innovative thinking." },
  { icon: Handshake, title: "Respect", text: "Promoting kindness and mutual respect." },
  { icon: Star, title: "Confidence", text: "Helping students become independent and confident." },
];

// Only entries with confirmed: true are shown. Check each one with the school.
export const strengths = [
  { icon: GraduationCap, title: "Student-Centered Learning", text: "Lessons that start from how children learn.", confirmed: true },
  { icon: Award, title: "Dedicated Teaching Faculty", text: "Teachers committed to each class.", confirmed: false },
  { icon: HeartHandshake, title: "Supportive Learning Environment", text: "A place where it is safe to ask and to try.", confirmed: true },
  { icon: BookOpen, title: "Academic Development", text: "Steady progress in knowledge and study habits.", confirmed: true },
  { icon: Compass, title: "Character Building", text: "Values practised in daily school life.", confirmed: true },
  { icon: Sparkles, title: "Creative Exploration", text: "Activities and celebrations that invite ideas.", confirmed: true },
  { icon: ShieldCheck, title: "Safe Campus Environment", text: "Care for every child's safety.", confirmed: false },
  { icon: Users, title: "Individual Attention", text: "Time for each child's needs.", confirmed: false },
];

export const philosophy = ["Knowledge", "Character", "Confidence", "Creativity", "Responsibility"];

export type Teacher = { name: string; qualification: string; role: string; photo: string; intro?: string };

// Add real teachers here (or load them from your backend). The section stays hidden while empty.
// Example shape: { name: "", qualification: "", role: "", photo: "/about/teachers/file.jpg" }
export const teachers: Teacher[] = [];
