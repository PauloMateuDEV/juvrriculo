import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { auth, db, OperationType, handleFirestoreError } from "./firebaseClient";

export interface CompanyAccount {
  id: number;
  _docId?: string;
  uid?: string;
  company_name: string;
  email: string;
  representative_name?: string;
  phone?: string;
  cnpj?: string;
  segment?: string;
  headline?: string;
  avatar_url?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface PublicStatsSummary {
  total_profiles: number;
  total_jobs: number;
  total_applications: number;
  total_hired: number;
  top_skills: { skill: string; count: number }[];
  updated_at?: string | null;
}

function clampStr(val: unknown, maxLen: number): string {
  if (val === null || val === undefined) return "";
  return String(val).slice(0, maxLen);
}

function clampOptStr(val: unknown, maxLen: number): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s ? s.slice(0, maxLen) : null;
}

export function sanitizeDocId(val: string | number): string {
  const cleaned = String(val || Date.now()).replace(/[^a-zA-Z0-9_-]/g, "_");
  return cleaned.slice(0, 128) || String(Date.now());
}

export function toIsoDateString(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === "string") return val.slice(0, 64);
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === "object" && val !== null && typeof (val as any).toDate === "function") {
    try {
      return (val as any).toDate().toISOString();
    } catch {
      return null;
    }
  }
  if (typeof val === "object" && val !== null && typeof (val as any).seconds === "number") {
    return new Date((val as any).seconds * 1000).toISOString();
  }
  return null;
}

export function parseJsonSafe(val: any, fallback: any = []) {
  if (!val) return fallback;
  if (typeof val === "object") return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

export function formatAndUnpackProfile(row: any, docId?: string) {
  if (!row) return null;

  const rawSkills = parseJsonSafe(row.skills, []);
  const cleanSkills: string[] = [];
  let extraMeta: Record<string, any> = {};

  if (Array.isArray(rawSkills)) {
    for (const item of rawSkills) {
      if (typeof item === "string" && item.trim()) {
        cleanSkills.push(item.trim());
      } else if (item && typeof item === "object" && item.__extra_meta__) {
        extraMeta = { ...extraMeta, ...item.__extra_meta__ };
      }
    }
  }

  const parsedEducation = parseJsonSafe(row.education, []);
  const cleanEducation = Array.isArray(parsedEducation) ? parsedEducation : [];

  const parsedExperiences = parseJsonSafe(row.experiences, []);
  const cleanExperiences = Array.isArray(parsedExperiences) ? parsedExperiences : [];

  const courses =
    Array.isArray(row.courses) && row.courses.length > 0
      ? row.courses
      : parseJsonSafe(row.courses, extraMeta.courses || []);

  const languages =
    Array.isArray(row.languages) && row.languages.length > 0
      ? row.languages
      : parseJsonSafe(row.languages, extraMeta.languages || []);

  const numericId =
    typeof row.id === "number"
      ? row.id
      : Number(docId) && !Number.isNaN(Number(docId))
      ? Number(docId)
      : Date.now();

  return {
    ...row,
    id: numericId,
    _docId: docId || row._docId || String(numericId),
    user_id: typeof row.user_id === "number" ? row.user_id : numericId,
    cnh: row.cnh || extraMeta.cnh || "",
    marital_status: row.marital_status || extraMeta.marital_status || "",
    shift_preference: row.shift_preference || extraMeta.shift_preference || "",
    courses: Array.isArray(courses) ? courses : [],
    languages: Array.isArray(languages) ? languages : [],
    skills: cleanSkills,
    experiences: cleanExperiences,
    education: cleanEducation,
    photo_url: row.photo_url || null,
    created_at: toIsoDateString(row.created_at),
    updated_at: toIsoDateString(row.updated_at) || toIsoDateString(row.synced_at),
  };
}

function normalizeJobDoc(raw: Record<string, any>, docId: string): Record<string, any> {
  const numericId =
    typeof raw.id === "number"
      ? raw.id
      : Number(docId) && !Number.isNaN(Number(docId))
      ? Number(docId)
      : Date.now();

  return {
    ...raw,
    id: numericId,
    _docId: docId,
    requirements: Array.isArray(raw.requirements)
      ? raw.requirements.filter((r: unknown) => typeof r === "string" && r.trim())
      : [],
    paused_by_admin: Boolean(raw.paused_by_admin),
    pause_reason: raw.pause_reason || null,
    paused_at: toIsoDateString(raw.paused_at),
    created_at: toIsoDateString(raw.created_at),
    updated_at: toIsoDateString(raw.updated_at) || toIsoDateString(raw.synced_at),
    deleted_at: toIsoDateString(raw.deleted_at),
  };
}

export function isJobExpired(job: Record<string, any>): boolean {
  if (!job?.deadline || job?.deadline_type === "preenchimento") return false;
  const raw = String(job.deadline).trim();
  if (!raw) return false;
  // Parse YYYY-MM-DD in local time cleanly to avoid timezone off-by-one
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  let endOfDay: Date;
  if (ymd) {
    endOfDay = new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]), 23, 59, 59, 999);
  } else {
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) return false;
    endOfDay = new Date(parsed);
    endOfDay.setHours(23, 59, 59, 999);
  }
  return Date.now() > endOfDay.getTime();
}

function normalizeJobModality(val: unknown): "presencial" | "hibrido" | "remoto" | null {
  const s = String(val || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  if (s === "presencial") return "presencial";
  if (s === "hibrido") return "hibrido";
  if (s === "remoto") return "remoto";
  return null;
}

function normalizeDateField(val: unknown): any {
  if (val === null || val === undefined || val === "") return null;
  if (val instanceof Timestamp) return val;
  if (typeof val === "object" && val !== null && typeof (val as any).toDate === "function") {
    return val;
  }
  if (typeof val === "string") return val.slice(0, 64);
  return null;
}

function normalizeJobForFirestore(
  raw: Record<string, any>,
  docId: string,
  overrides: Record<string, any> = {}
): Record<string, any> {
  const merged = { ...raw, ...overrides };
  const allowedStatuses = ["rascunho", "publicada", "aberta", "pausada", "encerrada", "excluida"];
  const status = allowedStatuses.includes(String(merged.status || ""))
    ? String(merged.status)
    : "publicada";

  const rawReqs = parseJsonSafe(merged.requirements, Array.isArray(merged.requirements) ? merged.requirements : []);
  const cleanReqs = Array.isArray(rawReqs)
    ? rawReqs
        .filter((r: unknown) => typeof r === "string" && r.trim())
        .map((r: string) => r.trim().slice(0, 300))
        .slice(0, 40)
    : [];

  const parsedId = Number(merged.id);
  const docNum = Number(docId);
  const numericId =
    Number.isFinite(parsedId) && parsedId > 0
      ? parsedId
      : Number.isFinite(docNum) && docNum > 0
      ? docNum
      : Date.now();

  const parsedRecruiterId =
    merged.recruiter_id !== null && merged.recruiter_id !== undefined && merged.recruiter_id !== ""
      ? Number(merged.recruiter_id)
      : NaN;

  const rawVac = Number(merged.vacancy_count);
  const vacancyCount =
    Number.isFinite(rawVac) && rawVac >= 1 ? Math.min(9999, Math.floor(rawVac)) : null;

  const ownerUid =
    typeof merged.ownerUid === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(merged.ownerUid)
      ? merged.ownerUid
      : null;

  const createdByUid =
    typeof merged.created_by_uid === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(merged.created_by_uid)
      ? merged.created_by_uid
      : null;

  const createdByRole =
    merged.created_by_role === "admin" || merged.created_by_role === "recruiter"
      ? merged.created_by_role
      : null;

  const benefitsStr = Array.isArray(merged.benefits)
    ? merged.benefits.filter(Boolean).join(", ")
    : merged.benefits;

  const rawDeadline =
    merged.deadline instanceof Timestamp || (merged.deadline && typeof merged.deadline.toDate === "function")
      ? toIsoDateString(merged.deadline)
      : merged.deadline;

  const rawImage = merged.image_url ? String(merged.image_url) : "";
  const cleanImage = rawImage && rawImage.length <= 450000 ? rawImage : null;

  const rawDescription = clampStr(merged.description || "", 8000).trim();
  const normalizedModality = normalizeJobModality(merged.modality);

  return {
    id: numericId,
    recruiter_id: Number.isFinite(parsedRecruiterId) ? parsedRecruiterId : null,
    ownerUid,
    created_by_uid: createdByUid,
    created_by_role: createdByRole,
    company_name: clampStr(merged.company_name || "", 200).trim() || "Empresa",
    title: clampStr(merged.title || "", 200).trim() || "Vaga",
    description: rawDescription || "Descrição não informada.",
    requirements: cleanReqs,
    salary_range: clampOptStr(merged.salary_range, 120),
    location: clampOptStr(merged.location, 200),
    modality: normalizedModality,
    status,
    professional_area: clampOptStr(merged.professional_area, 150),
    opportunity_type: clampOptStr(merged.opportunity_type, 100),
    vacancy_count: vacancyCount,
    experience_required: clampOptStr(merged.experience_required, 120),
    education_required: clampOptStr(merged.education_required, 150),
    city: clampOptStr(merged.city, 120),
    state: clampOptStr(merged.state, 40),
    neighborhood: clampOptStr(merged.neighborhood, 150),
    address: clampOptStr(merged.address, 255),
    address_number: clampOptStr(merged.address_number, 50),
    address_complement: clampOptStr(merged.address_complement, 150),
    work_days: clampOptStr(merged.work_days, 150),
    schedule_info: clampOptStr(merged.schedule_info, 150),
    workload: clampOptStr(merged.workload, 100),
    salary_type: clampOptStr(merged.salary_type, 50),
    salary_periodicity: clampOptStr(merged.salary_periodicity, 50),
    benefits: clampOptStr(benefitsStr, 2000),
    deadline: clampOptStr(rawDeadline, 64),
    deadline_type: clampOptStr(merged.deadline_type, 50),
    start_forecast: clampOptStr(merged.start_forecast, 100),
    whatsapp_contact: clampOptStr(merged.whatsapp_contact, 60),
    email_contact: clampOptStr(merged.email_contact, 255),
    image_url: cleanImage,
    show_salary: merged.show_salary === false || merged.show_salary === 0 ? false : true,
    paused_by_admin: Boolean(merged.paused_by_admin),
    pause_reason: clampOptStr(merged.pause_reason, 500),
    paused_at: normalizeDateField(merged.paused_at),
    created_at: normalizeDateField(merged.created_at) ?? serverTimestamp(),
    updated_at: overrides.updated_at ?? serverTimestamp(),
    deleted_at:
      status === "excluida"
        ? normalizeDateField(merged.deleted_at) ?? new Date().toISOString()
        : null,
  };
}

// ============================================================================
// PUBLIC STATS & METRICS
// ============================================================================

export async function fetchPublicStats(): Promise<PublicStatsSummary> {
  const [summarySnap, jobsSnap] = await Promise.all([
    (async () => {
      try {
        return await getDoc(doc(db, "public_stats", "summary"));
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, "public_stats/summary");
      }
    })(),
    (async () => {
      try {
        const q = query(
          collection(db, "job_requests"),
          where("status", "in", ["publicada", "aberta"])
        );
        return await getDocs(q);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, "job_requests");
      }
    })(),
  ]);

  let activeJobsCount = 0;
  jobsSnap.forEach((d) => {
    const job = normalizeJobDoc(d.data(), d.id);
    if (!job.deleted_at && !isJobExpired(job)) {
      activeJobsCount++;
    }
  });

  if (summarySnap.exists()) {
    const data = summarySnap.data() as Record<string, any>;
    return {
      total_profiles: typeof data.total_profiles === "number" ? data.total_profiles : 40,
      total_jobs: activeJobsCount,
      total_applications: typeof data.total_applications === "number" ? data.total_applications : 0,
      total_hired: typeof data.total_hired === "number" ? data.total_hired : 0,
      top_skills: Array.isArray(data.top_skills) ? data.top_skills : [],
      updated_at: toIsoDateString(data.updated_at),
    };
  }

  return {
    total_profiles: 40,
    total_jobs: activeJobsCount,
    total_applications: 0,
    total_hired: 0,
    top_skills: [],
    updated_at: null,
  };
}

export async function syncPublicStatsSummary(stats: {
  total_profiles: number;
  total_jobs: number;
  total_applications?: number;
  total_hired?: number;
  top_skills?: { skill: string; count: number }[];
}) {
  try {
    await setDoc(
      doc(db, "public_stats", "summary"),
      {
        total_profiles: Math.max(0, Math.floor(stats.total_profiles)),
        total_jobs: Math.max(0, Math.floor(stats.total_jobs)),
        total_applications: Math.max(0, Math.floor(stats.total_applications || 0)),
        total_hired: Math.max(0, Math.floor(stats.total_hired || 0)),
        top_skills: Array.isArray(stats.top_skills) ? stats.top_skills.slice(0, 20) : [],
        updated_at: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, "public_stats/summary");
  }
}

// ============================================================================
// JOBS (job_requests)
// ============================================================================

export async function fetchPublicJobs(filters?: {
  search?: string;
  modality?: string;
  city?: string;
  area?: string;
  opportunity_type?: string;
  experience?: string;
}) {
  let snap;
  try {
    const q = query(
      collection(db, "job_requests"),
      where("status", "in", ["publicada", "aberta"])
    );
    snap = await getDocs(q);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "job_requests");
  }

  let list = snap.docs
    .map((d) => normalizeJobDoc(d.data(), d.id))
    .filter((j) => !j.deleted_at && !isJobExpired(j));

  if (filters) {
    if (filters.modality && filters.modality !== "todos") {
      list = list.filter((j) => j.modality === filters.modality);
    }
    if (filters.city && filters.city !== "todos") {
      list = list.filter(
        (j) => String(j.city || "").toLowerCase() === filters.city!.toLowerCase()
      );
    }
    if (filters.area && filters.area !== "todos") {
      list = list.filter((j) => j.professional_area === filters.area);
    }
    if (filters.opportunity_type && filters.opportunity_type !== "todos") {
      list = list.filter((j) => j.opportunity_type === filters.opportunity_type);
    }
    if (filters.experience && filters.experience !== "todos") {
      list = list.filter((j) => j.experience_required === filters.experience);
    }
    if (filters.search && filters.search.trim()) {
      const q = filters.search.toLowerCase().trim();
      list = list.filter(
        (j) =>
          String(j.title || "").toLowerCase().includes(q) ||
          String(j.company_name || "").toLowerCase().includes(q) ||
          String(j.description || "").toLowerCase().includes(q) ||
          String(j.professional_area || "").toLowerCase().includes(q) ||
          String(j.city || "").toLowerCase().includes(q)
      );
    }
  }

  return list.sort((a, b) => {
    const tA = new Date(a.updated_at || a.created_at || 0).getTime();
    const tB = new Date(b.updated_at || b.created_at || 0).getTime();
    return tB - tA;
  });
}

export async function fetchHomeJobs(maxItems = 12) {
  let snap;
  try {
    const q = query(
      collection(db, "job_requests"),
      where("status", "in", ["publicada", "aberta"]),
      limit(Math.max(maxItems * 2, 24))
    );
    snap = await getDocs(q);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "job_requests");
  }

  return snap.docs
    .map((d) => normalizeJobDoc(d.data(), d.id))
    .filter((j) => !j.deleted_at && !isJobExpired(j))
    .sort((a, b) => {
      const tA = new Date(a.updated_at || a.created_at || 0).getTime();
      const tB = new Date(b.updated_at || b.created_at || 0).getTime();
      return tB - tA;
    })
    .slice(0, maxItems);
}

export async function fetchJobById(jobId: string | number) {
  const safeId = sanitizeDocId(jobId);
  try {
    const direct = await getDoc(doc(db, "job_requests", safeId));
    if (direct.exists()) {
      const job = normalizeJobDoc(direct.data(), direct.id);
      if (!job.deleted_at && job.status !== "excluida") return job;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `job_requests/${safeId}`);
  }

  const numId = Number(jobId);
  if (Number.isFinite(numId) && numId > 0) {
    try {
      const q = query(
        collection(db, "job_requests"),
        where("status", "in", ["publicada", "aberta"])
      );
      const snap = await getDocs(q);
      const matched = snap.docs.find((d) => Number(d.data()?.id) === numId);
      if (matched) {
        const job = normalizeJobDoc(matched.data(), matched.id);
        if (!job.deleted_at && job.status !== "excluida") return job;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, "job_requests");
    }
  }
  return null;
}

export async function fetchCompanyJobs(userUid: string, isAdmin: boolean) {
  let snap;
  try {
    if (isAdmin) {
      snap = await getDocs(collection(db, "job_requests"));
    } else {
      const q = query(collection(db, "job_requests"), where("ownerUid", "==", userUid));
      snap = await getDocs(q);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "job_requests");
  }

  const list = snap.docs
    .map((d) => normalizeJobDoc(d.data(), d.id))
    .filter((j) => j.status !== "excluida" && !j.deleted_at);

  return list.sort((a, b) => {
    const tA = new Date(a.updated_at || a.created_at || 0).getTime();
    const tB = new Date(b.updated_at || b.created_at || 0).getTime();
    return tB - tA;
  });
}

export async function saveJobRequest(
  jobForm: Record<string, any>,
  options: {
    editingJob?: any;
    ownerUid: string;
    recruiterId?: number;
    isAdmin?: boolean;
  }
) {
  const { editingJob, ownerUid, recruiterId, isAdmin } = options;
  const isEditing = Boolean(editingJob);
  const numericId = editingJob?.id ? Number(editingJob.id) : Math.floor(10000 + Math.random() * 89000);
  const docId = sanitizeDocId(editingJob?._docId || editingJob?.id || numericId);

  const cleanTitle = clampStr(jobForm.title || "", 200).trim();
  const cleanDescription = clampStr(jobForm.description || "", 8000).trim();
  const modality = normalizeJobModality(jobForm.modality);

  if (!cleanTitle) {
    throw new Error("Informe o título da vaga.");
  }
  if (!cleanDescription) {
    throw new Error("Informe a descrição da vaga.");
  }
  if (!modality) {
    throw new Error("Selecione a modalidade de trabalho.");
  }

  const allowedStatuses = ["rascunho", "publicada", "aberta", "pausada", "encerrada", "excluida"];
  const status = allowedStatuses.includes(String(jobForm.status || ""))
    ? String(jobForm.status)
    : "publicada";

  // Bind company ownership, authorship, and responsible company_name from server-verified records
  const actorUid = auth.currentUser?.uid || ownerUid;
  const targetOwnerCandidate =
    isAdmin &&
    typeof jobForm.target_owner_uid === "string" &&
    /^[a-zA-Z0-9_-]{1,128}$/.test(jobForm.target_owner_uid.trim())
      ? jobForm.target_owner_uid.trim()
      : null;
  const targetRecruiterCandidate =
    isAdmin &&
    jobForm.target_recruiter_id !== undefined &&
    jobForm.target_recruiter_id !== null &&
    jobForm.target_recruiter_id !== "" &&
    Number.isFinite(Number(jobForm.target_recruiter_id)) &&
    Number(jobForm.target_recruiter_id) > 0
      ? Number(jobForm.target_recruiter_id)
      : null;

  let resolvedOwnerUid = targetOwnerCandidate || actorUid;
  let resolvedRecruiterId = targetRecruiterCandidate || recruiterId || numericId;
  let resolvedCompanyName = clampStr(jobForm.company_name || "", 200).trim();

  if (!isAdmin) {
    if (!actorUid) {
      throw new Error("Sessão expirada. Entre novamente como empresa para publicar.");
    }
    resolvedOwnerUid = actorUid;
    try {
      const userSnap = await getDocFromServer(doc(db, "users", actorUid));
      if (!userSnap.exists()) {
        throw new Error("Cadastro da empresa não encontrado. Conclua o cadastro antes de publicar.");
      }
      const userData = userSnap.data() as Record<string, any>;
      if (userData.role !== "recruiter" && userData.role !== "admin") {
        throw new Error("Apenas empresas cadastradas ou a SEJUVIR podem publicar vagas.");
      }
      if (!resolvedCompanyName) {
        resolvedCompanyName = clampStr(userData.name || "", 200).trim();
      }
    } catch (err: any) {
      if (err?.message && !err.message.includes("permission")) {
        throw err;
      }
      handleFirestoreError(err, OperationType.GET, `users/${actorUid}`);
    }
  }

  if (!resolvedCompanyName) {
    throw new Error("Informe o nome da empresa responsável pela vaga.");
  }

  const cleanReqs = Array.isArray(jobForm.requirements)
    ? jobForm.requirements
        .filter((r: unknown) => typeof r === "string" && r.trim())
        .map((r: string) => r.trim().slice(0, 300))
        .slice(0, 40)
    : [];

  const rawVac = Number(jobForm.vacancy_count);
  const vacancyCount =
    Number.isFinite(rawVac) && rawVac >= 1 ? Math.min(9999, Math.floor(rawVac)) : null;

  const cleanImage =
    jobForm.image_url && String(jobForm.image_url).length <= 450000
      ? String(jobForm.image_url)
      : null;

  const baseFields: Record<string, any> = {
    company_name: resolvedCompanyName,
    title: cleanTitle,
    description: cleanDescription,
    requirements: cleanReqs,
    salary_range: clampOptStr(jobForm.salary_range, 120),
    location: clampOptStr(jobForm.location, 200),
    modality,
    status,
    professional_area: clampOptStr(jobForm.professional_area, 150),
    opportunity_type: clampOptStr(jobForm.opportunity_type, 100),
    vacancy_count: vacancyCount,
    experience_required: clampOptStr(jobForm.experience_required, 120),
    education_required: clampOptStr(jobForm.education_required, 150),
    city: clampOptStr(jobForm.city, 120),
    state: clampOptStr(jobForm.state, 40),
    neighborhood: clampOptStr(jobForm.neighborhood, 150),
    address: clampOptStr(jobForm.address, 255),
    address_number: clampOptStr(jobForm.address_number, 50),
    address_complement: clampOptStr(jobForm.address_complement, 150),
    work_days: clampOptStr(jobForm.work_days, 150),
    schedule_info: clampOptStr(jobForm.schedule_info, 150),
    workload: clampOptStr(jobForm.workload, 100),
    salary_type: clampOptStr(jobForm.salary_type, 50),
    salary_periodicity: clampOptStr(jobForm.salary_periodicity, 50),
    benefits: clampOptStr(jobForm.benefits, 2000),
    deadline: clampOptStr(jobForm.deadline, 64),
    deadline_type: clampOptStr(jobForm.deadline_type, 50),
    start_forecast: clampOptStr(jobForm.start_forecast, 100),
    whatsapp_contact: clampOptStr(jobForm.whatsapp_contact, 60),
    email_contact: clampOptStr(jobForm.email_contact, 255),
    image_url: cleanImage,
    show_salary: Boolean(jobForm.show_salary ?? true),
    deleted_at: status === "excluida" ? new Date().toISOString() : null,
    updated_at: serverTimestamp(),
  };

  if (isEditing) {
    try {
      if (isAdmin) {
        const existingSnap = await getDoc(doc(db, "job_requests", docId));
        const existingData = existingSnap.exists() ? existingSnap.data() : editingJob || {};
        const sanitizedDoc = normalizeJobForFirestore(existingData, docId, {
          ...baseFields,
          ownerUid: targetOwnerCandidate || existingData.ownerUid || resolvedOwnerUid,
          recruiter_id: targetRecruiterCandidate || existingData.recruiter_id || resolvedRecruiterId,
          created_by_uid: existingData.created_by_uid ?? null,
          created_by_role: existingData.created_by_role ?? null,
        });
        await setDoc(doc(db, "job_requests", docId), sanitizedDoc);
      } else {
        await updateDoc(doc(db, "job_requests", docId), baseFields);
      }
      const savedSnap = await getDoc(doc(db, "job_requests", docId));
      return savedSnap.exists()
        ? normalizeJobDoc(savedSnap.data(), savedSnap.id)
        : normalizeJobDoc({ ...editingJob, ...baseFields }, docId);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `job_requests/${docId}`);
    }
  } else {
    const createDoc = {
      ...baseFields,
      id: numericId,
      recruiter_id: resolvedRecruiterId,
      ownerUid: resolvedOwnerUid,
      created_by_uid: actorUid,
      created_by_role: isAdmin ? "admin" : "recruiter",
      paused_by_admin: false,
      pause_reason: null,
      paused_at: null,
      deleted_at: null,
      created_at: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, "job_requests", docId), createDoc);
      const savedSnap = await getDoc(doc(db, "job_requests", docId));
      return savedSnap.exists()
        ? normalizeJobDoc(savedSnap.data(), savedSnap.id)
        : normalizeJobDoc(createDoc, docId);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `job_requests/${docId}`);
    }
  }
}

export class JobReactivationDeadlineError extends Error {
  code = "JOB_DEADLINE_EXPIRED";
  constructor(message = "O prazo de inscrição desta vaga já venceu. Atualize o prazo antes de reativar.") {
    super(message);
    this.name = "JobReactivationDeadlineError";
  }
}

export async function updateJobStatus(
  jobIdOrDocId: string | number,
  newStatus: "publicada" | "pausada" | "encerrada" | "excluida",
  options?: {
    isAdmin?: boolean;
    reason?: string;
    newDeadline?: string | null;
    newDeadlineType?: string | null;
  }
) {
  const docId = sanitizeDocId(jobIdOrDocId);
  const deletedAtVal = newStatus === "excluida" ? new Date().toISOString() : null;

  let existingData: Record<string, any> = {};
  try {
    const existingSnap = await getDocFromServer(doc(db, "job_requests", docId));
    if (existingSnap.exists()) {
      existingData = existingSnap.data();
    }
  } catch {
    try {
      const cached = await getDoc(doc(db, "job_requests", docId));
      if (cached.exists()) existingData = cached.data();
    } catch {
      // Proceed cleanly
    }
  }

  if (newStatus === "publicada") {
    if (!options?.isAdmin && Boolean(existingData.paused_by_admin)) {
      throw new Error(
        existingData.pause_reason
          ? `Esta vaga foi pausada pela SEJUVIR (${existingData.pause_reason}) e requer liberação administrativa.`
          : "Esta vaga foi pausada pela administração da SEJUVIR e requer liberação administrativa."
      );
    }

    const title = String(existingData.title || "").trim();
    const desc = String(existingData.description || "").trim();
    const company = String(existingData.company_name || "").trim();
    if (!title || !desc || !company) {
      throw new Error("Complete os campos obrigatórios da vaga (título, empresa e descrição) antes de reativar.");
    }

    const candidateDeadline =
      options?.newDeadline !== undefined ? options.newDeadline : existingData.deadline;
    const candidateDeadlineType =
      options?.newDeadlineType !== undefined ? options.newDeadlineType : existingData.deadline_type;

    if (isJobExpired({ deadline: candidateDeadline, deadline_type: candidateDeadlineType })) {
      throw new JobReactivationDeadlineError();
    }
  }

  const nowIso = new Date().toISOString();
  const isAdminPause = Boolean(options?.isAdmin && newStatus === "pausada");
  const isAdminRelease = Boolean(options?.isAdmin && newStatus === "publicada" && existingData.paused_by_admin);

  try {
    if (options?.isAdmin && Object.keys(existingData).length > 0) {
      const overrides: Record<string, any> = {
        status: newStatus,
        deleted_at: deletedAtVal,
        updated_at: serverTimestamp(),
      };
      if (options?.newDeadline !== undefined) {
        overrides.deadline = clampOptStr(options.newDeadline, 64);
      }
      if (options?.newDeadlineType !== undefined) {
        overrides.deadline_type = clampOptStr(options.newDeadlineType, 50);
      }
      if (isAdminPause) {
        overrides.paused_by_admin = true;
        overrides.pause_reason =
          clampOptStr(options?.reason, 500) || "Vaga pausada por intervenção administrativa da SEJUVIR.";
        overrides.paused_at = nowIso;
      } else if (newStatus === "publicada") {
        overrides.paused_by_admin = false;
        overrides.pause_reason = null;
        overrides.paused_at = null;
      }

      const sanitizedDoc = normalizeJobForFirestore(existingData, docId, overrides);
      await setDoc(doc(db, "job_requests", docId), sanitizedDoc);

      if (isAdminPause) {
        await logAdminAuditEvent({
          action: "job_admin_pause",
          target_uid: existingData.ownerUid || null,
          target_name: String(existingData.title || existingData.company_name || docId),
          notes: String(overrides.pause_reason || "Pausa administrativa"),
        });
      } else if (isAdminRelease) {
        await logAdminAuditEvent({
          action: "job_admin_release",
          target_uid: existingData.ownerUid || null,
          target_name: String(existingData.title || existingData.company_name || docId),
          notes: "Liberação administrativa da vaga para nova publicação.",
        });
      }
      return;
    }

    const updates: Record<string, any> = {
      status: newStatus,
      deleted_at: deletedAtVal,
      updated_at: serverTimestamp(),
    };
    if (Object.keys(existingData).length > 0 && !Array.isArray(existingData.requirements)) {
      const parsedReqs = parseJsonSafe(existingData.requirements, []);
      updates.requirements = Array.isArray(parsedReqs)
        ? parsedReqs
            .filter((r: unknown) => typeof r === "string" && r.trim())
            .map((r: string) => r.trim().slice(0, 300))
            .slice(0, 40)
        : [];
    }
    if (options?.newDeadline !== undefined) {
      updates.deadline = clampOptStr(options.newDeadline, 64);
    }
    if (options?.newDeadlineType !== undefined) {
      updates.deadline_type = clampOptStr(options.newDeadlineType, 50);
    }
    if (newStatus === "pausada") {
      updates.paused_at = nowIso;
    } else if (newStatus === "publicada") {
      updates.paused_at = null;
    }

    await updateDoc(doc(db, "job_requests", docId), updates);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `job_requests/${docId}`);
  }
}

export async function softDeleteJob(
  jobIdOrDocId: string | number,
  options?: { isAdmin?: boolean }
) {
  return updateJobStatus(jobIdOrDocId, "excluida", options);
}

// ============================================================================
// PROFILES (profiles)
// ============================================================================

export async function fetchProfilesForUser(options: {
  uid: string;
  email?: string | null;
  role: "candidate" | "recruiter" | "admin";
  emailVerified?: boolean;
}) {
  const { uid, email, role, emailVerified } = options;
  const cleanEmail = (email || "").toLowerCase().trim();

  if (role === "admin" || role === "recruiter") {
    let snap;
    try {
      snap = await getDocs(collection(db, "profiles"));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, "profiles");
    }
    const items: any[] = [];
    snap.forEach((d) => {
      const raw = d.data();
      if (raw && (raw.full_name || raw.email)) {
        const unpacked = formatAndUnpackProfile(raw, d.id);
        if (unpacked) items.push(unpacked);
      }
    });
    return items.sort((a, b) => {
      const tA = new Date(a.updated_at || a.synced_at || 0).getTime();
      const tB = new Date(b.updated_at || b.synced_at || 0).getTime();
      return tB - tA;
    });
  }

  // Candidate: read own profile(s) matching ownerUid, and claim by email only when emailVerified
  const docsMap = new Map<string, any>();
  try {
    const qUid = query(collection(db, "profiles"), where("ownerUid", "==", uid));
    const snapUid = await getDocs(qUid);
    snapUid.forEach((d) => docsMap.set(d.id, formatAndUnpackProfile(d.data(), d.id)));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "profiles");
  }

  if (cleanEmail && emailVerified !== false) {
    try {
      const qMail = query(collection(db, "profiles"), where("email", "==", cleanEmail));
      const snapMail = await getDocs(qMail);
      for (const d of snapMail.docs) {
        const data = d.data();
        if (!data.ownerUid) {
          try {
            await updateDoc(doc(db, "profiles", d.id), {
              ownerUid: uid,
              updated_at: serverTimestamp(),
            });
            data.ownerUid = uid;
          } catch {
            // Ignore claim failure if not matching token email
          }
        }
        docsMap.set(d.id, formatAndUnpackProfile(data, d.id));
      }
    } catch {
      // Non-fatal when email is not yet verified in Firebase Auth
    }
  }

  return Array.from(docsMap.values()).filter(Boolean);
}

export async function checkEmailAvailabilityInFirebase(
  email: string,
  options?: { role?: string; currentEmail?: string | null }
): Promise<{ available: boolean; message?: string; name?: string }> {
  const cleanEmail = email.toLowerCase().trim();
  if (!cleanEmail || !cleanEmail.includes("@")) return { available: true };

  const canQueryAnyEmail =
    options?.role === "admin" ||
    options?.role === "recruiter" ||
    (options?.currentEmail && options.currentEmail.toLowerCase().trim() === cleanEmail);

  if (!canQueryAnyEmail) {
    return { available: true };
  }

  try {
    const q = query(collection(db, "profiles"), where("email", "==", cleanEmail));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const existing = snap.docs[0].data();
      return {
        available: false,
        name: existing.full_name,
        message: `O e-mail "${cleanEmail}" já possui um currículo cadastrado (${existing.full_name}). Não é permitido cadastrar dois currículos com o mesmo e-mail.`,
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "profiles");
  }

  return { available: true };
}

function buildValidatedProfileFields(payload: any, photoBase64?: string | null) {
  const cleanSkills = Array.isArray(payload.skills)
    ? payload.skills
        .filter((s: unknown) => typeof s === "string" && s.trim())
        .map((s: string) => s.trim().slice(0, 100))
        .slice(0, 40)
    : [];

  const cleanExps = Array.isArray(payload.experiences)
    ? payload.experiences
        .filter((x: any) => x && (x.company || x.role))
        .slice(0, 30)
        .map((x: any) => ({
          company: clampStr(x.company, 150),
          role: clampStr(x.role, 150),
          period: clampStr(x.period, 80),
          description: clampStr(x.description, 1000),
        }))
    : [];

  const cleanEdus = Array.isArray(payload.education)
    ? payload.education
        .filter((ed: any) => ed && (ed.institution || ed.degree))
        .slice(0, 20)
        .map((ed: any) => ({
          institution: clampStr(ed.institution, 150),
          degree: clampStr(ed.degree, 150),
          period: clampStr(ed.period, 80),
        }))
    : [];

  const cleanCourses = Array.isArray(payload.courses)
    ? payload.courses
        .filter((c: any) => c && c.name)
        .slice(0, 30)
        .map((c: any) => ({
          name: clampStr(c.name, 150),
          institution: clampStr(c.institution, 150),
          hours: clampStr(c.hours, 40),
        }))
    : [];

  const cleanLangs = Array.isArray(payload.languages)
    ? payload.languages
        .filter((l: any) => l && l.name)
        .slice(0, 15)
        .map((l: any) => ({
          name: clampStr(l.name, 80),
          level: clampStr(l.level, 50),
        }))
    : [];

  const rawPhoto = photoBase64 !== undefined ? photoBase64 : payload.photo_url;
  const safePhoto = rawPhoto && String(rawPhoto).length <= 450000 ? String(rawPhoto) : null;

  const rawPdf = payload.attached_pdf_base64 || payload.resume_pdf_url;
  const safePdf = rawPdf && String(rawPdf).length <= 450000 ? String(rawPdf) : null;

  const cleanName = clampStr(payload.full_name || payload.name || "", 200).trim();
  const cleanTitle = clampStr(payload.title || "", 200).trim();
  const cleanEmail = clampStr((payload.email || "").toLowerCase().trim(), 255);

  if (!cleanName) {
    throw new Error("Informe o nome completo.");
  }
  if (!cleanTitle) {
    throw new Error("Informe o cargo ou objetivo profissional.");
  }
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw new Error("Informe um e-mail válido.");
  }

  const city = clampOptStr(payload.city, 120);
  const state = clampOptStr(payload.state, 40);
  const computedLocation =
    clampOptStr(payload.location, 200) ||
    (city && state ? `${city} - ${state}` : city || state || null);

  return {
    full_name: cleanName,
    title: cleanTitle,
    bio: clampStr(payload.bio || "", 4000),
    location: computedLocation,
    phone: clampOptStr(payload.phone, 60),
    email: cleanEmail,
    area: clampOptStr(payload.area, 150),
    neighborhood: clampOptStr(payload.neighborhood, 150),
    street: clampOptStr(payload.street, 200),
    address_number: clampOptStr(payload.address_number, 50),
    city,
    state,
    zip_code: clampOptStr(payload.zip_code, 25),
    birth_date: clampOptStr(payload.birth_date, 40),
    marital_status: clampOptStr(payload.marital_status, 50),
    cnh: clampOptStr(payload.cnh, 40),
    shift_preference: clampOptStr(payload.shift_preference, 100),
    availability: clampOptStr(payload.availability, 60),
    seniority: clampOptStr(payload.seniority, 60),
    skills: cleanSkills,
    experiences: cleanExps,
    education: cleanEdus,
    courses: cleanCourses,
    languages: cleanLangs,
    photo_url: safePhoto,
    resume_pdf_url: safePdf,
    resume_pdf_filename: clampOptStr(payload.resume_pdf_filename, 255),
    resume_pdf_size: typeof payload.resume_pdf_size === "number" ? payload.resume_pdf_size : null,
    resume_pdf_enabled: Boolean(payload.resume_pdf_enabled ?? true),
    resume_pdf_consent: Boolean(payload.resume_pdf_consent ?? true),
    whatsapp_authorized: Boolean(payload.whatsapp_authorized ?? true),
    email_authorized: Boolean(payload.email_authorized ?? true),
    updated_at: serverTimestamp(),
  };
}

export async function createCandidateProfile(
  payload: any,
  options: { ownerUid: string; userId?: number }
) {
  const numericId = Math.floor(10000 + Math.random() * 89000);
  const docId = sanitizeDocId(numericId);
  const fields = buildValidatedProfileFields(payload, payload.photo_url);

  const createData = {
    ...fields,
    id: numericId,
    user_id: options.userId || numericId,
    ownerUid: options.ownerUid,
    created_at: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "profiles", docId), createData);
    const snap = await getDoc(doc(db, "profiles", docId));
    return snap.exists()
      ? formatAndUnpackProfile(snap.data(), snap.id)
      : formatAndUnpackProfile(createData, docId);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `profiles/${docId}`);
  }
}

export async function updateCandidateProfile(
  profileDocId: string | number,
  payload: any,
  options: { ownerUid?: string; isAdmin?: boolean; newPhotoBase64?: string | null }
) {
  const docId = sanitizeDocId(profileDocId);
  const fields = buildValidatedProfileFields(payload, options.newPhotoBase64);

  const updateData: Record<string, any> = {
    ...fields,
  };
  if (options.ownerUid) {
    updateData.ownerUid = options.ownerUid;
  }

  try {
    await updateDoc(doc(db, "profiles", docId), updateData);
    const snap = await getDoc(doc(db, "profiles", docId));
    return snap.exists()
      ? formatAndUnpackProfile(snap.data(), snap.id)
      : formatAndUnpackProfile(updateData, docId);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `profiles/${docId}`);
  }
}

export async function adminUpdateProfileContact(
  profileDocId: string | number,
  data: { newEmail: string; newName?: string; newPhone?: string }
) {
  const docId = sanitizeDocId(profileDocId);
  const cleanEmail = clampStr(data.newEmail.toLowerCase().trim(), 255);
  const cleanName = data.newName && data.newName.trim() ? clampStr(data.newName.trim(), 200) : undefined;
  const cleanPhone =
    data.newPhone !== undefined && data.newPhone.trim() ? clampOptStr(data.newPhone.trim(), 60) : undefined;

  try {
    const existingSnap = await getDoc(doc(db, "profiles", docId));
    if (existingSnap.exists()) {
      const raw = existingSnap.data();
      const unpacked = formatAndUnpackProfile(raw, docId) || raw;
      const sanitizedFields = buildValidatedProfileFields({
        ...unpacked,
        email: cleanEmail,
        ...(cleanName ? { full_name: cleanName } : {}),
        ...(cleanPhone !== undefined ? { phone: cleanPhone } : {}),
      });
      const validOwnerUid =
        typeof raw.ownerUid === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(raw.ownerUid)
          ? raw.ownerUid
          : null;
      const numericId = Number(raw.id);
      const numericUserId = Number(raw.user_id);

      await setDoc(doc(db, "profiles", docId), {
        ...sanitizedFields,
        ...(Number.isFinite(numericId) ? { id: numericId } : {}),
        ...(Number.isFinite(numericUserId) ? { user_id: numericUserId } : {}),
        ownerUid: validOwnerUid,
        ...(normalizeDateField(raw.created_at) ? { created_at: normalizeDateField(raw.created_at) } : {}),
      });
      return;
    }

    const updates: Record<string, any> = {
      email: cleanEmail,
      updated_at: serverTimestamp(),
    };
    if (cleanName) updates.full_name = cleanName;
    if (cleanPhone !== undefined) updates.phone = cleanPhone;
    await updateDoc(doc(db, "profiles", docId), updates);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `profiles/${docId}`);
  }
}

export async function deleteCandidateProfile(profileDocId: string | number) {
  const docId = sanitizeDocId(profileDocId);
  try {
    await deleteDoc(doc(db, "profiles", docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `profiles/${docId}`);
  }
}

export async function adminClearAllProfiles() {
  let snap;
  try {
    snap = await getDocs(collection(db, "profiles"));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "profiles");
  }
  try {
    await Promise.all(snap.docs.map((d) => deleteDoc(doc(db, "profiles", d.id))));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, "profiles");
  }
}

// ============================================================================
// APPLICATIONS (applications)
// ============================================================================

export async function fetchApplicationsForUser(options: {
  uid: string;
  role: "candidate" | "recruiter" | "admin";
}) {
  const { uid, role } = options;
  let snap;
  try {
    if (role === "admin") {
      snap = await getDocs(collection(db, "applications"));
    } else if (role === "recruiter") {
      snap = await getDocs(
        query(collection(db, "applications"), where("jobOwnerUid", "==", uid))
      );
    } else {
      snap = await getDocs(
        query(collection(db, "applications"), where("ownerUid", "==", uid))
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "applications");
  }

  const list = snap.docs.map((d) => {
    const raw = d.data();
    return {
      ...raw,
      id: typeof raw.id === "number" ? raw.id : Number(d.id) || Date.now(),
      _docId: d.id,
      applied_at: toIsoDateString(raw.applied_at),
      updated_at: toIsoDateString(raw.updated_at),
      withdrawn_at: toIsoDateString(raw.withdrawn_at),
    };
  });

  return list.sort((a, b) => {
    const tA = new Date(a.applied_at || a.updated_at || 0).getTime();
    const tB = new Date(b.applied_at || b.updated_at || 0).getTime();
    return tB - tA;
  });
}

export async function fetchJobApplications(options: {
  jobDocId: string;
  userUid: string;
  isAdmin: boolean;
}) {
  const safeJobDocId = sanitizeDocId(options.jobDocId);
  let snap;
  try {
    if (options.isAdmin) {
      snap = await getDocs(
        query(collection(db, "applications"), where("job_doc_id", "==", safeJobDocId))
      );
    } else {
      // Single-field owner query avoids composite index dependency; filter job_doc_id in JS
      snap = await getDocs(
        query(collection(db, "applications"), where("jobOwnerUid", "==", options.userUid))
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "applications");
  }

  return snap.docs
    .map((d) => {
      const raw = d.data();
      return {
        ...raw,
        id: typeof raw.id === "number" ? raw.id : Number(d.id) || Date.now(),
        _docId: d.id,
        applied_at: toIsoDateString(raw.applied_at),
        updated_at: toIsoDateString(raw.updated_at),
        withdrawn_at: toIsoDateString(raw.withdrawn_at),
      };
    })
    .filter((app: any) => sanitizeDocId(app.job_doc_id || app.job_id) === safeJobDocId)
    .sort((a, b) => {
      const tA = new Date(a.applied_at || a.updated_at || 0).getTime();
      const tB = new Date(b.applied_at || b.updated_at || 0).getTime();
      return tB - tA;
    });
}

export async function applyToJob(options: {
  job: any;
  profile: any;
  userUid: string;
  userId: number;
  userEmail: string;
  userName: string;
}) {
  const { job, profile, userUid, userId, userEmail, userName } = options;
  const jobDocId = sanitizeDocId(job._docId || job.id);

  // Server-authoritative live status & deadline check (protects against stale tabs)
  let liveJob: Record<string, any> | null = null;
  try {
    const liveSnap = await getDocFromServer(doc(db, "job_requests", jobDocId));
    if (liveSnap.exists()) {
      liveJob = normalizeJobDoc(liveSnap.data(), liveSnap.id);
    }
  } catch (err: any) {
    const msg = String(err?.message || "").toLowerCase();
    if (msg.includes("offline") || msg.includes("unavailable")) {
      const cached = await getDoc(doc(db, "job_requests", jobDocId));
      if (cached.exists()) liveJob = normalizeJobDoc(cached.data(), cached.id);
    } else {
      handleFirestoreError(err, OperationType.GET, `job_requests/${jobDocId}`);
    }
  }

  if (!liveJob || liveJob.deleted_at || liveJob.status === "excluida") {
    throw new Error("Esta vaga não está mais disponível.");
  }
  if (liveJob.status === "pausada") {
    throw new Error("Esta vaga está pausada no momento e não está recebendo novas candidaturas.");
  }
  if (liveJob.status !== "publicada" && liveJob.status !== "aberta") {
    throw new Error("Esta vaga já foi encerrada e não aceita novas candidaturas.");
  }
  if (isJobExpired(liveJob)) {
    throw new Error("O prazo de inscrição desta vaga já foi encerrado.");
  }

  // Prevent duplicate active applications per candidate/job using single-field index query
  try {
    const existingQ = query(
      collection(db, "applications"),
      where("ownerUid", "==", userUid)
    );
    const existingSnap = await getDocs(existingQ);
    const activeApp = existingSnap.docs.find((d) => {
      const data = d.data();
      return (
        sanitizeDocId(data.job_doc_id || data.job_id) === jobDocId &&
        data.status !== "Retirada pelo candidato"
      );
    });
    if (activeApp) {
      throw new Error("Você já enviou uma candidatura ativa para esta vaga.");
    }
  } catch (err: any) {
    if (err?.message?.includes("candidatura ativa")) throw err;
    handleFirestoreError(err, OperationType.LIST, "applications");
  }

  const numericId = Math.floor(10000 + Math.random() * 89000);
  const docId = sanitizeDocId(numericId);

  const appDoc = {
    id: numericId,
    job_id: Number(liveJob.id || job.id),
    job_doc_id: jobDocId,
    jobOwnerUid: liveJob.ownerUid ? sanitizeDocId(liveJob.ownerUid) : null,
    candidate_id: Number(userId) || numericId,
    ownerUid: userUid,
    profile_id: Number(profile.id),
    profile_doc_id: sanitizeDocId(profile._docId || profile.id),
    status: "Recebida",
    candidate_name: clampStr(profile.full_name || userName || "Candidato", 200),
    candidate_email: clampOptStr(profile.email || userEmail, 255),
    candidate_phone: clampOptStr(profile.phone, 60),
    job_title: clampStr(liveJob.title || job.title || "Vaga", 200),
    company_name: clampStr(liveJob.company_name || job.company_name || "Empresa", 200),
    applied_at: serverTimestamp(),
    updated_at: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "applications", docId), appDoc);
    return {
      ...appDoc,
      _docId: docId,
      applied_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `applications/${docId}`);
  }
}

export async function updateApplicationStatus(
  appDocId: string | number,
  newStatus:
    | "Recebida"
    | "Em análise"
    | "Selecionado para contato"
    | "Processo concluído"
    | "Não selecionado"
    | "Retirada pelo candidato",
  notes?: string
) {
  const docId = sanitizeDocId(appDocId);
  const updates: Record<string, any> = {
    status: newStatus,
    updated_at: serverTimestamp(),
  };
  if (notes !== undefined) {
    updates.notes = clampOptStr(notes, 2000);
  }
  if (newStatus === "Retirada pelo candidato") {
    updates.withdrawn_at = new Date().toISOString();
  }
  try {
    await updateDoc(doc(db, "applications", docId), updates);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `applications/${docId}`);
  }
}

export async function withdrawApplication(appDocId: string | number) {
  return updateApplicationStatus(appDocId, "Retirada pelo candidato");
}

// ============================================================================
// COMPANIES (users with role === 'recruiter')
// ============================================================================

export async function registerCurrentUserAsCompany(
  uid: string,
  email: string,
  companyData: {
    company_name: string;
    representative_name?: string;
    phone?: string;
    cnpj?: string;
    segment?: string;
  }
) {
  const cleanName = clampStr(companyData.company_name.trim(), 200);
  if (!cleanName) {
    throw new Error("Informe a razão social ou nome fantasia da empresa.");
  }
  const rep = clampOptStr(companyData.representative_name, 200);
  const phone = clampOptStr(companyData.phone, 60);
  const cnpj = clampOptStr(companyData.cnpj, 40);
  const segment = clampOptStr(companyData.segment, 150);
  const headline = clampStr(
    `Empresa: ${cleanName}${segment ? ` • ${segment}` : ""}${rep ? ` • Contato: ${rep}` : ""}`,
    300
  );

  const userRef = doc(db, "users", uid);
  try {
    let snap;
    try {
      snap = await getDocFromServer(userRef);
    } catch {
      snap = await getDoc(userRef);
    }
    if (snap.exists()) {
      const existingData = snap.data() || {};
      await updateDoc(userRef, {
        ...(!existingData.uid ? { uid } : {}),
        role: "recruiter",
        name: cleanName,
        headline,
        representative_name: rep,
        phone,
        cnpj,
        segment,
        updated_at: serverTimestamp(),
      });
    } else {
      await setDoc(userRef, {
        id: Math.floor(10000 + Math.random() * 89000),
        uid,
        email: clampStr(email.toLowerCase().trim(), 255),
        name: cleanName,
        role: "recruiter",
        force_password_change: false,
        headline,
        representative_name: rep,
        phone,
        cnpj,
        segment,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }
}

export async function fetchAllCompanies(): Promise<CompanyAccount[]> {
  let snap;
  try {
    const q = query(collection(db, "users"), where("role", "==", "recruiter"));
    snap = await getDocs(q);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "users");
  }

  return snap.docs
    .map((d) => {
      const raw = d.data() as Record<string, any>;
      return {
        id: typeof raw.id === "number" ? raw.id : Number(d.id) || Date.now(),
        _docId: d.id,
        uid: raw.uid || d.id,
        company_name: String(raw.name || raw.company_name || "Empresa Parceira"),
        email: String(raw.email || "").toLowerCase().trim(),
        representative_name: raw.representative_name || "",
        phone: raw.phone || "",
        cnpj: raw.cnpj || "",
        segment: raw.segment || "",
        headline: raw.headline || "",
        avatar_url: raw.avatar_url || null,
        created_at: toIsoDateString(raw.created_at),
        updated_at: toIsoDateString(raw.updated_at),
      };
    })
    .sort((a, b) => a.company_name.localeCompare(b.company_name, "pt-BR"));
}

export async function adminSaveCompany(
  editingCompany: CompanyAccount | null,
  form: {
    company_name: string;
    representative_name?: string;
    email: string;
    phone?: string;
    cnpj?: string;
    segment?: string;
  }
): Promise<CompanyAccount> {
  const cleanName = clampStr(form.company_name.trim(), 200);
  const cleanEmail = clampStr(form.email.toLowerCase().trim(), 255);
  const rep = clampOptStr(form.representative_name, 200);
  const phone = clampOptStr(form.phone, 60);
  const cnpj = clampOptStr(form.cnpj, 40);
  const segment = clampOptStr(form.segment, 150);
  const headline = clampStr(`Empresa: ${cleanName}${segment ? ` • ${segment}` : ""}`, 300);

  if (!cleanName) {
    throw new Error("Informe o nome da empresa.");
  }
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw new Error("Informe um e-mail válido.");
  }

  if (editingCompany) {
    const docId = sanitizeDocId(editingCompany._docId || editingCompany.uid || editingCompany.id);
    try {
      await updateDoc(doc(db, "users", docId), {
        name: cleanName,
        email: cleanEmail,
        representative_name: rep,
        phone,
        cnpj,
        segment,
        headline,
        updated_at: serverTimestamp(),
      });
      return {
        ...editingCompany,
        _docId: docId,
        company_name: cleanName,
        email: cleanEmail,
        representative_name: rep || "",
        phone: phone || "",
        cnpj: cnpj || "",
        segment: segment || "",
        headline,
        updated_at: new Date().toISOString(),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${docId}`);
    }
  } else {
    const numericId = Math.floor(10000 + Math.random() * 89000);
    const docId = sanitizeDocId(`company_${numericId}`);
    const newDoc = {
      id: numericId,
      uid: docId,
      email: cleanEmail,
      name: cleanName,
      role: "recruiter",
      force_password_change: false,
      representative_name: rep,
      phone,
      cnpj,
      segment,
      headline,
      avatar_url: null,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, "users", docId), newDoc);
      return {
        id: numericId,
        _docId: docId,
        uid: docId,
        company_name: cleanName,
        email: cleanEmail,
        representative_name: rep || "",
        phone: phone || "",
        cnpj: cnpj || "",
        segment: segment || "",
        headline,
        avatar_url: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${docId}`);
    }
  }
}

export async function adminDeleteCompany(companyDocId: string | number) {
  const docId = sanitizeDocId(companyDocId);
  try {
    await deleteDoc(doc(db, "users", docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${docId}`);
  }
}

// ============================================================================
// ADMIN AUDIT LOGS & PROTECTED SERVER PASSWORD ACTIONS (NO PASSWORDS STORED!)
// ============================================================================

export async function logAdminAuditEvent(params: {
  action:
    | "password_reset_email"
    | "temporary_password_set"
    | "company_password_reset"
    | "job_admin_pause"
    | "job_admin_release";
  target_uid?: string | null;
  target_email?: string | null;
  target_name?: string | null;
  notes?: string | null;
}) {
  const current = auth.currentUser;
  if (!current) return;

  try {
    await addDoc(collection(db, "admin_audit_logs"), {
      action: params.action,
      target_uid: params.target_uid ? sanitizeDocId(params.target_uid) : null,
      target_email: clampOptStr(params.target_email, 255),
      target_name: clampOptStr(params.target_name, 200),
      performed_by_uid: current.uid,
      performed_by_email: clampOptStr(current.email, 255),
      notes: clampOptStr(params.notes, 500),
      created_at: serverTimestamp(),
    });
  } catch (err) {
    console.error("Aviso ao gravar registro administrativo:", (err as any)?.message || err);
  }
}

export async function requestAdminResetCompanyPassword(params: {
  targetDocId?: string;
  targetUid?: string;
  targetEmail: string;
  targetName: string;
  newPassword: string;
  confirmPassword: string;
  forcePasswordChange?: boolean;
}): Promise<{ ok: boolean; message: string; targetUid?: string; createdAuthAccount?: boolean; diagnosticId?: string }> {
  const current = auth.currentUser;
  if (!current) {
    throw new Error("Entre como administrador SEJUVIR para realizar esta ação.");
  }

  const sendRequest = async (forceRefreshToken: boolean) => {
    const idToken = await current.getIdToken(forceRefreshToken);
    let res: Response;
    try {
      res = await fetch("/api/admin/companies/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(params),
      });
    } catch {
      throw new Error(
        "Não foi possível conectar ao servidor para salvar a nova senha. Verifique sua conexão ou se a API está online."
      );
    }

    const rawText = await res.text().catch(() => "");
    let data: Record<string, any> = {};
    if (rawText) {
      try {
        data = JSON.parse(rawText);
      } catch {
        data = {};
      }
    }
    return { res, data };
  };

  let { res, data } = await sendRequest(false);

  // If the cached ID token expired just before sending, refresh once and retry
  if (res.status === 401 && (data?.code === "TOKEN_EXPIRED" || data?.code === "INVALID_TOKEN")) {
    ({ res, data } = await sendRequest(true));
  }

  if (!res.ok) {
    const refTag = data?.diagnosticId ? ` (Ref.: ${data.diagnosticId})` : ` (HTTP ${res.status})`;
    if (data?.error) {
      throw new Error(`${data.error}${refTag}`);
    }
    if (res.status === 404) {
      throw new Error(
        `O endpoint de redefinição de senha não foi encontrado no servidor publicado${refTag}. Verifique o deploy da API.`
      );
    }
    if (res.status === 502 || res.status === 503 || res.status === 504) {
      throw new Error(
        `A função do servidor está indisponível ou falhou ao processar a requisição${refTag}. Verifique as credenciais e logs do servidor.`
      );
    }
    throw new Error(`Não foi possível salvar a nova senha da empresa no servidor${refTag}.`);
  }

  return {
    ok: true,
    targetUid: data?.targetUid,
    createdAuthAccount: Boolean(data?.createdAuthAccount),
    diagnosticId: data?.diagnosticId,
    message: data?.message || "Nova senha da empresa salva com sucesso.",
  };
}

export async function requestAdminTempPassword(params: {
  targetDocId?: string;
  targetUid?: string;
  targetEmail: string;
  targetName: string;
  temporaryPassword: string;
}): Promise<{ ok: boolean; message: string }> {
  return requestAdminResetCompanyPassword({
    targetDocId: params.targetDocId,
    targetUid: params.targetUid,
    targetEmail: params.targetEmail,
    targetName: params.targetName,
    newPassword: params.temporaryPassword,
    confirmPassword: params.temporaryPassword,
    forcePasswordChange: true,
  });
}

