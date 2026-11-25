import { supabase } from "@/integrations/supabase/client";
import type { Json, Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import type {
  Application,
  ApplicationStatus,
  CandidateProfile,
  Company,
  Education,
  Experience,
  Interview,
  Job,
  JobFilters,
  JobInput,
  Notification,
  Paginated,
  Role,
  User,
} from "./types";

type CompanyRecord = Tables<"companies">;
type JobRecord = Tables<"jobs"> & { company: CompanyRecord | null };
type ApplicationRecord = Tables<"applications"> & {
  job: JobRecord | null;
  candidate: Pick<Tables<"users">, "full_name" | "email"> | null;
};

const COMPANY_SELECT = "company_id,owner_id,company_name,company_logo,color,industry,size,location,website,description,created_at,updated_at" as const;
const JOB_SELECT = `job_id,employer_id,company_id,job_title,company_name,location,salary,salary_min,salary_max,job_description,responsibilities,qualifications,skills,experience_level,job_type,work_mode,industry,vacancies,deadline,status,created_at,updated_at,company:companies!jobs_company_id_fkey(${COMPANY_SELECT})` as const;
const APPLICATION_SELECT = `application_id,user_id,job_id,resume_url,application_status,applied_at,interview_at,interview_mode,updated_at,job:jobs!applications_job_id_fkey(${JOB_SELECT}),candidate:users!applications_user_id_fkey(full_name,email)` as const;

function raise(error: unknown, fallback = "Something went wrong. Please try again."): never {
  const e = error as { message?: string; code?: string } | null;
  if (e?.code === "23505") throw new Error("You already have an active application for this job.");
  if (e?.code === "42501") throw new Error("You don't have permission to do that.");
  throw new Error(e?.message || fallback);
}

async function requireUser() {
  const { data, error } = await supabase.auth.getSession();
  if (error) raise(error);
  if (!data.session?.user) throw new Error("Please sign in to continue.");
  return data.session.user;
}

const dbRole = (role: Role) => role === "candidate" ? "student" : role === "recruiter" ? "employer" : "admin";
const appRole = (role: string): Role => role === "student" ? "candidate" : role === "employer" ? "recruiter" : "admin";

async function accountFor(userId: string, fallbackEmail = ""): Promise<User> {
  const [accountResult, rolesResult, companyResult] = await Promise.all([
    supabase.from("users").select("user_id,full_name,email").eq("user_id", userId).single(),
    supabase.from("user_roles").select("role").eq("user_id", userId),
    supabase.from("companies").select("company_id").eq("owner_id", userId).maybeSingle(),
  ]);
  if (accountResult.error) raise(accountResult.error, "Your account record could not be loaded.");
  if (rolesResult.error) raise(rolesResult.error);
  const roles = rolesResult.data?.map((r) => r.role) ?? [];
  const role = roles.includes("admin") ? "admin" : roles.includes("employer") ? "employer" : roles.includes("student") ? "student" : null;
  if (!role) throw new Error("Your account setup is incomplete. Please contact the administrator.");
  return {
    id: accountResult.data.user_id,
    name: accountResult.data.full_name,
    email: accountResult.data.email || fallbackEmail,
    role: appRole(role),
    companyId: companyResult.data?.company_id,
  };
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "CO";
}

async function mapCompany(row: CompanyRecord): Promise<Company> {
  let logo = initials(row.company_name);
  if (row.company_logo) {
    if (/^https?:\/\//.test(row.company_logo)) {
      logo = row.company_logo;
    } else {
      const { data, error } = await supabase.storage.from("company-logos").createSignedUrl(row.company_logo, 3600);
      if (!error && data?.signedUrl) logo = data.signedUrl;
    }
  }
  return {
    id: row.company_id,
    name: row.company_name,
    logo,
    color: row.color,
    industry: row.industry,
    size: row.size,
    location: row.location,
    website: row.website,
    description: row.description,
  };
}

async function mapJob(row: JobRecord): Promise<Job> {
  const companyRow = row.company ?? {
    company_id: row.company_id,
    owner_id: row.employer_id,
    company_name: row.company_name,
    company_logo: "",
    color: "1",
    industry: row.industry,
    size: "",
    location: row.location,
    website: "",
    description: "",
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
  const [company, countResult] = await Promise.all([
    mapCompany(companyRow),
    supabase.rpc("job_applicant_count", { _job_id: row.job_id }),
  ]);
  return {
    id: row.job_id,
    title: row.job_title,
    companyId: row.company_id,
    company,
    location: row.location,
    workMode: row.work_mode as Job["workMode"],
    type: row.job_type as Job["type"],
    experience: row.experience_level as Job["experience"],
    industry: row.industry,
    salaryMin: row.salary_min,
    salaryMax: row.salary_max,
    description: row.job_description,
    responsibilities: row.responsibilities,
    qualifications: row.qualifications,
    skills: row.skills,
    vacancies: row.vacancies,
    deadline: row.deadline,
    postedAt: row.created_at,
    status: row.status as Job["status"],
    applicants: countResult.error ? 0 : Number(countResult.data ?? 0),
  };
}

export const fromDbStatus = (status: string): ApplicationStatus =>
  status === "Pending" ? "Applied" : status === "Reviewed" ? "Under Review" : status === "Accepted" ? "Selected" : status as ApplicationStatus;
export const toDbStatus = (status: ApplicationStatus) =>
  status === "Applied" ? "Pending" : status === "Under Review" ? "Reviewed" : status === "Selected" ? "Accepted" : status;

async function mapApplications(rows: ApplicationRecord[]): Promise<Application[]> {
  const userIds = [...new Set(rows.map((row) => row.user_id))];
  const profilesResult = userIds.length
    ? await supabase.from("profiles").select("user_id,headline,technical_skills").in("user_id", userIds)
    : { data: [], error: null };
  if (profilesResult.error) raise(profilesResult.error);
  const profiles = new Map((profilesResult.data ?? []).map((p) => [p.user_id, p]));
  return Promise.all(rows.map(async (row) => {
    if (!row.job) throw new Error("A job linked to this application is no longer available.");
    const profile = profiles.get(row.user_id);
    return {
      id: row.application_id,
      jobId: row.job_id,
      job: await mapJob(row.job),
      candidateId: row.user_id,
      candidateName: row.candidate?.full_name ?? "Candidate",
      candidateEmail: row.candidate?.email ?? "",
      candidateHeadline: profile?.headline ?? "",
      candidateSkills: profile?.technical_skills ?? [],
      status: fromDbStatus(row.application_status),
      appliedAt: row.applied_at,
      interviewAt: row.interview_at ?? undefined,
      interviewMode: row.interview_mode as Interview["mode"] | undefined,
      resumeUrl: row.resume_url ?? "",
    };
  }));
}

async function applicationById(id: string) {
  const { data, error } = await supabase.from("applications").select(APPLICATION_SELECT).eq("application_id", id).single();
  if (error) raise(error, "Application not found.");
  const apps = await mapApplications([data as unknown as ApplicationRecord]);
  if (!apps[0]) throw new Error("Application not found.");
  return apps[0];
}

function jobFields(body: Partial<Job> | JobInput): TablesUpdate<"jobs"> {
  const fields: TablesUpdate<"jobs"> = {};
  if (body.title !== undefined) fields.job_title = body.title;
  if (body.location !== undefined) fields.location = body.location;
  if (body.description !== undefined) fields.job_description = body.description;
  if (body.responsibilities !== undefined) fields.responsibilities = body.responsibilities;
  if (body.qualifications !== undefined) fields.qualifications = body.qualifications;
  if (body.skills !== undefined) fields.skills = body.skills;
  if (body.experience !== undefined) fields.experience_level = body.experience;
  if (body.type !== undefined) fields.job_type = body.type;
  if (body.workMode !== undefined) fields.work_mode = body.workMode;
  if (body.industry !== undefined) fields.industry = body.industry;
  if (body.vacancies !== undefined) fields.vacancies = body.vacancies;
  if (body.deadline !== undefined) fields.deadline = new Date(body.deadline).toISOString();
  if ("status" in body && body.status !== undefined) fields.status = body.status;
  if (body.salaryMin !== undefined) fields.salary_min = body.salaryMin;
  if (body.salaryMax !== undefined) fields.salary_max = body.salaryMax;
  if (body.salaryMin !== undefined || body.salaryMax !== undefined) {
    fields.salary = `${body.salaryMin ?? 0}-${body.salaryMax ?? 0}`;
  }
  return fields;
}

export const authService = {
  me: async (): Promise<User | null> => {
    const { data, error } = await supabase.auth.getUser();
    if (error) {
      if (error.message.toLowerCase().includes("auth session missing")) return null;
      raise(error);
    }
    if (!data.user) return null;
    return accountFor(data.user.id, data.user.email ?? "");
  },
  login: async (body: { email: string; password: string; role: Role }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email: body.email, password: body.password });
    if (error) raise(error, "Invalid email or password.");
    if (!data.session || !data.user) throw new Error("Sign in failed. Please try again.");
    try {
      const user = await accountFor(data.user.id, data.user.email ?? body.email);
      if (user.role !== body.role) {
        const expected = user.role === "candidate" ? "Job seeker" : user.role === "recruiter" ? "Employer" : "Admin";
        throw new Error(`This is an ${expected.toLowerCase()} account. Choose the ${expected} tab to sign in.`);
      }
      return { token: data.session.access_token, user };
    } catch (error) {
      await supabase.auth.signOut();
      throw error;
    }
  },
  register: async (body: { name: string; email: string; password: string; role: Role; companyName?: string }) => {
    if (body.role === "admin") throw new Error("Admin accounts cannot be created through public registration.");
    const { data, error } = await supabase.auth.signUp({
      email: body.email,
      password: body.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: body.name,
          role: dbRole(body.role),
          company_name: body.companyName ?? "",
        },
      },
    });
    if (error) raise(error, "Could not create your account.");
    if (!data.user) throw new Error("Could not create your account.");
    return {
      token: data.session?.access_token ?? "",
      user: {
        id: data.user.id,
        name: body.name,
        email: body.email,
        role: body.role,
      } satisfies User,
      requiresConfirmation: !data.session,
    };
  },
  changePassword: async (body: { current: string; next: string }) => {
    const { error } = await supabase.auth.updateUser({ password: body.next, current_password: body.current });
    if (error) raise(error, "Could not change your password.");
    return { ok: true as const };
  },
  deactivate: async (): Promise<{ ok: true }> => {
    throw new Error("Account deletion must be completed by an administrator.");
  },
};

export const jobService = {
  list: async (filters: JobFilters): Promise<Paginated<Job>> => {
    const page = Math.max(1, filters.page ?? 1);
    const pageSize = Math.min(50, Math.max(1, filters.pageSize ?? 8));
    let query = supabase.from("jobs").select(JOB_SELECT, { count: "exact" }).eq("status", "active");
    const q = filters.q?.trim();
    if (q) {
      const term = q.replace(/[%(),]/g, " ").trim();
      if (term) query = query.or(`job_title.ilike.%${term}%,company_name.ilike.%${term}%,job_description.ilike.%${term}%`);
    }
    if (filters.location) query = query.ilike("location", `%${filters.location.replace(/[%(),]/g, " ")}%`);
    if (filters.type) query = query.eq("job_type", filters.type);
    if (filters.workMode) query = query.eq("work_mode", filters.workMode);
    if (filters.experience) query = query.eq("experience_level", filters.experience);
    if (filters.industry) query = query.eq("industry", filters.industry);
    if (filters.companyId) query = query.eq("company_id", filters.companyId);
    if (filters.minSalary !== undefined) query = query.gte("salary_max", filters.minSalary);
    const { data, error, count } = await query.order("created_at", { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1);
    if (error) raise(error, "Jobs could not be loaded.");
    return { items: await Promise.all((data as unknown as JobRecord[]).map(mapJob)), total: count ?? 0, page, pageSize };
  },
  get: async (id: string): Promise<Job> => {
    const { data, error } = await supabase.from("jobs").select(JOB_SELECT).eq("job_id", id).single();
    if (error) raise(error, "Job not found or no longer available.");
    return mapJob(data as unknown as JobRecord);
  },
  mine: async (): Promise<Job[]> => {
    const user = await requireUser();
    const { data, error } = await supabase.from("jobs").select(JOB_SELECT).eq("employer_id", user.id).order("created_at", { ascending: false });
    if (error) raise(error);
    return Promise.all((data as unknown as JobRecord[]).map(mapJob));
  },
  create: async (body: JobInput): Promise<Job> => {
    const user = await requireUser();
    const { data: company, error: companyError } = await supabase.from("companies").select("company_id,company_name,industry").eq("owner_id", user.id).single();
    if (companyError) raise(companyError, "Set up your company before posting a job.");
    const fields = jobFields(body);
    const insert: TablesInsert<"jobs"> = {
      ...fields,
      employer_id: user.id,
      company_id: company.company_id,
      company_name: company.company_name,
      job_title: body.title,
      location: body.location,
      job_description: body.description,
      experience_level: body.experience,
      job_type: body.type,
      work_mode: body.workMode,
      industry: body.industry || company.industry,
      deadline: new Date(body.deadline).toISOString(),
      status: "active",
    };
    const { data, error } = await supabase.from("jobs").insert(insert).select(JOB_SELECT).single();
    if (error) raise(error, "The job could not be posted.");
    return mapJob(data as unknown as JobRecord);
  },
  update: async (id: string, body: Partial<Job>): Promise<Job> => {
    const user = await requireUser();
    const { data, error } = await supabase.from("jobs").update(jobFields(body)).eq("job_id", id).eq("employer_id", user.id).select(JOB_SELECT).single();
    if (error) raise(error, "The job could not be updated.");
    return mapJob(data as unknown as JobRecord);
  },
  remove: async (id: string): Promise<{ ok: true }> => {
    const user = await requireUser();
    const { data, error } = await supabase.from("jobs").delete().eq("job_id", id).eq("employer_id", user.id).select("job_id");
    if (error) raise(error, "The job could not be deleted.");
    if (!data?.length) throw new Error("Job not found or you don't have permission to delete it.");
    return { ok: true };
  },
};

export const applicationService = {
  mine: async (): Promise<Application[]> => {
    const user = await requireUser();
    const { data, error } = await supabase.from("applications").select(APPLICATION_SELECT).eq("user_id", user.id).order("applied_at", { ascending: false });
    if (error) raise(error);
    return mapApplications(data as unknown as ApplicationRecord[]);
  },
  apply: async (jobId: string): Promise<Application> => {
    const user = await requireUser();
    const { data: profile, error: profileError } = await supabase.from("profiles").select("resume_url").eq("user_id", user.id).single();
    if (profileError) raise(profileError, "Complete your profile before applying.");
    const { data, error } = await supabase.from("applications").insert({ job_id: jobId, user_id: user.id, resume_url: profile.resume_url }).select("application_id").single();
    if (error) raise(error, "Your application could not be sent.");
    return applicationById(data.application_id);
  },
  withdraw: async (id: string): Promise<Application> => {
    const user = await requireUser();
    const { error } = await supabase.from("applications").update({ application_status: "Withdrawn" }).eq("application_id", id).eq("user_id", user.id);
    if (error) raise(error);
    return applicationById(id);
  },
  forRecruiter: async (jobId?: string): Promise<Application[]> => {
    const user = await requireUser();
    const { data: jobs, error: jobsError } = await supabase.from("jobs").select("job_id").eq("employer_id", user.id);
    if (jobsError) raise(jobsError);
    const ids = jobs?.map((j) => j.job_id).filter((id) => !jobId || id === jobId) ?? [];
    if (!ids.length) return [];
    const { data, error } = await supabase.from("applications").select(APPLICATION_SELECT).in("job_id", ids).order("applied_at", { ascending: false });
    if (error) raise(error);
    return mapApplications(data as unknown as ApplicationRecord[]);
  },
  updateStatus: async (id: string, status: ApplicationStatus): Promise<Application> => {
    const { error } = await supabase.from("applications").update({ application_status: toDbStatus(status) }).eq("application_id", id);
    if (error) raise(error, "The application status could not be updated.");
    return applicationById(id);
  },
  scheduleInterview: async (id: string, body: { at: string; mode: Interview["mode"] }): Promise<Application> => {
    const { error } = await supabase.from("applications").update({
      application_status: "Interview Scheduled",
      interview_at: new Date(body.at).toISOString(),
      interview_mode: body.mode,
    }).eq("application_id", id);
    if (error) raise(error, "The interview could not be scheduled.");
    return applicationById(id);
  },
  resumeUrl: async (path: string) => {
    if (!path) throw new Error("No résumé was attached to this application.");
    const { data, error } = await supabase.storage.from("resumes").createSignedUrl(path, 300);
    if (error || !data?.signedUrl) raise(error, "The résumé could not be opened.");
    return data.signedUrl;
  },
};

export const savedService = {
  list: async (): Promise<Job[]> => {
    const user = await requireUser();
    const { data, error } = await supabase.from("saved_jobs").select(`job:jobs!saved_jobs_job_id_fkey(${JOB_SELECT})`).eq("user_id", user.id).order("created_at", { ascending: false });
    if (error) raise(error);
    const rows = data as unknown as Array<{ job: JobRecord | null }>;
    return Promise.all(rows.flatMap((row) => row.job ? [mapJob(row.job)] : []));
  },
  toggle: async (jobId: string): Promise<{ saved: boolean }> => {
    const user = await requireUser();
    const { data: existing, error: readError } = await supabase.from("saved_jobs").select("job_id").eq("user_id", user.id).eq("job_id", jobId).maybeSingle();
    if (readError) raise(readError);
    if (existing) {
      const { error } = await supabase.from("saved_jobs").delete().eq("user_id", user.id).eq("job_id", jobId);
      if (error) raise(error);
      return { saved: false };
    }
    const { error } = await supabase.from("saved_jobs").insert({ user_id: user.id, job_id: jobId });
    if (error) raise(error);
    return { saved: true };
  },
};

export const profileService = {
  get: async (): Promise<CandidateProfile> => {
    const user = await requireUser();
    const [profileResult, accountResult] = await Promise.all([
      supabase.from("profiles").select("*").eq("user_id", user.id).single(),
      supabase.from("users").select("full_name,email").eq("user_id", user.id).single(),
    ]);
    if (profileResult.error) raise(profileResult.error);
    if (accountResult.error) raise(accountResult.error);
    const p = profileResult.data;
    return {
      id: p.user_id,
      name: accountResult.data.full_name,
      email: accountResult.data.email,
      phone: p.phone,
      headline: p.headline,
      location: p.location,
      about: p.about,
      resumeName: p.resume_name ?? undefined,
      resumeUrl: p.resume_url ?? undefined,
      technicalSkills: p.technical_skills,
      softSkills: p.soft_skills,
      certifications: p.certifications,
      education: Array.isArray(p.education) ? p.education as unknown as Education[] : [],
      experience: Array.isArray(p.experience) ? p.experience as unknown as Experience[] : [],
      linkedin: p.linkedin,
      portfolio: p.portfolio,
    };
  },
  update: async (body: Partial<CandidateProfile>): Promise<CandidateProfile> => {
    const user = await requireUser();
    if (body.name !== undefined) {
      const { error } = await supabase.from("users").update({ full_name: body.name }).eq("user_id", user.id);
      if (error) raise(error);
    }
    const fields: TablesUpdate<"profiles"> = {};
    if (body.phone !== undefined) fields.phone = body.phone;
    if (body.headline !== undefined) fields.headline = body.headline;
    if (body.location !== undefined) fields.location = body.location;
    if (body.about !== undefined) fields.about = body.about;
    if (body.technicalSkills !== undefined) fields.technical_skills = body.technicalSkills;
    if (body.softSkills !== undefined) fields.soft_skills = body.softSkills;
    if (body.certifications !== undefined) fields.certifications = body.certifications;
    if (body.education !== undefined) fields.education = body.education as unknown as Json;
    if (body.experience !== undefined) fields.experience = body.experience as unknown as Json;
    if (body.linkedin !== undefined) fields.linkedin = body.linkedin;
    if (body.portfolio !== undefined) fields.portfolio = body.portfolio;
    if (Object.keys(fields).length) {
      const { error } = await supabase.from("profiles").update(fields).eq("user_id", user.id);
      if (error) raise(error, "Your profile could not be saved.");
    }
    return profileService.get();
  },
  uploadResume: async (file: File): Promise<CandidateProfile> => {
    const user = await requireUser();
    const allowed = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    if (!allowed.includes(file.type)) throw new Error("Upload a PDF, DOC, or DOCX résumé.");
    if (file.size > 5 * 1024 * 1024) throw new Error("Your résumé must be 5 MB or smaller.");
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const path = `${user.id}/${crypto.randomUUID()}-${safeName}`;
    const { error } = await supabase.storage.from("resumes").upload(path, file, { contentType: file.type, upsert: false });
    if (error) raise(error, "Your résumé could not be uploaded.");
    const { error: updateError } = await supabase.from("profiles").update({ resume_url: path, resume_name: file.name }).eq("user_id", user.id);
    if (updateError) raise(updateError, "The résumé uploaded, but your profile could not be updated.");
    return profileService.get();
  },
};

export const companyService = {
  mine: async (): Promise<Company> => {
    const user = await requireUser();
    const { data, error } = await supabase.from("companies").select(COMPANY_SELECT).eq("owner_id", user.id).single();
    if (error) raise(error, "Company not found.");
    return mapCompany(data);
  },
  update: async (body: Partial<Company>): Promise<Company> => {
    const user = await requireUser();
    const fields: TablesUpdate<"companies"> = {};
    if (body.name !== undefined) fields.company_name = body.name;
    if (body.industry !== undefined) fields.industry = body.industry;
    if (body.size !== undefined) fields.size = body.size;
    if (body.location !== undefined) fields.location = body.location;
    if (body.website !== undefined) fields.website = body.website;
    if (body.description !== undefined) fields.description = body.description;
    if (body.color !== undefined) fields.color = body.color;
    const { error } = await supabase.from("companies").update(fields).eq("owner_id", user.id);
    if (error) raise(error, "Your company could not be saved.");
    return companyService.mine();
  },
  uploadLogo: async (file: File): Promise<Company> => {
    const user = await requireUser();
    if (!file.type.startsWith("image/")) throw new Error("Choose an image file for your logo.");
    if (file.size > 2 * 1024 * 1024) throw new Error("Your logo must be 2 MB or smaller.");
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const path = `${user.id}/${crypto.randomUUID()}-${safeName}`;
    const { error } = await supabase.storage.from("company-logos").upload(path, file, { contentType: file.type, upsert: false });
    if (error) raise(error, "Your logo could not be uploaded.");
    const { error: updateError } = await supabase.from("companies").update({ company_logo: path }).eq("owner_id", user.id);
    if (updateError) raise(updateError);
    return companyService.mine();
  },
  list: async (): Promise<Company[]> => {
    const { data, error } = await supabase.from("companies").select(COMPANY_SELECT).order("company_name");
    if (error) raise(error);
    return Promise.all(data.map(mapCompany));
  },
};

export const interviewService = {
  list: async (): Promise<Interview[]> => {
    const user = await authService.me();
    if (!user) throw new Error("Please sign in to continue.");
    const apps = user.role === "candidate" ? await applicationService.mine() : await applicationService.forRecruiter();
    return apps.filter((a) => a.status === "Interview Scheduled" && a.interviewAt).map((a) => ({
      id: `interview-${a.id}`,
      applicationId: a.id,
      jobTitle: a.job.title,
      company: a.job.company.name,
      candidateName: a.candidateName,
      at: a.interviewAt!,
      mode: a.interviewMode ?? "Video",
    }));
  },
};

export const notificationService = {
  list: async (): Promise<Notification[]> => {
    const user = await requireUser();
    const { data, error } = await supabase.from("notifications").select("id,title,body,read,created_at").eq("user_id", user.id).order("created_at", { ascending: false });
    if (error) raise(error);
    return data.map((n) => ({ id: n.id, title: n.title, body: n.body, read: n.read, createdAt: n.created_at }));
  },
  readAll: async (): Promise<{ ok: true }> => {
    const user = await requireUser();
    const { error } = await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
    if (error) raise(error);
    return { ok: true };
  },
  send: async (body: { candidateId: string; title: string; body: string }): Promise<{ ok: true }> => {
    const { error } = await supabase.from("notifications").insert({ user_id: body.candidateId, title: body.title, body: body.body });
    if (error) raise(error, "The notification could not be sent.");
    return { ok: true };
  },
};

export const adminService = {
  stats: async () => {
    const { data, error } = await supabase.rpc("get_admin_stats");
    if (error) raise(error, "Admin statistics could not be loaded.");
    return data as unknown as { users: number; candidates: number; recruiters: number; jobs: number; applications: number; companies: number };
  },
  users: async (): Promise<User[]> => {
    const [usersResult, rolesResult, companiesResult] = await Promise.all([
      supabase.from("users").select("user_id,full_name,email,created_at").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id,role"),
      supabase.from("companies").select("company_id,owner_id"),
    ]);
    if (usersResult.error) raise(usersResult.error);
    if (rolesResult.error) raise(rolesResult.error);
    if (companiesResult.error) raise(companiesResult.error);
    return usersResult.data.map((u) => {
      const roles = rolesResult.data?.filter((r) => r.user_id === u.user_id).map((r) => r.role) ?? [];
      const role = roles.includes("admin") ? "admin" : roles.includes("employer") ? "employer" : "student";
      return {
        id: u.user_id,
        name: u.full_name,
        email: u.email,
        role: appRole(role),
        companyId: companiesResult.data?.find((c) => c.owner_id === u.user_id)?.company_id,
      };
    });
  },
};
