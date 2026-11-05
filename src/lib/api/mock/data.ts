import type { Application, CandidateProfile, Company, Job, Notification, User } from "../types";

const day = 86400000;
const now = Date.now();
const iso = (offsetDays: number) => new Date(now + offsetDays * day).toISOString();

export const companies: Company[] = [
  { id: "c1", name: "Northwind Labs", logo: "NL", color: "1", industry: "Software", size: "200-500", location: "Bengaluru", website: "https://northwind.example", description: "Northwind Labs builds developer tooling used by 40,000 engineering teams worldwide." },
  { id: "c2", name: "Kestrel Finance", logo: "KF", color: "2", industry: "Fintech", size: "1000+", location: "Mumbai", website: "https://kestrel.example", description: "Digital banking infrastructure for emerging markets." },
  { id: "c3", name: "Verdant Health", logo: "VH", color: "3", industry: "Healthcare", size: "50-200", location: "Pune", website: "https://verdant.example", description: "Care coordination software for clinics and hospitals." },
  { id: "c4", name: "Orbit Retail", logo: "OR", color: "4", industry: "E-commerce", size: "500-1000", location: "Delhi NCR", website: "https://orbit.example", description: "Omnichannel retail platform powering 3,000 brands." },
  { id: "c5", name: "Halcyon Studio", logo: "HS", color: "5", industry: "Design", size: "10-50", location: "Remote", website: "https://halcyon.example", description: "An independent product design studio." },
  { id: "c6", name: "Tidewater Energy", logo: "TE", color: "1", industry: "Energy", size: "1000+", location: "Hyderabad", website: "https://tidewater.example", description: "Grid-scale renewable storage and analytics." },
];

const seeds: Array<[string, string, Job["location"], Job["workMode"], Job["type"], Job["experience"], number, number, string[]]> = [
  ["Senior Frontend Engineer", "c1", "Bengaluru", "Hybrid", "Full-time", "Senior", 28, 42, ["React", "TypeScript", "GraphQL"]],
  ["Backend Engineer (Go)", "c1", "Remote", "Remote", "Full-time", "Mid", 18, 30, ["Go", "PostgreSQL", "Kubernetes"]],
  ["Product Designer", "c5", "Remote", "Remote", "Contract", "Mid", 14, 24, ["Figma", "Prototyping", "UX Research"]],
  ["Data Analyst", "c2", "Mumbai", "On-site", "Full-time", "Entry", 7, 12, ["SQL", "Python", "Tableau"]],
  ["Engineering Manager", "c2", "Mumbai", "Hybrid", "Full-time", "Lead", 45, 65, ["Leadership", "Java", "System Design"]],
  ["Mobile Developer (React Native)", "c4", "Delhi NCR", "Hybrid", "Full-time", "Mid", 16, 26, ["React Native", "TypeScript", "iOS"]],
  ["Clinical Data Specialist", "c3", "Pune", "On-site", "Full-time", "Mid", 9, 15, ["Healthcare", "Excel", "HIPAA"]],
  ["DevOps Engineer", "c6", "Hyderabad", "Hybrid", "Full-time", "Senior", 25, 38, ["AWS", "Terraform", "CI/CD"]],
  ["Marketing Intern", "c4", "Delhi NCR", "On-site", "Internship", "Entry", 2, 3, ["Content", "SEO", "Social Media"]],
  ["Machine Learning Engineer", "c6", "Remote", "Remote", "Full-time", "Senior", 35, 55, ["Python", "PyTorch", "MLOps"]],
  ["QA Automation Engineer", "c3", "Pune", "Hybrid", "Full-time", "Mid", 10, 18, ["Playwright", "JavaScript", "API Testing"]],
  ["Customer Success Lead", "c1", "Bengaluru", "On-site", "Full-time", "Lead", 20, 30, ["Communication", "SaaS", "CRM"]],
  ["UI Engineer (Part-time)", "c5", "Remote", "Remote", "Part-time", "Mid", 8, 12, ["CSS", "React", "Accessibility"]],
  ["Security Analyst", "c2", "Mumbai", "Hybrid", "Full-time", "Mid", 15, 24, ["SIEM", "Networking", "Incident Response"]],
  ["Full Stack Developer", "c4", "Delhi NCR", "Remote", "Full-time", "Entry", 8, 14, ["Node.js", "React", "MongoDB"]],
  ["Technical Writer", "c1", "Remote", "Remote", "Contract", "Mid", 9, 14, ["Documentation", "APIs", "Markdown"]],
];

export const jobs: Job[] = seeds.map(([title, companyId, location, workMode, type, experience, min, max, skills], i) => {
  const company = companies.find((c) => c.id === companyId)!;
  return {
    id: `j${i + 1}`,
    title,
    companyId,
    company,
    location,
    workMode,
    type,
    experience,
    industry: company.industry,
    salaryMin: min * 100000,
    salaryMax: max * 100000,
    description: `${company.name} is hiring a ${title} to help shape the next chapter of our product. You'll work with a small, senior team that ships weekly and owns problems end to end.`,
    responsibilities: [
      "Own features from design review through production rollout",
      "Collaborate with product, design and data partners",
      "Raise the quality bar through reviews and mentoring",
      "Measure impact and iterate based on real usage",
    ],
    qualifications: [
      `${experience === "Entry" ? "0-2" : experience === "Mid" ? "2-5" : "5+"} years of relevant experience`,
      "Clear written and verbal communication",
      "Bachelor's degree or equivalent practical experience",
    ],
    skills,
    vacancies: (i % 3) + 1,
    deadline: iso(10 + i * 2),
    postedAt: iso(-i - 1),
    status: i === 15 ? "closed" : "active",
    applicants: 12 + ((i * 7) % 40),
  };
});

export const users: User[] = [
  { id: "u1", name: "Aarav Mehta", email: "candidate@demo.com", role: "candidate" },
  { id: "u2", name: "Priya Nair", email: "recruiter@demo.com", role: "recruiter", companyId: "c1" },
  { id: "u3", name: "Admin User", email: "admin@demo.com", role: "admin" },
  { id: "u4", name: "Riya Kapoor", email: "riya@demo.com", role: "candidate" },
  { id: "u5", name: "Kabir Singh", email: "kabir@demo.com", role: "candidate" },
  { id: "u6", name: "Neha Iyer", email: "neha@demo.com", role: "candidate" },
  { id: "u7", name: "Vikram Rao", email: "vikram@kestrel.example", role: "recruiter", companyId: "c2" },
];

export const profile: CandidateProfile = {
  id: "u1",
  name: "Aarav Mehta",
  email: "candidate@demo.com",
  phone: "+91 98765 43210",
  headline: "Frontend Engineer · React & TypeScript",
  location: "Bengaluru, India",
  about: "Frontend engineer with 4 years building fast, accessible web apps for SaaS products.",
  resumeName: "Aarav_Mehta_Resume.pdf",
  technicalSkills: ["React", "TypeScript", "Node.js", "Tailwind CSS"],
  softSkills: ["Communication", "Ownership"],
  certifications: ["AWS Cloud Practitioner"],
  education: [{ school: "VIT Vellore", degree: "B.Tech, Computer Science", year: "2020" }],
  experience: [
    { company: "Pixelwise", title: "Frontend Engineer", from: "2022", to: "Present", summary: "Led migration to a component library used across 6 products." },
    { company: "Quantum Apps", title: "Junior Developer", from: "2020", to: "2022", summary: "Built customer dashboards in React." },
  ],
  linkedin: "https://linkedin.com/in/aarav",
  portfolio: "",
};

const candidates = [
  { id: "u1", name: "Aarav Mehta", email: "candidate@demo.com", headline: "Frontend Engineer", skills: ["React", "TypeScript"] },
  { id: "u4", name: "Riya Kapoor", email: "riya@demo.com", headline: "Full Stack Developer", skills: ["Node.js", "React", "AWS"] },
  { id: "u5", name: "Kabir Singh", email: "kabir@demo.com", headline: "Backend Engineer", skills: ["Go", "PostgreSQL"] },
  { id: "u6", name: "Neha Iyer", email: "neha@demo.com", headline: "Product Designer", skills: ["Figma", "UX Research"] },
];

const appSeeds: Array<[string, number, Application["status"], number]> = [
  ["u1", 0, "Interview Scheduled", -3],
  ["u1", 5, "Under Review", -5],
  ["u1", 1, "Shortlisted", -8],
  ["u1", 3, "Rejected", -12],
  ["u1", 9, "Applied", -1],
  ["u1", 14, "Applied", -2],
  ["u1", 10, "Withdrawn", -20],
  ["u4", 0, "Applied", -2],
  ["u5", 0, "Shortlisted", -4],
  ["u6", 2, "Under Review", -3],
  ["u5", 1, "Applied", -1],
  ["u4", 11, "Selected", -15],
  ["u6", 0, "Under Review", -6],
];

export const applications: Application[] = appSeeds.map(([cid, jIdx, status, offset], i) => {
  const c = candidates.find((x) => x.id === cid)!;
  return {
    id: `a${i + 1}`,
    jobId: jobs[jIdx].id,
    job: jobs[jIdx],
    candidateId: c.id,
    candidateName: c.name,
    candidateEmail: c.email,
    candidateHeadline: c.headline,
    candidateSkills: c.skills,
    status,
    appliedAt: iso(offset),
    interviewAt: status === "Interview Scheduled" ? iso(2) : undefined,
    resumeUrl: "#",
  };
});

export const savedJobIds = new Set<string>(["j2", "j8", "j10"]);
export const recentlyViewed: string[] = ["j1", "j6", "j8"];

export const notifications: Notification[] = [
  { id: "n1", title: "Interview scheduled", body: "Northwind Labs scheduled a video interview for Senior Frontend Engineer.", createdAt: iso(-0.2), read: false },
  { id: "n2", title: "You were shortlisted", body: "Backend Engineer (Go) — your application moved to Shortlisted.", createdAt: iso(-1), read: false },
  { id: "n3", title: "New jobs match your profile", body: "5 new React roles were posted this week.", createdAt: iso(-2), read: true },
];
