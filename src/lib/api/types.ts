export type Role = "candidate" | "recruiter" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
  companyId?: string;
}

export type JobType = "Full-time" | "Part-time" | "Contract" | "Internship";
export type WorkMode = "Remote" | "Hybrid" | "On-site";
export type ExperienceLevel = "Entry" | "Mid" | "Senior" | "Lead";

export interface Company {
  id: string;
  name: string;
  logo: string; // initials or url
  color: string; // token name for avatar bg variety
  industry: string;
  size: string;
  location: string;
  website: string;
  description: string;
}

export interface Job {
  id: string;
  title: string;
  companyId: string;
  company: Company;
  location: string;
  workMode: WorkMode;
  type: JobType;
  experience: ExperienceLevel;
  industry: string;
  salaryMin: number;
  salaryMax: number;
  description: string;
  responsibilities: string[];
  qualifications: string[];
  skills: string[];
  vacancies: number;
  deadline: string;
  postedAt: string;
  status: "active" | "closed" | "expired";
  applicants: number;
}

export type ApplicationStatus =
  | "Applied"
  | "Under Review"
  | "Shortlisted"
  | "Interview Scheduled"
  | "Selected"
  | "Rejected"
  | "Withdrawn";

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  "Applied",
  "Under Review",
  "Shortlisted",
  "Interview Scheduled",
  "Selected",
  "Rejected",
  "Withdrawn",
];

export interface Application {
  id: string;
  jobId: string;
  job: Job;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidateHeadline: string;
  candidateSkills: string[];
  status: ApplicationStatus;
  appliedAt: string;
  interviewAt?: string;
  interviewMode?: Interview["mode"];
  resumeUrl: string;
}

export interface Interview {
  id: string;
  applicationId: string;
  jobTitle: string;
  company: string;
  candidateName: string;
  at: string;
  mode: "Video" | "Phone" | "On-site";
}

export interface Education { school: string; degree: string; year: string }
export interface Experience { company: string; title: string; from: string; to: string; summary: string }

export interface CandidateProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  headline: string;
  location: string;
  about: string;
  avatar?: string;
  resumeName?: string;
  resumeUrl?: string;
  technicalSkills: string[];
  softSkills: string[];
  certifications: string[];
  education: Education[];
  experience: Experience[];
  linkedin: string;
  portfolio: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface JobFilters {
  q?: string;
  location?: string;
  type?: string;
  workMode?: string;
  experience?: string;
  industry?: string;
  companyId?: string;
  minSalary?: number;
  page?: number;
  pageSize?: number;
}

export type JobInput = Omit<Job, "id" | "company" | "postedAt" | "status" | "applicants">;
