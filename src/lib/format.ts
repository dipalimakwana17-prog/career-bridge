import { formatDistanceToNow, format } from "date-fns";

export const lpa = (n: number) => `₹${(n / 100000).toFixed(0)}L`;
export const salaryRange = (min: number, max: number) => `${lpa(min)} – ${lpa(max)} / yr`;
export const ago = (iso: string) => formatDistanceToNow(new Date(iso), { addSuffix: true });
export const dateTime = (iso: string) => format(new Date(iso), "EEE, d MMM · h:mm a");
export const date = (iso: string) => format(new Date(iso), "d MMM yyyy");

export function profileCompletion(p: {
  avatar?: string; resumeName?: string; about: string; headline: string; phone: string;
  technicalSkills: string[]; education: unknown[]; experience: unknown[]; certifications: string[]; linkedin: string; portfolio: string;
}) {
  const checks = [!!p.avatar, !!p.resumeName, !!p.about, !!p.headline, !!p.phone, p.technicalSkills.length > 0,
    p.education.length > 0, p.experience.length > 0, p.certifications.length > 0, !!p.linkedin, !!p.portfolio];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
