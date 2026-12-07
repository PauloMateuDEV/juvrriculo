import React, { useState, useEffect, useMemo } from "react";
import {
  FileText,
  User,
  Building2,
  Shield,
  Download,
  Eye,
  EyeOff,
  Trash2,
  CheckCircle,
  AlertCircle,
  Copy,
  Check,
  Search,
  MapPin,
  Phone,
  Mail,
  Calendar,
  Briefcase,
  GraduationCap,
  Sparkles,
  ChevronRight,
  LogOut,
  Upload,
  X,
  Camera,
  Award,
  Globe,
  Plus,
  Edit3,
  Save,
  Lock,
  Key,
  Clock,
  Send,
  CheckCircle2,
  Filter,
  Layers,
  ExternalLink,
  PauseCircle,
  PlayCircle,
  ChevronLeft,
  Users,
} from "lucide-react";

import { useFirebase, FirebaseUserRecord, AuthFlowError } from "./components/FirebaseProvider";
import { toFriendlyUiError } from "./services/firebaseClient";
import {
  CompanyAccount,
  fetchPublicStats,
  syncPublicStatsSummary,
  fetchPublicJobs,
  fetchHomeJobs,
  fetchJobById,
  fetchCompanyJobs,
  saveJobRequest,
  updateJobStatus,
  softDeleteJob,
  isJobExpired,
  JobReactivationDeadlineError,
  fetchProfilesForUser,
  checkEmailAvailabilityInFirebase,
  createCandidateProfile,
  updateCandidateProfile,
  adminUpdateProfileContact,
  deleteCandidateProfile,
  adminClearAllProfiles,
  fetchApplicationsForUser,
  fetchJobApplications,
  applyToJob,
  updateApplicationStatus,
  withdrawApplication,
  registerCurrentUserAsCompany,
  fetchAllCompanies,
  adminSaveCompany,
  adminDeleteCompany,
  logAdminAuditEvent,
  requestAdminResetCompanyPassword,
} from "./services/firebaseDataService";

import {
  generateClientResumePdf,
  downloadPdfBlob,
} from "./services/pdfGeneratorClient";

import {
  JuvrriculoMarkSvg,
  JuvrriculoWordmark,
  JuvrriculoBrandDoodles,
  BRAND_IDENTITY_IMAGE_URL,
  MAIN_LOGO_IMAGE_URL,
} from "./components/JuvrriculoBrand";
import { HomeJobsCarousel } from "./components/HomeJobsCarousel";

interface CandidateExperience {
  company: string;
  role: string;
  period: string;
  description: string;
}

interface CandidateEducation {
  institution: string;
  degree: string;
  period: string;
}

interface CandidateCourse {
  name: string;
  institution: string;
  hours: string;
}

interface CandidateLanguage {
  name: string;
  level: string;
}


interface CandidateProfile {
  id: number;
  _docId?: string;
  user_id: number;
  ownerUid?: string | null;
  full_name: string;
  title: string;
  bio?: string;
  location?: string;
  phone?: string;
  email?: string;
  area?: string;
  seniority?: string;
  availability?: string;
  birth_date?: string;
  marital_status?: string;
  cnh?: string;
  shift_preference?: string;
  street?: string;
  address_number?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  skills?: string[];
  experiences?: CandidateExperience[];
  education?: CandidateEducation[];
  courses?: CandidateCourse[];
  languages?: CandidateLanguage[];
  resume_pdf_url?: string;
  resume_pdf_filename?: string;
  resume_pdf_enabled?: boolean;
  photo_url?: string;
}

interface UserAuth {
  id: number;
  uid?: string;
  email: string;
  name: string;
  role: "candidate" | "recruiter" | "admin";
}

const COMMON_SKILLS = [
  "Atendimento ao Cliente",
  "Informática Básica",
  "Pacote Office (Word, Excel)",
  "Comunicação Assertiva",
  "Pontualidade & Responsabilidade",
  "Trabalho em Equipe",
  "Organização de Arquivos",
  "Vendas & Negociação",
  "Operação de Caixa",
  "Controle de Estoque",
  "Redação de Documentos",
  "Proatividade",
];

const POPULAR_SKILLS = COMMON_SKILLS;

export const SAMPLE_RESUME_MODEL = {
  id: 9999,
  full_name: "Lucas Silva Santos",
  title: "Jovem Aprendiz · Auxiliar Administrativo",
  area: "Administração",
  phone: "(98) 98456-7890",
  email: "lucas.silva.exemplo@gmail.com",
  birth_date: "2006-05-14",
  marital_status: "Solteiro",
  cnh: "Nao possui",
  street: "Avenida Padre Mario, nº 140",
  neighborhood: "Centro",
  city: "Carutapera",
  state: "MA",
  zip_code: "65295-000",
  availability: "disponivel",
  shift_preference: "Manhã",
  bio: "Jovem dedicado, comunicativo e pontual em busca da primeira oportunidade profissional como Jovem Aprendiz ou Auxiliar Administrativo. Facilidade no manuseio de ferramentas de informática, organização documental e atendimento ao cliente.",
  education: [
    { degree: "Ensino Médio Regular", institution: "Centro de Ensino Manoel Beckman - Carutapera", period: "Concluído em 2024" }
  ],
  courses: [
    { name: "Informática Básica e Pacote Office", institution: "SENAI / SEJUVIR Carutapera", hours: "60h" },
    { name: "Excel Aplicado a Rotinas Administrativas", institution: "Instituto Federal (IFMA)", hours: "40h" },
    { name: "Técnicas de Atendimento ao Público e Vendas", institution: "SEJUVIR Capacita", hours: "30h" }
  ],
  experiences: [],
  skills: [
    "Atendimento ao Público",
    "Pacote Office",
    "Digitação Ágil",
    "Comunicação Clara",
    "Trabalho em Equipe",
    "Organização de Documentos"
  ],
  languages: [{ name: "Inglês", level: "Básico" }],
  photo_url:
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300" fill="none">
        <rect width="240" height="300" rx="24" fill="#0647F7"/>
        <circle cx="120" cy="115" r="54" fill="#FDE68A" stroke="#0F172A" stroke-width="5"/>
        <path d="M72 95 C72 55, 168 55, 168 95 C155 78, 85 78, 72 95 Z" fill="#0F172A"/>
        <rect x="86" y="102" width="26" height="18" rx="6" stroke="#0F172A" stroke-width="4" fill="#FFFFFF" fill-opacity="0.4"/>
        <rect x="128" y="102" width="26" height="18" rx="6" stroke="#0F172A" stroke-width="4" fill="#FFFFFF" fill-opacity="0.4"/>
        <line x1="112" y1="110" x2="128" y2="110" stroke="#0F172A" stroke-width="4"/>
        <circle cx="99" cy="111" r="4" fill="#0F172A"/>
        <circle cx="141" cy="111" r="4" fill="#0F172A"/>
        <path d="M103 138 Q120 150 137 138" stroke="#0F172A" stroke-width="4.5" stroke-linecap="round" fill="none"/>
        <path d="M40 300 C40 215, 200 215, 200 300 Z" fill="#FFD21A" stroke="#0F172A" stroke-width="5"/>
        <path d="M94 222 L120 250 L146 222" stroke="#0F172A" stroke-width="4" fill="#FFFFFF"/>
      </svg>`
    ),
};

function calculateAge(birthDateStr?: string) {
  if (!birthDateStr) return null;
  const parts = birthDateStr.split("-");
  if (parts.length !== 3) return null;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  const today = new Date();
  let age = today.getFullYear() - y;
  if (today.getMonth() < m || (today.getMonth() === m && today.getDate() < d)) age--;
  return age >= 0 && age < 120 ? age : null;
}

const CARUTAPERA_NEIGHBORHOODS = [
  "Centro",
  "Vila Dourado",
  "Santa Rita",
  "Santa Luzia",
  "Santo Antônio",
  "São Benedito",
  "São José",
  "Bom Jesus",
  "Boa Esperança",
  "Elísio",
  "Zona Rural / Interior",
];

const JOB_TITLE_SUGGESTIONS = [
  "Jovem Aprendiz",
  "Atendente de Loja / Balcão",
  "Vendedor(a)",
  "Operador(a) de Caixa",
  "Auxiliar Administrativo",
  "Recepcionista / Atendimento",
  "Atendente de Farmácia",
  "Repositor de Mercadorias",
  "Auxiliar de Estoque",
  "Atendente de Lanchonete / Padaria",
  "Serviços Gerais e Apoio",
  "Auxiliar de Informática",
];

const EASY_AREAS = [
  { id: "Comércio e Vendas", label: "Comércio, Lojas e Vendas", emoji: "🛒", defaultRole: "Atendente de Loja / Vendedor(a)" },
  { id: "Administração e Escritório", label: "Escritório, Recepção e Apoio", emoji: "💻", defaultRole: "Jovem Aprendiz / Auxiliar Administrativo" },
  { id: "Saúde e Farmácia", label: "Farmácia, Clínica e Saúde", emoji: "💊", defaultRole: "Atendente de Farmácia / Recepcionista" },
  { id: "Alimentação e Gastronomia", label: "Lanchonete, Padaria e Cozinha", emoji: "🍔", defaultRole: "Atendente de Lanchonete / Auxiliar" },
  { id: "Logística e Estoque", label: "Estoque, Supermercado e Entrega", emoji: "📦", defaultRole: "Repositor / Auxiliar de Estoque" },
  { id: "Tecnologia e Informática", label: "Informática e Digitação", emoji: "🖥️", defaultRole: "Auxiliar de Informática / Digitação" },
  { id: "Serviços Gerais e Apoio", label: "Serviços Gerais e Manutenção", emoji: "🧹", defaultRole: "Auxiliar de Serviços Gerais" },
];

const EASY_EDUCATION_LEVELS = [
  { degree: "Cursando o Ensino Médio", label: "📚 Estou estudando o Ensino Médio", period: "Em andamento" },
  { degree: "Ensino Médio Completo", label: "🎓 Já terminei o Ensino Médio", period: "Concluído" },
  { degree: "Ensino Fundamental", label: "📖 Ensino Fundamental", period: "Em andamento / Concluído" },
  { degree: "Curso Técnico ou Faculdade", label: "🏛️ Faço ou fiz Curso Técnico / Faculdade", period: "Em andamento / Concluído" },
];

const CARUTAPERA_SCHOOLS = [
  "C.E. Manoel Beckman",
  "U.I. Padre Augusto",
  "IEMA / IFMA",
  "Escola Municipal de Carutapera",
];

function formatPhoneBr(val: string): string {
  const digits = val.replace(/\D/g, "").slice(0, 11);
  if (digits.length === 0) return "";
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

const POPULAR_COURSES = [
  { name: "Informática Básica & Pacote Office", institution: "SEJUVIR / Qualifica Carutapera", hours: "60h" },
  { name: "Atendimento ao Cliente & Balcão", institution: "Curso de Qualificação", hours: "40h" },
  { name: "Técnicas de Vendas & Negociação", institution: "SEJUVIR Carutapera", hours: "40h" },
  { name: "Rotinas Administrativas e Escritório", institution: "Curso Profissionalizante", hours: "40h" },
  { name: "Operador de Caixa & Controle Financeiro", institution: "Escola de Trabalho", hours: "30h" },
];

/**
 * Redimensiona e comprime imagens de fotos no cliente via HTML5 Canvas.
 * Reduz fotos pesadas de celulares (5MB - 12MB) para JPEGs leves (~35KB - 50KB),
 * eliminando a causa raiz de erros de cota (QuotaExceededError) no navegador e acelerando o envio.
 */
function compressImageFile(file: File, maxWidth = 600, quality = 0.75): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Falha ao ler o arquivo de foto."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Falha ao processar a imagem selecionada."));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxWidth) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxWidth) / height);
            height = maxWidth;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }

        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve(compressedDataUrl);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function parseSafeArray(val: any, fallback: any[] = []): any[] {
  if (Array.isArray(val)) return val.filter((item) => item !== null && item !== undefined);
  if (typeof val === "string" && val.trim()) {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.filter((item) => item !== null && item !== undefined);
    } catch {
      return val
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return fallback;
}

function buildEmptyCandForm() {
  return {
    name: "",
    email: "",
    phone: "",
    birth_date: "",
    marital_status: "",
    cnh: "",
    street: "",
    address_number: "",
    neighborhood: "",
    city: "",
    state: "",
    zip_code: "",
    title: "",
    area: "",
    seniority: "",
    experienceChoice: "" as "" | "primeiro_emprego" | "experiente",
    availability: "",
    shift_preference: "",
    bio: "",
    skillsList: [] as string[],
    newSkillInput: "",
    hasExperience: false,
    experiences: [{ company: "", role: "", period: "", description: "" }],
    education: [{ institution: "", degree: "", period: "" }],
    courses: [] as { name: string; institution: string; hours: string }[],
    languages: [] as { name: string; level: string }[],
    whatsapp_authorized: true,
    email_authorized: true,
    resume_pdf_consent: true,
  };
}

function buildEmptyCompanyForm() {
  return {
    company_name: "",
    representative_name: "",
    email: "",
    phone: "",
    segment: "",
    cnpj: "",
  };
}

function buildEmptyAdminCompanyForm() {
  return {
    company_name: "",
    representative_name: "",
    email: "",
    phone: "",
    cnpj: "",
    segment: "",
  };
}

function buildEmptyJobForm(companyName = "", isAdmin = false): Record<string, any> {
  return {
    title: "",
    company_name: isAdmin ? "" : companyName,
    selected_company_doc_id: "",
    target_owner_uid: "",
    target_recruiter_id: "",
    professional_area: "",
    opportunity_type: "",
    modality: "",
    status: "publicada",
    vacancy_count: "",
    description: "",
    requirements: [""],
    experience_required: "",
    education_required: "",
    city: "",
    state: "",
    neighborhood: "",
    address: "",
    address_number: "",
    address_complement: "",
    location: "",
    work_days: "",
    schedule_info: "",
    workload: "",
    salary_type: "",
    salary_range: "",
    salary_periodicity: "",
    show_salary: true,
    benefits: "",
    deadline: "",
    deadline_type: "",
    start_forecast: "",
    whatsapp_contact: "",
    email_contact: "",
    image_url: "",
  };
}

function formatModalityLabel(modality?: string) {
  const s = String(modality || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  if (s === "remoto") return "Remoto";
  if (s === "hibrido") return "Híbrido";
  if (s === "presencial") return "Presencial";
  return modality || "Presencial";
}

function formatJobLocationLabel(job: any) {
  const mod = String(job?.modality || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  if (mod === "remoto") return "Trabalho Remoto";
  const city = String(job?.city || "").trim();
  const state = String(job?.state || "").trim();
  if (city && state) return `${city} - ${state}`;
  if (city) return city;
  if (job?.location) return String(job.location);
  return "Não informado";
}

function formatJobFullAddress(job: any): { primary: string; secondary: string } | null {
  if (!job) return null;
  const mod = String(job?.modality || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  const street = String(job.address || "").trim();
  const number = String(job.address_number || "").trim();
  const complement = String(job.address_complement || "").trim();
  const neighborhood = String(job.neighborhood || "").trim();
  const city = String(job.city || "").trim();
  const state = String(job.state || "").trim();
  const cityUf = [city, state].filter(Boolean).join(" - ");

  const streetPart = [street, number ? `nº ${number}` : "", complement]
    .filter(Boolean)
    .join(", ");
  const districtCityPart = [neighborhood, cityUf].filter(Boolean).join(" • ");

  if (mod === "remoto" && !streetPart && !districtCityPart) {
    return { primary: "Trabalho Remoto (100% à distância)", secondary: "" };
  }
  if (streetPart || districtCityPart) {
    return {
      primary: streetPart || districtCityPart,
      secondary: streetPart ? districtCityPart : "",
    };
  }
  if (job.location && String(job.location).trim()) {
    return { primary: String(job.location).trim(), secondary: "" };
  }
  return null;
}

function JobCardArtwork({ title, companyName }: { title?: string; companyName?: string }) {
  return (
    <div
      className="w-full h-40 rounded-2xl overflow-hidden border-2 border-slate-900 bg-gradient-to-br from-[#0647F7] via-[#0F4CD6] to-[#047857] p-4 flex flex-col justify-between relative text-white select-none"
      aria-label={`Arte institucional da vaga ${title || ""}`}
    >
      <div className="flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <JuvrriculoMarkSvg className="w-8 h-8 shrink-0" variant="blue-circle" />
          <span className="text-[10px] font-black uppercase tracking-wider text-[#FFD21A]">
            JUVrrículo · SEJUVIR
          </span>
        </div>
        <span className="w-2.5 h-2.5 rounded-full bg-[#FFD21A] border border-slate-900" />
      </div>
      <div className="z-10 text-left space-y-0.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-100 block truncate">
          {companyName || "Oportunidade Local"}
        </span>
        <p className="font-display font-extrabold text-sm uppercase leading-tight line-clamp-2 text-white">
          {title || "Vaga de Trabalho"}
        </p>
      </div>
      <svg
        viewBox="0 0 120 120"
        className="w-28 h-28 absolute -right-4 -bottom-5 text-white/10 pointer-events-none"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="60" cy="60" r="46" stroke="currentColor" strokeWidth="10" />
        <path d="M25 60H95M60 25V95" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function buildSafeEditFormData(prof: any) {
  if (!prof || typeof prof !== "object") {
    return {
      full_name: "",
      title: "",
      bio: "",
      phone: "",
      birth_date: "",
      marital_status: "",
      cnh: "",
      street: "",
      address_number: "",
      neighborhood: "",
      city: "",
      state: "",
      zip_code: "",
      area: "",
      seniority: "",
      availability: "",
      shift_preference: "",
      skills: [],
      experiences: [{ company: "", role: "", period: "", description: "" }],
      education: [{ institution: "", degree: "", period: "" }],
      courses: [],
      languages: [],
      photo_url: null,
    };
  }

  const rawSkills = parseSafeArray(prof.skills, []);
  const cleanSkills = rawSkills
    .map((s: any) => (typeof s === "string" ? s.trim() : String(s?.name || s || "").trim()))
    .filter(Boolean);

  const rawExp = parseSafeArray(prof.experiences, []);
  const cleanExp =
    rawExp.length > 0
      ? rawExp.map((x: any) => ({
          company: String(x?.company || ""),
          role: String(x?.role || ""),
          period: String(x?.period || ""),
          description: String(x?.description || ""),
        }))
      : [{ company: "", role: "", period: "", description: "" }];

  const rawEdu = parseSafeArray(prof.education, []);
  const cleanEdu =
    rawEdu.length > 0
      ? rawEdu.map((ed: any) => ({
          institution: String(ed?.institution || ""),
          degree: String(ed?.degree || ""),
          period: String(ed?.period || ""),
        }))
      : [{ institution: "", degree: "", period: "" }];

  const rawCourses = parseSafeArray(prof.courses, []);
  const cleanCourses = rawCourses.map((c: any) => ({
    name: String(c?.name || ""),
    institution: String(c?.institution || ""),
    hours: String(c?.hours || ""),
  }));

  const rawLangs = parseSafeArray(prof.languages, []);
  const cleanLangs = rawLangs.map((l: any) => ({
    name: String(l?.name || ""),
    level: String(l?.level || ""),
  }));

  return {
    full_name: String(prof.full_name || ""),
    title: String(prof.title || ""),
    bio: String(prof.bio || ""),
    phone: String(prof.phone || ""),
    birth_date: String(prof.birth_date || ""),
    marital_status: String(prof.marital_status || ""),
    cnh: String(prof.cnh || ""),
    street: String(prof.street || ""),
    address_number: String(prof.address_number || ""),
    neighborhood: String(prof.neighborhood || ""),
    city: String(prof.city || ""),
    state: String(prof.state || ""),
    zip_code: String(prof.zip_code || ""),
    area: String(prof.area || ""),
    seniority: String(prof.seniority || ""),
    availability: String(prof.availability || ""),
    shift_preference: String(prof.shift_preference || ""),
    skills: cleanSkills,
    experiences: cleanExp,
    education: cleanEdu,
    courses: cleanCourses,
    languages: cleanLangs,
    photo_url: prof.photo_url || null,
  };
}

function AppMain() {
  const {
    firebaseUser,
    userRecord,
    authReady,
    signingIn,
    signInWithGoogle,
    signInWithEmailPassword,
    registerWithEmailPassword,
    sendResetPasswordEmail,
    resendVerificationEmail,
    changeCurrentUserPassword,
    logoutFirebase,
    refreshUserRecord,
  } = useFirebase();

  const MURAL_PAGE_SIZE = 9;
  const APPLICANTS_PAGE_SIZE = 10;

  const [tab, setTab] = useState<"inicio" | "cadastro" | "talentos" | "empresas" | "meu_curriculo" | "sejuvir" | "vagas">("inicio");
  const [currentUser, setCurrentUser] = useState<UserAuth | null>(null);
  const [myProfile, setMyProfile] = useState<CandidateProfile | null>(null);
  const [publicTalentsCount, setPublicTalentsCount] = useState<number>(40);

  const [forcePwdModalOpen, setForcePwdModalOpen] = useState(false);
  const [forcePwdNew, setForcePwdNew] = useState("");
  const [forcePwdConfirm, setForcePwdConfirm] = useState("");
  const [forcePwdError, setForcePwdError] = useState("");
  const [forcePwdBusy, setForcePwdBusy] = useState(false);

  useEffect(() => {
    if (userRecord) {
      setCurrentUser({
        id: userRecord.id,
        uid: userRecord.uid,
        email: userRecord.email,
        name: userRecord.name,
        role: userRecord.role,
      });
      if (userRecord.force_password_change) {
        setForcePwdModalOpen(true);
      }
    } else if (authReady) {
      setCurrentUser(null);
      setMyProfile(null);
      setForcePwdModalOpen(false);
    }
  }, [userRecord, authReady]);

  const isSejuvirAdmin = Boolean(
    currentUser?.role === "admin" ||
    (currentUser?.email && String(currentUser.email).toLowerCase() === "paulo.marteus@gmail.com") ||
    (currentUser?.email && String(currentUser.email).toLowerCase() === "sejuvir@carutapera.ma.gov.br")
  );
  const isRecruiter = currentUser?.role === "recruiter";
  const isCandidate = currentUser?.role === "candidate";

  // Admin SEJUVIR: Gestão de Contato e Acesso de cada jovem
  const [editingCredentialsCand, setEditingCredentialsCand] = useState<CandidateProfile | null>(null);
  const [credForm, setCredForm] = useState({
    name: "",
    email: "",
    phone: "",
  });
  const [savingCredentials, setSavingCredentials] = useState(false);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Admin SEJUVIR: Gestão Completa de Empresas Credenciadas
  const [adminCompanies, setAdminCompanies] = useState<CompanyAccount[]>([]);
  const [loadingAdminCompanies, setLoadingAdminCompanies] = useState(false);
  const [companySearch, setCompanySearch] = useState("");
  const [companyModalOpen, setCompanyModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<CompanyAccount | null>(null);
  const [adminCompanyForm, setAdminCompanyForm] = useState(buildEmptyAdminCompanyForm);
  const [savingAdminCompany, setSavingAdminCompany] = useState(false);
  const [adminCompanyError, setAdminCompanyError] = useState("");
  const [copiedCompanyCreds, setCopiedCompanyCreds] = useState(false);
  const [deleteCompanyTarget, setDeleteCompanyTarget] = useState<CompanyAccount | null>(null);
  const [deletingCompany, setDeletingCompany] = useState(false);

  // Admin SEJUVIR: Redefinição de senha de empresas (nova senha direta no Auth ou e-mail de recuperação)
  const [adminResetCompanyTarget, setAdminResetCompanyTarget] = useState<CompanyAccount | null>(null);
  const [adminResetMode, setAdminResetMode] = useState<"direct" | "email">("direct");
  const [adminTempPasswordInput, setAdminTempPasswordInput] = useState("");
  const [adminResetConfirmPasswordInput, setAdminResetConfirmPasswordInput] = useState("");
  const [adminResetForceChange, setAdminResetForceChange] = useState(false);
  const [showAdminResetPwd, setShowAdminResetPwd] = useState(false);
  const [showAdminResetConfirmPwd, setShowAdminResetConfirmPwd] = useState(false);
  const [adminResetBusy, setAdminResetBusy] = useState(false);
  const [adminResetFeedback, setAdminResetFeedback] = useState("");
  const [adminResetError, setAdminResetError] = useState("");

  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [candidateSearch, setCandidateSearch] = useState("");
  const [candidateAreaFilter, setCandidateAreaFilter] = useState("todos");
  const [candidateNeighborhoodFilter, setCandidateNeighborhoodFilter] = useState("todos");
  const [candidateSeniorityFilter, setCandidateSeniorityFilter] = useState("todos");
  const [candidateShiftFilter, setCandidateShiftFilter] = useState("todos");
  const [candidateSortBy, setCandidateSortBy] = useState<"recent" | "name" | "photo" | "experience">("recent");
  const [lastTalentSyncTime, setLastTalentSyncTime] = useState<string | null>(null);

  // --- MURAL DE VAGAS, CARROSSEL DA HOME & CANDIDATURAS ---
  const [homeJobs, setHomeJobs] = useState<any[]>([]);
  const [loadingHomeJobs, setLoadingHomeJobs] = useState(true);
  const [homeJobsError, setHomeJobsError] = useState("");

  const [jobs, setJobs] = useState<any[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [jobsError, setJobsError] = useState("");
  const [jobSearch, setJobSearch] = useState("");
  const [jobModalityFilter, setJobModalityFilter] = useState("todos");
  const [jobCityFilter, setJobCityFilter] = useState("todos");
  const [jobAreaFilter, setJobAreaFilter] = useState("todos");
  const [jobTypeFilter, setJobTypeFilter] = useState("todos");
  const [jobExperienceFilter, setJobExperienceFilter] = useState("todos");
  const [muralPage, setMuralPage] = useState(1);
  const [selectedJob, setSelectedJob] = useState<any | null>(null);
  const [showJobDetailModal, setShowJobDetailModal] = useState(false);
  const [myApplications, setMyApplications] = useState<any[]>([]);
  const [loadingApplications, setLoadingApplications] = useState(false);
  const [applyingJobId, setApplyingJobId] = useState<number | null>(null);
  const [companyJobs, setCompanyJobs] = useState<any[]>([]);
  const [loadingCompanyJobs, setLoadingCompanyJobs] = useState(false);
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<any | null>(null);
  const [jobForm, setJobForm] = useState<Record<string, any>>(() => buildEmptyJobForm("", false));
  const [savingJob, setSavingJob] = useState(false);
  const [uploadingJobImage, setUploadingJobImage] = useState(false);
  const [jobFormError, setJobFormError] = useState("");
  const [deleteJobTarget, setDeleteJobTarget] = useState<any | null>(null);
  const [deletingJob, setDeletingJob] = useState(false);
  const [jobApplicantsModalJob, setJobApplicantsModalJob] = useState<any | null>(null);
  const [jobApplicantsList, setJobApplicantsList] = useState<any[]>([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [applicantsPage, setApplicantsPage] = useState(1);
  const [companyTabSub, setCompanyTabSub] = useState<"mural" | "minhas_vagas" | "publicar" | "candidaturas">("mural");

  // Modais de pausa administrativa e atualização de prazo ao reativar
  const [pauseModalJob, setPauseModalJob] = useState<any | null>(null);
  const [pauseReasonInput, setPauseReasonInput] = useState("");
  const [pausingJobBusy, setPausingJobBusy] = useState(false);
  const [reactivateDeadlineJob, setReactivateDeadlineJob] = useState<any | null>(null);
  const [reactivateDeadlineDate, setReactivateDeadlineDate] = useState("");
  const [reactivateDeadlineType, setReactivateDeadlineType] = useState<"data" | "preenchimento">("data");
  const [reactivatingJobBusy, setReactivatingJobBusy] = useState(false);

  const handleAuthExpired = (customMessage?: string) => {
    setJobModalOpen(false);
    setLoginModalOpen(true);
    showToast(customMessage || "Entre com seu e-mail e senha ou conta Google para continuar.");
  };

  const buildDefaultJobForm = () =>
    buildEmptyJobForm(currentUser?.name || "", isSejuvirAdmin);

  const openNewJobModal = () => {
    setEditingJob(null);
    setJobFormError("");
    setJobForm(buildDefaultJobForm());
    if (isSejuvirAdmin && adminCompanies.length === 0) {
      loadAdminCompanies(true);
    }
    setJobModalOpen(true);
  };

  const openEditJobModal = (job: any) => {
    setEditingJob(job);
    setJobFormError("");
    if (isSejuvirAdmin && adminCompanies.length === 0) {
      loadAdminCompanies(true);
    }
    const rawMod = String(job.modality || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
    const normalizedMod =
      rawMod === "presencial" || rawMod === "hibrido" || rawMod === "remoto" ? rawMod : "";
    const matchedCompany = adminCompanies.find(
      (c) =>
        (job.ownerUid && c.uid === job.ownerUid) ||
        (job.company_name &&
          c.company_name.toLowerCase().trim() === String(job.company_name).toLowerCase().trim())
    );
    setJobForm({
      title: job.title || "",
      company_name: job.company_name || "",
      selected_company_doc_id: matchedCompany ? matchedCompany._docId : "__custom__",
      target_owner_uid: job.ownerUid || "",
      target_recruiter_id: job.recruiter_id ?? "",
      professional_area: job.professional_area || "",
      opportunity_type: job.opportunity_type || "",
      modality: normalizedMod,
      status: job.status || "publicada",
      vacancy_count: job.vacancy_count ?? "",
      description: job.description || "",
      requirements: Array.isArray(job.requirements) && job.requirements.length > 0 ? job.requirements : [""],
      experience_required: job.experience_required || "",
      education_required: job.education_required || "",
      city: job.city || "",
      state: job.state || "",
      neighborhood: job.neighborhood || "",
      address: job.address || "",
      address_number: job.address_number || "",
      address_complement: job.address_complement || "",
      location: job.location || "",
      work_days: job.work_days || "",
      schedule_info: job.schedule_info || "",
      workload: job.workload || "",
      salary_type: job.salary_type || "",
      salary_range: job.salary_range || "",
      salary_periodicity: job.salary_periodicity || "",
      show_salary: job.show_salary !== false,
      benefits: job.benefits || "",
      deadline: job.deadline ? String(job.deadline).split("T")[0] : "",
      deadline_type: job.deadline_type || "",
      start_forecast: job.start_forecast || "",
      whatsapp_contact: job.whatsapp_contact || "",
      email_contact: job.email_contact || "",
      image_url: job.image_url || "",
    });
    setJobModalOpen(true);
  };

  const openJobDetailLive = async (jobOrId: any) => {
    const rawId = typeof jobOrId === "object" && jobOrId ? (jobOrId._docId || jobOrId.id) : jobOrId;
    if (typeof jobOrId === "object" && jobOrId) {
      setSelectedJob(jobOrId);
      setShowJobDetailModal(true);
    }
    try {
      const fresh = await fetchJobById(rawId);
      if (fresh) {
        setSelectedJob(fresh);
        setShowJobDetailModal(true);
      } else if (typeof jobOrId !== "object") {
        showToast("Esta vaga não está mais disponível.");
      }
    } catch {
      if (typeof jobOrId !== "object") {
        showToast("Não foi possível carregar os detalhes desta vaga.");
      }
    }
  };

  const loadHomeJobs = async (silent = false) => {
    if (!silent) setLoadingHomeJobs(true);
    setHomeJobsError("");
    try {
      const list = await fetchHomeJobs(12);
      setHomeJobs(list);
    } catch (err: any) {
      console.warn("Aviso ao carregar vagas da página inicial:", err);
      setHomeJobsError("Não foi possível carregar as vagas");
    } finally {
      setLoadingHomeJobs(false);
    }
  };

  useEffect(() => {
    loadHomeJobs(false);
    loadJobs(true);
    try {
      const params = new URLSearchParams(window.location.search);
      const vagaParam = params.get("vaga");
      if (vagaParam) {
        setTab("vagas");
        openJobDetailLive(vagaParam);
      }
    } catch {}
  }, []);

  const loadJobs = async (silent = false) => {
    if (!silent) setLoadingJobs(true);
    setJobsError("");
    try {
      const list = await fetchPublicJobs({
        search: jobSearch,
        modality: jobModalityFilter,
        city: jobCityFilter,
        area: jobAreaFilter,
        opportunity_type: jobTypeFilter,
        experience: jobExperienceFilter,
      });
      setJobs(list);
    } catch (err: any) {
      console.warn("Aviso ao carregar vagas:", err);
      const friendly = toFriendlyUiError(err, "job");
      setJobsError(friendly);
      if (!silent) showToast(friendly);
    } finally {
      if (!silent) setLoadingJobs(false);
    }
  };

  const loadMyApplications = async () => {
    if (!currentUser || !firebaseUser) return;
    setLoadingApplications(true);
    try {
      const list = await fetchApplicationsForUser({
        uid: firebaseUser.uid,
        role: currentUser.role,
      });
      setMyApplications(list);
    } catch (err) {
      console.warn("Aviso ao carregar candidaturas:", err);
    } finally {
      setLoadingApplications(false);
    }
  };

  const loadCompanyJobs = async () => {
    if (!currentUser || !firebaseUser || (currentUser.role !== "recruiter" && !isSejuvirAdmin)) return;
    setLoadingCompanyJobs(true);
    try {
      const list = await fetchCompanyJobs(firebaseUser.uid, isSejuvirAdmin);
      setCompanyJobs(list);
    } catch (err) {
      console.warn("Aviso ao carregar vagas da empresa:", err);
      showToast(toFriendlyUiError(err, "job"));
    } finally {
      setLoadingCompanyJobs(false);
    }
  };

  useEffect(() => {
    setMuralPage(1);
    if (tab === "vagas") {
      loadJobs();
      if (currentUser && firebaseUser) {
        loadMyApplications();
        if (currentUser.role === "recruiter" || isSejuvirAdmin) {
          loadCompanyJobs();
        }
      }
    } else if (tab === "inicio") {
      loadHomeJobs(true);
      if (currentUser && firebaseUser && isCandidate) {
        loadMyApplications();
      }
    }
  }, [tab, jobSearch, jobModalityFilter, jobCityFilter, jobAreaFilter, jobTypeFilter, jobExperienceFilter, currentUser?.uid]);

  const handleApplyJob = async (jobId: number) => {
    if (applyingJobId !== null) return;

    const candidateJob =
      jobs.find((j) => Number(j.id) === Number(jobId)) ||
      homeJobs.find((j) => Number(j.id) === Number(jobId)) ||
      selectedJob;

    if (!currentUser || !firebaseUser) {
      showToast("Entre na sua conta (ou crie seu currículo) para enviar sua candidatura com 1 clique.");
      sessionStorage.setItem("juvrriculo_pending_job_id", String(jobId));
      setShowJobDetailModal(false);
      setLoginModalOpen(true);
      return;
    }
    if (isCandidate && !myProfile) {
      sessionStorage.setItem("juvrriculo_pending_job_id", String(jobId));
      showToast("Preencha seu currículo antes de se candidatar. Você voltará para esta vaga ao concluir!");
      setShowJobDetailModal(false);
      setTab("cadastro");
      return;
    }

    const targetJob = candidateJob;
    if (!targetJob) {
      showToast("Vaga não encontrada.");
      return;
    }

    setApplyingJobId(jobId);
    try {
      await applyToJob({
        job: targetJob,
        profile: myProfile || {
          id: currentUser.id,
          full_name: currentUser.name,
          email: currentUser.email,
        },
        userUid: firebaseUser.uid,
        userId: currentUser.id,
        userEmail: currentUser.email,
        userName: currentUser.name,
      });
      showToast("🎉 Candidatura enviada com sucesso! A empresa recebeu seu currículo.");
      await Promise.all([loadMyApplications(), loadJobs(true)]);
      if (selectedJob && Number(selectedJob.id) === Number(jobId)) {
        setSelectedJob((prev: any) =>
          prev ? { ...prev, applications_count: (prev.applications_count || 0) + 1 } : prev
        );
        setShowJobDetailModal(false);
      }
    } catch (err: any) {
      showToast(toFriendlyUiError(err, "job"));
      await loadJobs(true);
      if (selectedJob && Number(selectedJob.id) === Number(jobId)) {
        try {
          const fresh = await fetchJobById(selectedJob._docId || selectedJob.id);
          if (fresh) setSelectedJob(fresh);
        } catch {}
      }
    } finally {
      setApplyingJobId(null);
    }
  };

  const handleWithdrawApplication = async (appId: number) => {
    const target = myApplications.find((a) => Number(a.id) === Number(appId));
    try {
      await withdrawApplication(target?._docId || appId);
      showToast("Candidatura retirada com sucesso.");
      await Promise.all([loadMyApplications(), loadJobs(true)]);
    } catch (err: any) {
      showToast(toFriendlyUiError(err, "job"));
    }
  };

  const handleJobImageUpload = async (file: File) => {
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowed.includes(file.type.toLowerCase())) {
      setJobFormError("Formato inválido. Selecione uma imagem JPG, PNG ou WebP.");
      showToast("Formato inválido. Use JPG, PNG ou WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setJobFormError("A imagem selecionada excede o limite de 5MB.");
      showToast("A imagem deve ter no máximo 5MB.");
      return;
    }

    if (!firebaseUser) {
      handleAuthExpired("Entre na sua conta empresarial antes de anexar a imagem da vaga.");
      return;
    }

    setUploadingJobImage(true);
    setJobFormError("");
    try {
      let dataUrl = await compressImageFile(file, 800, 0.72);
      if (dataUrl.length > 420000) {
        dataUrl = await compressImageFile(file, 560, 0.58);
      }
      if (dataUrl.length > 445000) {
        throw new Error("A imagem ainda está muito pesada. Selecione um arquivo menor.");
      }

      setJobForm((prev) => ({ ...prev, image_url: dataUrl }));
      showToast("Imagem otimizada e anexada com sucesso!");
    } catch (err: any) {
      const msg = err?.message || "Erro ao processar imagem da vaga.";
      setJobFormError(msg);
      showToast(msg);
    } finally {
      setUploadingJobImage(false);
    }
  };

  const handleRemoveJobImage = async () => {
    setJobForm((prev) => ({ ...prev, image_url: "" }));
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingJob || uploadingJobImage) return;
    setJobFormError("");

    const cleanTitle = String(jobForm.title || "").trim();
    const cleanCompany = String(jobForm.company_name || "").trim();
    const cleanDescription = String(jobForm.description || "").trim();
    const cleanArea = String(jobForm.professional_area || "").trim();
    const cleanType = String(jobForm.opportunity_type || "").trim();
    const cleanModality = String(jobForm.modality || "").trim();
    const cleanStatus = String(jobForm.status || "publicada").trim();
    const cleanCity = String(jobForm.city || "").trim();
    const cleanState = String(jobForm.state || "").trim();
    const cleanAddress = String(jobForm.address || "").trim();
    const cleanAddressNumber = String(jobForm.address_number || "").trim();
    const cleanAddressComplement = String(jobForm.address_complement || "").trim();
    const vacancyNum = Number(jobForm.vacancy_count);

    if (!cleanTitle || !cleanCompany || !cleanDescription || !cleanArea || !cleanType || !cleanModality) {
      const msg =
        "Preencha Título, Nome da empresa, Área da Profissão, Tipo de Oportunidade, Modalidade e Descrição da vaga.";
      setJobFormError(msg);
      showToast(msg);
      return;
    }

    if ((cleanModality === "presencial" || cleanModality === "hibrido") && (!cleanCity || !cleanState)) {
      const msg = "Para vagas presenciais ou híbridas, informe Cidade e Estado (UF).";
      setJobFormError(msg);
      showToast(msg);
      return;
    }

    if (!Number.isInteger(vacancyNum) || vacancyNum < 1) {
      const msg = "Informe uma quantidade de vagas válida (número inteiro maior ou igual a 1).";
      setJobFormError(msg);
      showToast(msg);
      return;
    }

    if (!firebaseUser || !currentUser) {
      handleAuthExpired("Entre na sua conta empresarial antes de publicar uma vaga.");
      return;
    }

    setSavingJob(true);
    try {
      const cleanReqs = ((jobForm.requirements as string[]) || []).filter((r: any) => r && String(r).trim());
      const streetSummary = [cleanAddress, cleanAddressNumber ? `nº ${cleanAddressNumber}` : "", cleanAddressComplement]
        .filter(Boolean)
        .join(", ");
      const cityUfSummary = [cleanCity, cleanState].filter(Boolean).join(" - ");
      const computedLocation =
        cleanModality === "remoto"
          ? String(jobForm.location || "Trabalho Remoto").trim()
          : [streetSummary, jobForm.neighborhood ? String(jobForm.neighborhood).trim() : "", cityUfSummary]
              .filter(Boolean)
              .join(" • ");

      const payload = {
        ...jobForm,
        title: cleanTitle,
        company_name: cleanCompany,
        professional_area: cleanArea,
        opportunity_type: cleanType,
        modality: cleanModality,
        status: cleanStatus,
        description: cleanDescription,
        vacancy_count: vacancyNum,
        address: cleanAddress,
        address_number: cleanAddressNumber,
        address_complement: cleanAddressComplement,
        location: computedLocation,
        deadline: jobForm.deadline_type === "preenchimento" ? null : jobForm.deadline || null,
        requirements: cleanReqs,
      };

      await saveJobRequest(payload, {
        editingJob,
        ownerUid: firebaseUser.uid,
        recruiterId: currentUser.id,
        isAdmin: isSejuvirAdmin,
      });

      showToast(editingJob ? "Vaga atualizada com sucesso!" : "Vaga publicada com sucesso no Mural!");
      setJobModalOpen(false);
      setEditingJob(null);
      setJobForm(buildEmptyJobForm(currentUser?.name || "", isSejuvirAdmin));
      setJobFormError("");
      await Promise.all([loadHomeJobs(true), loadJobs(), loadCompanyJobs()]);
      setCompanyTabSub("minhas_vagas");
    } catch (err: any) {
      const msg = toFriendlyUiError(err, "job");
      setJobFormError(msg);
      showToast(msg);
    } finally {
      setSavingJob(false);
    }
  };

  const handleChangeJobStatus = async (
    jobId: number,
    newStatus: "publicada" | "pausada" | "encerrada",
    extraOptions?: { reason?: string; newDeadline?: string | null; newDeadlineType?: string | null }
  ) => {
    if (!firebaseUser) {
      handleAuthExpired();
      return;
    }
    const targetJob =
      companyJobs.find((j) => Number(j.id) === Number(jobId)) ||
      jobs.find((j) => Number(j.id) === Number(jobId)) ||
      homeJobs.find((j) => Number(j.id) === Number(jobId));

    if (isSejuvirAdmin && newStatus === "pausada" && !extraOptions?.reason) {
      setPauseModalJob(targetJob || { id: jobId, title: "Vaga selecionada" });
      setPauseReasonInput("");
      return;
    }

    try {
      await updateJobStatus(targetJob?._docId || jobId, newStatus, {
        isAdmin: isSejuvirAdmin,
        reason: extraOptions?.reason,
        newDeadline: extraOptions?.newDeadline,
        newDeadlineType: extraOptions?.newDeadlineType,
      });
      const label =
        newStatus === "publicada"
          ? "publicada"
          : newStatus === "pausada"
          ? "pausada"
          : "encerrada";
      showToast(`Vaga marcada como ${label} com sucesso.`);
      await Promise.all([loadHomeJobs(true), loadJobs(true), loadCompanyJobs()]);
    } catch (err: any) {
      if (err instanceof JobReactivationDeadlineError || err?.code === "JOB_DEADLINE_EXPIRED") {
        setReactivateDeadlineJob(targetJob || { id: jobId, title: "Vaga" });
        setReactivateDeadlineDate("");
        setReactivateDeadlineType("data");
        showToast("O prazo de inscrição desta vaga venceu. Atualize o prazo para reativar.");
        return;
      }
      showToast(toFriendlyUiError(err, "job"));
    }
  };

  const handleConfirmAdminPauseJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pauseModalJob || !isSejuvirAdmin || pausingJobBusy) return;
    const reason = pauseReasonInput.trim();
    if (!reason) {
      showToast("Informe o motivo da pausa administrativa.");
      return;
    }
    setPausingJobBusy(true);
    try {
      await updateJobStatus(pauseModalJob._docId || pauseModalJob.id, "pausada", {
        isAdmin: true,
        reason,
      });
      showToast("Vaga pausada por intervenção administrativa da SEJUVIR.");
      setPauseModalJob(null);
      setPauseReasonInput("");
      await Promise.all([loadHomeJobs(true), loadJobs(true), loadCompanyJobs()]);
    } catch (err: any) {
      showToast(toFriendlyUiError(err, "job"));
    } finally {
      setPausingJobBusy(false);
    }
  };

  const handleConfirmReactivateWithDeadline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reactivateDeadlineJob || reactivatingJobBusy) return;
    if (reactivateDeadlineType === "data") {
      if (!reactivateDeadlineDate) {
        showToast("Selecione uma nova data limite futura para reativar a vaga.");
        return;
      }
      if (isJobExpired({ deadline: reactivateDeadlineDate, deadline_type: "data" })) {
        showToast("A nova data limite precisa ser hoje ou uma data futura.");
        return;
      }
    }
    setReactivatingJobBusy(true);
    try {
      await updateJobStatus(reactivateDeadlineJob._docId || reactivateDeadlineJob.id, "publicada", {
        isAdmin: isSejuvirAdmin,
        newDeadline: reactivateDeadlineType === "preenchimento" ? null : reactivateDeadlineDate,
        newDeadlineType: reactivateDeadlineType,
      });
      showToast("Prazo atualizado e vaga reativada no mural!");
      setReactivateDeadlineJob(null);
      setReactivateDeadlineDate("");
      await Promise.all([loadHomeJobs(true), loadJobs(true), loadCompanyJobs()]);
    } catch (err: any) {
      showToast(toFriendlyUiError(err, "job"));
    } finally {
      setReactivatingJobBusy(false);
    }
  };

  const handleConfirmDeleteJob = async () => {
    if (!deleteJobTarget || deletingJob) return;
    if (!firebaseUser) {
      setDeleteJobTarget(null);
      handleAuthExpired();
      return;
    }
    setDeletingJob(true);
    try {
      await softDeleteJob(deleteJobTarget._docId || deleteJobTarget.id, { isAdmin: isSejuvirAdmin });
      if (selectedJob && String(selectedJob._docId || selectedJob.id) === String(deleteJobTarget._docId || deleteJobTarget.id)) {
        setSelectedJob(null);
        setShowJobDetailModal(false);
      }
      showToast("Vaga removida com sucesso.");
      setDeleteJobTarget(null);
      await Promise.all([loadHomeJobs(true), loadJobs(true), loadCompanyJobs()]);
    } catch (err: any) {
      showToast(toFriendlyUiError(err, "job"));
    } finally {
      setDeletingJob(false);
    }
  };

  const loadJobApplicants = async (job: any) => {
    setJobApplicantsModalJob(job);
    setApplicantsPage(1);
    setLoadingApplicants(true);
    try {
      if (!firebaseUser || !currentUser) {
        setJobApplicantsList([]);
        return;
      }
      const list = await fetchJobApplications({
        jobDocId: String(job._docId || job.id),
        userUid: firebaseUser.uid,
        isAdmin: isSejuvirAdmin,
      });
      setJobApplicantsList(list);
    } catch (err: any) {
      setJobApplicantsList([]);
      showToast(toFriendlyUiError(err, "job"));
    } finally {
      setLoadingApplicants(false);
    }
  };

  const handleUpdateAppStatus = async (appId: number, newStatus: string) => {
    const target = jobApplicantsList.find((a) => Number(a.id) === Number(appId));
    try {
      await updateApplicationStatus(target?._docId || appId, newStatus as any);
      showToast("Status da candidatura atualizado!");
      if (jobApplicantsModalJob) {
        await loadJobApplicants(jobApplicantsModalJob);
      }
      await loadMyApplications();
    } catch (err: any) {
      showToast(toFriendlyUiError(err, "job"));
    }
  };

  // Candidate detail modal

  const [selectedCandidate, setSelectedCandidate] = useState<CandidateProfile | null>(null);
  const [brandModalOpen, setBrandModalOpen] = useState(false);

  // Confirmation Modal after registration with credentials
  const [confirmationModal, setConfirmationModal] = useState<{
    open: boolean;
    name: string;
    email: string;
    profileId?: number;
    downloadUrl?: string;
    photoUrl?: string;
    profileData?: any;
    pendingJobId?: string;
  } | null>(null);

  const [copiedCredentials, setCopiedCredentials] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Notifications
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // Form states for Candidate Registration
  const [candPhotoPreview, setCandPhotoPreview] = useState<string | null>(null);
  const [candPhotoFile, setCandPhotoFile] = useState<File | null>(null);
  const [regStep, setRegStep] = useState<1 | 2 | 3>(1);
  const [showAllRegSteps, setShowAllRegSteps] = useState<boolean>(false);
  const [showExtraCourses, setShowExtraCourses] = useState<boolean>(false);

  const [candForm, setCandForm] = useState(buildEmptyCandForm);

  const [resumePdfFile, setResumePdfFile] = useState<File | null>(null);
  const [submittingCandidate, setSubmittingCandidate] = useState(false);
  const [candidateError, setCandidateError] = useState("");
  const [candEmailExists, setCandEmailExists] = useState(false);
  const [candResetSending, setCandResetSending] = useState(false);
  const [candResetSentMsg, setCandResetSentMsg] = useState("");
  const [emailCheckLoading, setEmailCheckLoading] = useState(false);
  const [emailDuplicateWarning, setEmailDuplicateWarning] = useState<string | null>(null);

  // Edit My Profile state
  const [isEditingMyProfile, setIsEditingMyProfile] = useState(false);
  const [editFormData, setEditFormData] = useState<any>(() => buildSafeEditFormData(myProfile));
  const [editPhotoPreview, setEditPhotoPreview] = useState<string | null>(() => myProfile?.photo_url || null);
  const [editPhotoFile, setEditPhotoFile] = useState<File | null>(null);
  const [savingEditProfile, setSavingEditProfile] = useState(false);
  const [editSkillInput, setEditSkillInput] = useState("");

  // Modal de Confirmação de Exclusão (Próprio Jovem ou Admin SEJUVIR)
  const [deleteModalTarget, setDeleteModalTarget] = useState<{
    id: number;
    _docId?: string;
    name: string;
    email?: string;
    isSelf: boolean;
  } | null>(null);
  const [deletingProfile, setDeletingProfile] = useState(false);

  // Company registration form (abre 100% vazio para novos cadastros)
  const [companyForm, setCompanyForm] = useState(buildEmptyCompanyForm);
  const [submittingCompany, setSubmittingCompany] = useState(false);
  const [companyError, setCompanyError] = useState("");
  const [companyEmailExists, setCompanyEmailExists] = useState(false);
  const [companyResetSending, setCompanyResetSending] = useState(false);
  const [companyResetSentMsg, setCompanyResetSentMsg] = useState("");
  const [companyForgotOpen, setCompanyForgotOpen] = useState(false);
  const [companyForgotEmail, setCompanyForgotEmail] = useState("");
  const [companyForgotMsg, setCompanyForgotMsg] = useState("");
  const [companyForgotErr, setCompanyForgotErr] = useState("");

  const [companyPassword, setCompanyPassword] = useState("");
  const [showCompanyPassword, setShowCompanyPassword] = useState(false);
  const [candPassword, setCandPassword] = useState("");
  const [showCandPassword, setShowCandPassword] = useState(false);

  // Login modal
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [resetSentMsg, setResetSentMsg] = useState("");
  const [sendingReset, setSendingReset] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [checkingVerification, setCheckingVerification] = useState(false);

  const resetAllCreationForms = () => {
    setCandForm(buildEmptyCandForm());
    setCandPassword("");
    setCandPhotoPreview(null);
    setCandPhotoFile(null);
    setResumePdfFile(null);
    setRegStep(1);
    setCandidateError("");
    setCandEmailExists(false);
    setCandResetSentMsg("");
    setEmailDuplicateWarning(null);
    setCompanyForm(buildEmptyCompanyForm());
    setCompanyPassword("");
    setCompanyError("");
    setCompanyEmailExists(false);
    setCompanyResetSentMsg("");
    setAdminCompanyForm(buildEmptyAdminCompanyForm());
  };

  // Se o jovem estiver logado, busca exclusivamente o currículo dele no Firestore
  useEffect(() => {
    if (!isCandidate || !currentUser || !firebaseUser) return;
    let isMounted = true;
    (async () => {
      try {
        const list = await fetchProfilesForUser({
          uid: firebaseUser.uid,
          email: currentUser.email,
          role: "candidate",
          emailVerified: firebaseUser.emailVerified,
        });
        if (isMounted && Array.isArray(list) && list.length > 0) {
          setMyProfile(list[0]);
        }
      } catch (err) {
        console.warn("Aviso ao buscar meu currículo:", err);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [isCandidate, currentUser?.uid, firebaseUser?.uid, firebaseUser?.emailVerified]);

  // Sync profile data to editFormData when myProfile changes
  useEffect(() => {
    if (myProfile) {
      setEditFormData(buildSafeEditFormData(myProfile));
      setEditPhotoPreview(myProfile.photo_url || null);
    }
  }, [myProfile]);

  // Load candidate list exclusively from Firestore
  const loadCandidates = async (overrideUser?: UserAuth | null, _unusedToken?: string, silent = false) => {
    if (!silent) setLoadingCandidates(true);
    const activeUser = overrideUser || currentUser;

    if (!activeUser || !firebaseUser) {
      setCandidates([]);
      if (!silent) setLoadingCandidates(false);
      return;
    }

    if (activeUser.role === "candidate") {
      if (myProfile) {
        setCandidates([myProfile]);
      }
      if (!silent) setLoadingCandidates(false);
      return;
    }

    if (activeUser.role === "recruiter" || activeUser.role === "admin") {
      try {
        const safeCandidates = await fetchProfilesForUser({
          uid: activeUser.uid || firebaseUser.uid,
          email: activeUser.email,
          role: activeUser.role,
        });
        setCandidates(safeCandidates);
        setPublicTalentsCount(safeCandidates.length);
        setLastTalentSyncTime(
          new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
        );
        if (activeUser.role === "admin") {
          syncPublicStatsSummary({
            total_profiles: safeCandidates.length,
            total_jobs: jobs.length,
          }).catch(() => {});
        }
      } catch (err) {
        console.warn("Aviso ao carregar perfis no Firestore:", err);
      }
    } else {
      setCandidates([]);
    }
    if (!silent) setLoadingCandidates(false);
  };

  // Busca contador público no Firestore para exibir na página inicial
  useEffect(() => {
    let isMounted = true;
    fetchPublicStats()
      .then((stats) => {
        if (isMounted) {
          setPublicTalentsCount(stats.total_profiles);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  const loadAdminCompanies = async (silent = false) => {
    if (!isSejuvirAdmin || !firebaseUser) return;
    if (!silent) setLoadingAdminCompanies(true);
    try {
      const list = await fetchAllCompanies();
      setAdminCompanies(list);
    } catch (err) {
      console.warn("Aviso ao carregar empresas cadastradas:", err);
    } finally {
      if (!silent) setLoadingAdminCompanies(false);
    }
  };

  useEffect(() => {
    if ((tab === "talentos" || tab === "sejuvir") && firebaseUser && currentUser) {
      loadCandidates();
    }
    if (tab === "sejuvir" && isSejuvirAdmin && firebaseUser) {
      loadAdminCompanies();
      loadCompanyJobs();
    }
  }, [tab, currentUser?.role, firebaseUser?.uid]);

  // Regra Estrita: Se o candidato estiver na aba 'talentos', redireciona instantaneamente para 'meu_curriculo'
  useEffect(() => {
    if (isCandidate && tab === "talentos") {
      setTab("meu_curriculo");
    }
  }, [tab, isCandidate]);

  // Atualização ao focar janela
  useEffect(() => {
    if (!currentUser || !firebaseUser || (currentUser.role !== "recruiter" && currentUser.role !== "admin")) return;
    const handleFocus = () => {
      if (tab === "talentos" || tab === "sejuvir") {
        loadCandidates(undefined, undefined, true);
      }
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [tab, currentUser?.role, firebaseUser?.uid]);

  const handleLogout = async () => {
    try {
      await logoutFirebase();
    } catch {}
    setCurrentUser(null);
    setMyProfile(null);
    setCandidates([]);
    setMyApplications([]);
    setCompanyJobs([]);
    setForcePwdModalOpen(false);
    setEditingJob(null);
    resetAllCreationForms();
    setTab("inicio");
    showToast("Sessão finalizada.");
  };

  const navigateAfterSignIn = async (resolved: FirebaseUserRecord) => {
    setLoginModalOpen(false);
    setLoginPassword("");
    setResetSentMsg("");

    if (resolved.force_password_change) {
      setForcePwdModalOpen(true);
      setForcePwdNew("");
      setForcePwdConfirm("");
      setForcePwdError("");
    }

    const pendingJobId = sessionStorage.getItem("juvrriculo_pending_job_id");

    if (resolved.role === "admin") {
      setTab("sejuvir");
      showToast(`Bem-vindo, ${resolved.name}!`);
      return;
    }
    if (resolved.role === "recruiter") {
      setTab("talentos");
      showToast(`Bem-vindo, ${resolved.name}!`);
      return;
    }

    const profs = await fetchProfilesForUser({
      uid: resolved.uid,
      email: resolved.email,
      role: "candidate",
      emailVerified: resolved.emailVerified,
    });
    if (profs.length > 0) {
      setMyProfile(profs[0]);
      if (pendingJobId) {
        sessionStorage.removeItem("juvrriculo_pending_job_id");
        setTab("vagas");
        setCompanyTabSub("mural");
        await openJobDetailLive(pendingJobId);
        showToast(`Bem-vindo(a), ${resolved.name}! Agora você pode concluir sua candidatura.`);
      } else {
        setTab("meu_curriculo");
        showToast(`Bem-vindo(a), ${resolved.name}! Seu currículo está pronto.`);
      }
    } else {
      if (pendingJobId) {
        setTab("cadastro");
        showToast(`Conta conectada (${resolved.email})! Complete seu currículo para voltar à vaga.`);
      } else {
        setTab("meu_curriculo");
        showToast(`Conta conectada (${resolved.email})!`);
      }
    }
  };

  const handleEmailPasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setResetSentMsg("");

    const rawLogin = loginEmail.toLowerCase().trim();
    const isSejuvirAlias = rawLogin === "sejuvir";
    if (!rawLogin || (!isSejuvirAlias && !rawLogin.includes("@"))) {
      setLoginError("Informe o e-mail completo cadastrado (ou digite SEJUVIR para acesso administrativo).");
      return;
    }
    if (!loginPassword) {
      setLoginError("Informe sua senha de acesso.");
      return;
    }

    try {
      const resolved = await signInWithEmailPassword(rawLogin, loginPassword);
      if (!resolved) {
        setLoginError("Não foi possível concluir o login. Tente novamente.");
        return;
      }
      await navigateAfterSignIn(resolved);
    } catch (err: any) {
      setLoginError(err?.message || "Login ou senha incorretos.");
    }
  };

  const handleForgotPassword = async () => {
    setLoginError("");
    setResetSentMsg("");
    const cleanEmail = loginEmail.toLowerCase().trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setLoginError("Digite seu e-mail no campo acima primeiro para receber o link de redefinição de senha.");
      return;
    }
    setSendingReset(true);
    try {
      await sendResetPasswordEmail(cleanEmail);
      setResetSentMsg(
        `Enviamos um link para redefinir sua senha para "${cleanEmail}". Verifique sua caixa de entrada e a pasta de spam.`
      );
    } catch (err: any) {
      setLoginError(err?.message || "Não foi possível enviar o e-mail de redefinição.");
    } finally {
      setSendingReset(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoginError("");
    setResetSentMsg("");
    try {
      const resolved = await signInWithGoogle();
      if (!resolved) {
        setLoginError("Não foi possível concluir a autenticação com o Google.");
        return;
      }
      await navigateAfterSignIn(resolved);
    } catch (err: any) {
      const msg = String(err?.message || "");
      if (msg.includes("popup-closed-by-user")) {
        setLoginError("A janela do Google foi fechada antes da conclusão.");
      } else if (msg.includes("popup-blocked")) {
        setLoginError("O navegador bloqueou a janela de login. Permita pop-ups e tente novamente.");
      } else {
        setLoginError(msg || "Erro ao autenticar com o Google.");
      }
    }
  };

  const handleResendVerification = async () => {
    setResendingVerification(true);
    try {
      await resendVerificationEmail();
      showToast("E-mail de confirmação reenviado! Verifique sua caixa de entrada.");
    } catch (err: any) {
      showToast(err?.message || "Não foi possível reenviar o e-mail agora.");
    } finally {
      setResendingVerification(false);
    }
  };

  const handleCheckVerification = async () => {
    setCheckingVerification(true);
    try {
      const refreshed = await refreshUserRecord();
      if (refreshed) {
        if (refreshed.role === "recruiter") {
          setTab("talentos");
          showToast(`E-mail confirmado! Acesso empresarial de ${refreshed.name} liberado.`);
        } else if (refreshed.role === "admin") {
          setTab("sejuvir");
          showToast("Acesso SEJUVIR confirmado!");
        } else {
          const profs = await fetchProfilesForUser({
            uid: refreshed.uid,
            email: refreshed.email,
            role: "candidate",
            emailVerified: true,
          });
          if (profs.length > 0) {
            setMyProfile(profs[0]);
            showToast("E-mail confirmado e currículo vinculado com sucesso!");
          } else {
            showToast("Status atualizado! Caso ainda não tenha confirmado, clique no link enviado ao seu e-mail.");
          }
        }
      }
    } catch (err: any) {
      showToast(err?.message || "Não foi possível atualizar o status.");
    } finally {
      setCheckingVerification(false);
    }
  };

  // Handle Photo selection for Registration with ultra-fast client-side compression (420px, 0.72 quality)
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setCandPhotoFile(file);
      try {
        const compressed = await compressImageFile(file, 420, 0.72);
        setCandPhotoPreview(compressed);
      } catch {
        const reader = new FileReader();
        reader.onload = () => {
          setCandPhotoPreview(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  // Handle Photo selection for Editing with ultra-fast client-side compression
  const handleEditPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setEditPhotoFile(file);
      try {
        const compressed = await compressImageFile(file, 420, 0.72);
        setEditPhotoPreview(compressed);
      } catch {
        const reader = new FileReader();
        reader.onload = () => {
          setEditPhotoPreview(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  // Toggle skills in registration form
  const toggleSkill = (skill: string) => {
    setCandForm((prev) => {
      const exists = prev.skillsList.includes(skill);
      return {
        ...prev,
        skillsList: exists
          ? prev.skillsList.filter((s) => s !== skill)
          : [...prev.skillsList, skill],
      };
    });
  };

  // Add custom skill in registration form
  const handleAddCustomSkill = () => {
    if (candForm.newSkillInput.trim()) {
      const trimmed = candForm.newSkillInput.trim();
      if (!candForm.skillsList.includes(trimmed)) {
        setCandForm((prev) => ({
          ...prev,
          skillsList: [...prev.skillsList, trimmed],
          newSkillInput: "",
        }));
      }
    }
  };

  // Suggest professional bio based on target role and experience
  const handleSuggestBio = () => {
    const role = candForm.title.trim() || "Jovem Profissional";
    const area = candForm.area || "Geral";
    if (!candForm.hasExperience) {
      setCandForm((prev) => ({
        ...prev,
        bio: `Jovem pontual, proativo e dedicado em busca da primeira oportunidade profissional como ${role}. Possuo excelente relacionamento interpessoal, facilidade para assimilar novos processos e muita disposição para somar com a equipe e crescer na área de ${area} em Carutapera - MA.`
      }));
    } else {
      setCandForm((prev) => ({
        ...prev,
        bio: `Profissional dedicado e comunicativo com experiência prática em rotinas de trabalho, buscando atuar como ${role}. Foco em atendimento de qualidade, trabalho em equipe, organização, assiduidade e compromisso com metas e crescimento da empresa em Carutapera.`
      }));
    }
    showToast("Apresentação profissional sugerida com sucesso!");
  };

  // Checagem em tempo real para impedir repetição de cadastro com o mesmo e-mail
  const handleCheckEmailDuplicate = async (emailToCheck: string) => {
    const clean = emailToCheck.toLowerCase().trim();
    if (!clean || !clean.includes("@")) {
      setEmailDuplicateWarning(null);
      return;
    }

    const inLoaded = candidates.find((c) => c.email && c.email.toLowerCase().trim() === clean);
    if (inLoaded) {
      setEmailDuplicateWarning(
        `O e-mail "${clean}" já possui um currículo cadastrado no Banco de Talentos (${inLoaded.full_name}). Não é permitido cadastrar dois currículos com o mesmo e-mail.`
      );
      return;
    }

    setEmailCheckLoading(true);
    try {
      const fbCheck = await checkEmailAvailabilityInFirebase(clean, {
        role: currentUser?.role,
        currentEmail: currentUser?.email,
      });
      if (!fbCheck.available) {
        setEmailDuplicateWarning(
          fbCheck.message || `O e-mail "${clean}" já possui um currículo cadastrado no sistema.`
        );
        return;
      }
      setEmailDuplicateWarning(null);
    } catch {
      setEmailDuplicateWarning(null);
    } finally {
      setEmailCheckLoading(false);
    }
  };

  // Add popular course in 1 click
  const handleAddPopularCourse = (courseObj: { name: string; institution: string; hours: string }) => {
    setCandForm((prev) => {
      const exists = prev.courses.some((c) => c.name.toLowerCase() === courseObj.name.toLowerCase());
      if (exists) return prev;
      return {
        ...prev,
        courses: [...prev.courses.filter((c) => c.name.trim()), courseObj]
      };
    });
    showToast(`Curso adicionado: ${courseObj.name}`);
  };

  // Download PDF (Browser-side generation with pdf-lib)
  const handleDownloadPdfClient = async (profileData: any) => {
    setDownloadingPdf(true);
    showToast("Gerando PDF oficial no seu navegador...");
    try {
      let extraBytes: Uint8Array | undefined = undefined;
      if (resumePdfFile) {
        extraBytes = new Uint8Array(await resumePdfFile.arrayBuffer());
      }
      const bytes = await generateClientResumePdf(profileData, extraBytes);
      const filename = `Curriculo_${(profileData.full_name || "Candidato").replace(/[^a-zA-Z0-9À-ÿ]/g, "_")}.pdf`;
      downloadPdfBlob(bytes, filename);
      showToast("Download do PDF concluído com sucesso!");
    } catch (err: any) {
      console.warn("Erro gerando PDF no cliente:", err);
      showToast("Não foi possível gerar o PDF neste momento.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Submit Candidate Registration (100% Firebase Auth + Firestore)
  const handleRegisterCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingCandidate) return;
    setCandidateError("");
    setCandEmailExists(false);
    setCandResetSentMsg("");

    if (currentUser && currentUser.role === "recruiter") {
      setCandidateError("Perfil de Empresa não pode cadastrar currículos. Use a Área da Empresa para buscar candidatos.");
      return;
    }

    if (!candForm.name.trim()) {
      setRegStep(1);
      setCandidateError("Por favor, digite seu Nome Completo no Passo 1.");
      return;
    }

    if (!candForm.phone.trim()) {
      setRegStep(1);
      setCandidateError("Por favor, digite seu número de WhatsApp no Passo 1 para as empresas falarem com você.");
      return;
    }

    if (!candForm.email.trim() || !candForm.email.includes("@")) {
      setRegStep(1);
      setCandidateError("Por favor, digite um E-mail válido no Passo 1.");
      return;
    }

    const cleanEmail = candForm.email.toLowerCase().trim();
    const inLoaded = candidates.find((c) => c.email && c.email.toLowerCase().trim() === cleanEmail);
    if (inLoaded) {
      setRegStep(1);
      setCandEmailExists(true);
      setCandidateError(
        "Este e-mail já está cadastrado. Entre na sua conta. Se esqueceu a senha, clique em “Redefinir senha” para criar uma nova."
      );
      return;
    }

    if (emailDuplicateWarning) {
      setRegStep(1);
      setCandEmailExists(true);
      setCandidateError(
        "Este e-mail já está cadastrado. Entre na sua conta. Se esqueceu a senha, clique em “Redefinir senha” para criar uma nova."
      );
      return;
    }

    if (!firebaseUser && candPassword.trim().length < 6) {
      setRegStep(1);
      setCandidateError("Crie uma senha com pelo menos 6 caracteres no Passo 1 (ou conecte sua conta Google).");
      return;
    }

    if (!candForm.title.trim()) {
      setRegStep(2);
      setCandidateError("Informe o cargo ou função desejada no Passo 2.");
      return;
    }

    setSubmittingCandidate(true);

    try {
      let activeUser = userRecord;
      if (!firebaseUser || !activeUser) {
        activeUser = await registerWithEmailPassword(cleanEmail, candPassword.trim(), {
          displayName: candForm.name.trim(),
          role: "candidate",
          phone: candForm.phone.trim(),
        });
      }
      if (!activeUser) {
        throw new Error("Não foi possível concluir o cadastro. Tente novamente. Se o problema continuar, entre em contato com a SEJUVIR.");
      }

      const exps = candForm.hasExperience
        ? candForm.experiences.filter((x) => x.company.trim() || x.role.trim())
        : [];
      const edus = candForm.education.filter((x) => x.institution.trim() || x.degree.trim());
      const crss = candForm.courses.filter((x) => x.name.trim());
      const langs = candForm.languages.filter((x) => x.name.trim());

      let attachedPdfBase64: string | undefined = undefined;
      let resumePdfBytes: Uint8Array | undefined = undefined;
      if (resumePdfFile) {
        try {
          const ab = await resumePdfFile.arrayBuffer();
          resumePdfBytes = new Uint8Array(ab);
          let binary = "";
          const len = resumePdfBytes.byteLength;
          for (let i = 0; i < len; i++) {
            binary += String.fromCharCode(resumePdfBytes[i]);
          }
          const candidateB64 = `data:application/pdf;base64,${btoa(binary)}`;
          if (candidateB64.length <= 440000) {
            attachedPdfBase64 = candidateB64;
          }
        } catch (readErr) {
          console.warn("Aviso ao ler arquivo PDF anexo:", readErr);
        }
      }

      const payload = {
        name: candForm.name.trim(),
        full_name: candForm.name.trim(),
        email: cleanEmail,
        phone: candForm.phone.trim(),
        birth_date: candForm.birth_date,
        marital_status: candForm.marital_status,
        cnh: candForm.cnh,
        street: candForm.street.trim(),
        address_number: candForm.address_number.trim(),
        neighborhood: candForm.neighborhood.trim(),
        city: candForm.city.trim(),
        state: candForm.state.trim(),
        zip_code: candForm.zip_code.trim(),
        title: candForm.title.trim(),
        area: candForm.area,
        seniority: candForm.hasExperience
          ? "experiente"
          : candForm.experienceChoice === "primeiro_emprego"
          ? "primeiro_emprego"
          : candForm.seniority || "",
        availability: candForm.availability,
        shift_preference: candForm.shift_preference,
        bio: candForm.bio.trim(),
        skills: candForm.skillsList,
        experiences: exps,
        education: edus,
        courses: crss,
        languages: langs,
        photo_url: candPhotoPreview,
        attached_pdf_base64: attachedPdfBase64,
        whatsapp_authorized: candForm.whatsapp_authorized,
        email_authorized: candForm.email_authorized,
        resume_pdf_consent: candForm.resume_pdf_consent,
      };

      const regProfile = await createCandidateProfile(payload, {
        ownerUid: activeUser.uid,
        userId: activeUser.id,
      });

      const pendingJobId = sessionStorage.getItem("juvrriculo_pending_job_id") || undefined;
      if (pendingJobId) {
        sessionStorage.removeItem("juvrriculo_pending_job_id");
      }

      setCandidates((prev) => [
        regProfile,
        ...prev.filter((p) => Number(p.id) !== Number(regProfile.id)),
      ]);
      setPublicTalentsCount((prevCount) => prevCount + 1);
      setMyProfile(regProfile);
      const savedPhoto = candPhotoPreview || undefined;

      setCandForm(buildEmptyCandForm());
      setCandPassword("");
      setCandPhotoPreview(null);
      setCandPhotoFile(null);
      setResumePdfFile(null);
      setRegStep(1);
      setCandidateError("");
      setCandEmailExists(false);
      setEmailDuplicateWarning(null);
      setTab("meu_curriculo");

      setConfirmationModal({
        open: true,
        name: regProfile.full_name,
        email: activeUser.email || cleanEmail,
        profileId: regProfile.id,
        photoUrl: savedPhoto,
        profileData: regProfile,
        pendingJobId,
      });

      showToast("🎉 Currículo salvo com sucesso! Baixando seu PDF...");

      setTimeout(async () => {
        try {
          const fullPdfBytes = await generateClientResumePdf(regProfile, resumePdfBytes);
          const pdfFileName = `Curriculo_${(regProfile.full_name || "Candidato").replace(/[^a-zA-Z0-9À-ÿ]/g, "_")}.pdf`;
          downloadPdfBlob(fullPdfBytes, pdfFileName);
        } catch (autoDlErr) {
          console.warn("Aviso ao baixar PDF direto no cliente:", autoDlErr);
        }
      }, 20);
    } catch (err: any) {
      const code = err?.code || "";
      if (err instanceof AuthFlowError && code === "auth/email-already-in-use") {
        setCandEmailExists(true);
        setRegStep(1);
        setCandidateError(
          "Este e-mail já está cadastrado. Entre na sua conta. Se esqueceu a senha, clique em “Redefinir senha” para criar uma nova."
        );
      } else if (code === "auth/email-already-in-use") {
        setCandEmailExists(true);
        setRegStep(1);
        setCandidateError(
          "Este e-mail já está cadastrado. Entre na sua conta. Se esqueceu a senha, clique em “Redefinir senha” para criar uma nova."
        );
      } else {
        setCandEmailExists(false);
        setCandidateError(toFriendlyUiError(err, "register"));
      }
    } finally {
      setSubmittingCandidate(false);
    }
  };

  // Save Edited Profile (Firestore, strictly only own profile or admin)
  const handleSaveEditedProfile = async (e: React.FormEvent, alsoDownloadPdf = false) => {
    e.preventDefault();
    if (!myProfile || !editFormData || !currentUser || !firebaseUser) return;

    const isOwner =
      myProfile.ownerUid === firebaseUser.uid ||
      Number(myProfile.user_id) === Number(currentUser.id) ||
      (currentUser.email &&
        String(myProfile.email || "").toLowerCase().trim() ===
          String(currentUser.email).toLowerCase().trim());

    if (!isOwner && !isSejuvirAdmin) {
      showToast("Acesso negado: você só pode editar o seu próprio currículo.");
      return;
    }

    setSavingEditProfile(true);

    const cleanedExperiences = Array.isArray(editFormData.experiences)
      ? editFormData.experiences.filter((x: any) => (x.company && x.company.trim()) || (x.role && x.role.trim()))
      : [];
    const cleanedEducation = Array.isArray(editFormData.education)
      ? editFormData.education.filter((ed: any) => (ed.institution && ed.institution.trim()) || (ed.degree && ed.degree.trim()))
      : [];
    const cleanedCourses = Array.isArray(editFormData.courses)
      ? editFormData.courses.filter((c: any) => c.name && c.name.trim())
      : [];
    const cleanedLanguages = Array.isArray(editFormData.languages)
      ? editFormData.languages.filter((l: any) => l.name && l.name.trim())
      : [];
    const cleanedSkills = Array.isArray(editFormData.skills)
      ? editFormData.skills.filter((s: any) => typeof s === "string" && s.trim())
      : [];

    const updatePayload = {
      ...editFormData,
      full_name: (editFormData.full_name || myProfile.full_name || "").trim(),
      title: (editFormData.title || myProfile.title || "").trim(),
      email: myProfile.email || currentUser.email,
      user_id: myProfile.user_id,
      skills: cleanedSkills,
      experiences: cleanedExperiences,
      education: cleanedEducation,
      courses: cleanedCourses,
      languages: cleanedLanguages,
      photo_url: editPhotoPreview !== undefined ? editPhotoPreview : editFormData.photo_url,
    };

    try {
      const updatedProfile = await updateCandidateProfile(
        myProfile._docId || myProfile.id,
        updatePayload,
        {
          ownerUid: myProfile.ownerUid || firebaseUser.uid,
          isAdmin: isSejuvirAdmin,
          newPhotoBase64: updatePayload.photo_url,
        }
      );

      setMyProfile(updatedProfile);
      setCandidates((prev) => [
        updatedProfile,
        ...prev.filter((p) => Number(p.id) !== Number(updatedProfile.id)),
      ]);
      setIsEditingMyProfile(false);
      setEditPhotoFile(null);
      showToast("✅ Currículo atualizado com sucesso no Banco de Talentos!");

      if (alsoDownloadPdf) {
        setTimeout(() => {
          handleDownloadPdfClient(updatedProfile);
        }, 50);
      }
    } catch (err: any) {
      showToast(toFriendlyUiError(err, "profile"));
    } finally {
      setSavingEditProfile(false);
    }
  };

  // Submit Company Registration (100% Firebase Auth + Firestore)
  const handleRegisterCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingCompany) return;
    setCompanyError("");
    setCompanyEmailExists(false);
    setCompanyResetSentMsg("");

    if (!companyForm.company_name.trim() || !companyForm.representative_name.trim() || !companyForm.phone.trim()) {
      setCompanyError("Preencha Nome Fantasia / Razão Social, Responsável pelo RH e WhatsApp comercial.");
      return;
    }

    if (!firebaseUser && (!companyForm.email.trim() || !companyForm.email.includes("@"))) {
      setCompanyError("Informe um e-mail comercial válido.");
      return;
    }

    if (!firebaseUser && companyPassword.trim().length < 6) {
      setCompanyError("Crie uma senha empresarial com pelo menos 6 caracteres (ou conecte sua conta Google).");
      return;
    }

    setSubmittingCompany(true);

    try {
      const cleanEmail = companyForm.email.toLowerCase().trim();
      const companyMeta = {
        role: "recruiter" as const,
        representative_name: companyForm.representative_name.trim(),
        phone: companyForm.phone.trim(),
        cnpj: companyForm.cnpj.trim(),
        segment: companyForm.segment,
      };
      const registeredName = companyForm.company_name.trim();
      const wasSignedIn = Boolean(firebaseUser && userRecord);
      let activeUser = userRecord;
      if (!firebaseUser || !activeUser) {
        activeUser = await registerWithEmailPassword(cleanEmail, companyPassword.trim(), {
          displayName: registeredName,
          ...companyMeta,
        });
      }
      if (!activeUser) {
        setCompanyError(
          "Não foi possível concluir o cadastro. Tente novamente. Se o problema continuar, entre em contato com a SEJUVIR."
        );
        return;
      }

      if (wasSignedIn || activeUser.role !== "recruiter") {
        await registerCurrentUserAsCompany(
          activeUser.uid,
          firebaseUser?.email || cleanEmail || activeUser.email,
          {
            company_name: registeredName,
            representative_name: companyForm.representative_name.trim(),
            phone: companyForm.phone.trim(),
            cnpj: companyForm.cnpj.trim(),
            segment: companyForm.segment,
          }
        );
      }

      const refreshed = await refreshUserRecord();
      setCompanyForm(buildEmptyCompanyForm());
      setCompanyPassword("");
      setCompanyError("");
      setCompanyEmailExists(false);
      setTab("talentos");
      showToast(`Empresa "${registeredName}" credenciada com sucesso! Acesso liberado.`);
      if (refreshed) {
        loadCandidates({
          id: refreshed.id,
          uid: refreshed.uid,
          email: refreshed.email,
          name: refreshed.name,
          role: refreshed.role,
        });
      }
    } catch (err: any) {
      const code = err?.code || "";
      if (code === "auth/email-already-in-use") {
        setCompanyEmailExists(true);
        setCompanyError(
          "Este e-mail já está cadastrado. Entre na sua conta. Se esqueceu a senha, clique em “Redefinir senha” para criar uma nova."
        );
      } else {
        setCompanyEmailExists(false);
        setCompanyError(toFriendlyUiError(err, "register"));
      }
    } finally {
      setSubmittingCompany(false);
    }
  };

  // Open Credentials Modal for Admin SEJUVIR
  const handleOpenCredentialsModal = (cand: CandidateProfile) => {
    setEditingCredentialsCand(cand);
    setCredForm({
      name: cand.full_name || "",
      email: cand.email || "",
      phone: cand.phone || "",
    });
    setCopiedCreds(false);
  };

  // --- ADMIN SEJUVIR: CRUD COMPLETO DE EMPRESAS CREDENCIADAS ---
  const filteredAdminCompanies = useMemo(() => {
    const q = companySearch.toLowerCase().trim();
    if (!q) return adminCompanies;
    return adminCompanies.filter(
      (c) =>
        (c.company_name || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        (c.representative_name || "").toLowerCase().includes(q) ||
        (c.segment || "").toLowerCase().includes(q) ||
        (c.cnpj || "").toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q)
    );
  }, [adminCompanies, companySearch]);

  const handleOpenCreateCompanyModal = () => {
    setEditingCompany(null);
    setAdminCompanyForm(buildEmptyAdminCompanyForm());
    setAdminCompanyError("");
    setCopiedCompanyCreds(false);
    setCompanyModalOpen(true);
  };

  const handleOpenEditCompanyModal = (comp: CompanyAccount) => {
    setEditingCompany(comp);
    setAdminCompanyForm({
      company_name: comp.company_name || "",
      representative_name: comp.representative_name || "",
      email: comp.email || "",
      phone: comp.phone || "",
      cnpj: comp.cnpj || "",
      segment: comp.segment || "",
    });
    setAdminCompanyError("");
    setCopiedCompanyCreds(false);
    setCompanyModalOpen(true);
  };

  const handleSaveAdminCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSejuvirAdmin) return;
    setAdminCompanyError("");

    const cleanName = adminCompanyForm.company_name.trim();
    const cleanEmail = adminCompanyForm.email.toLowerCase().trim();

    if (!cleanName) {
      setAdminCompanyError("Informe o Nome Fantasia / Razão Social da empresa.");
      return;
    }
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setAdminCompanyError("Informe um e-mail válido para a empresa.");
      return;
    }

    setSavingAdminCompany(true);
    try {
      const savedCompany = await adminSaveCompany(editingCompany, {
        company_name: cleanName,
        representative_name: adminCompanyForm.representative_name.trim(),
        email: cleanEmail,
        phone: adminCompanyForm.phone.trim(),
        cnpj: adminCompanyForm.cnpj.trim(),
        segment: adminCompanyForm.segment,
      });

      setAdminCompanies((prev) => {
        const filtered = prev.filter((item) => Number(item.id) !== Number(savedCompany.id));
        return [savedCompany, ...filtered];
      });

      showToast(
        editingCompany
          ? `Empresa "${savedCompany.company_name}" atualizada com sucesso!`
          : `Empresa "${savedCompany.company_name}" cadastrada com sucesso!`
      );
      setCompanyModalOpen(false);
      setEditingCompany(null);
      setAdminCompanyForm(buildEmptyAdminCompanyForm());
    } catch (err: any) {
      setAdminCompanyError(toFriendlyUiError(err, "register"));
    } finally {
      setSavingAdminCompany(false);
    }
  };

  const handleConfirmDeleteCompany = async () => {
    if (!deleteCompanyTarget || !isSejuvirAdmin) return;
    setDeletingCompany(true);
    try {
      await adminDeleteCompany(deleteCompanyTarget._docId || deleteCompanyTarget.uid || deleteCompanyTarget.id);
      setAdminCompanies((prev) => prev.filter((c) => Number(c.id) !== Number(deleteCompanyTarget.id)));
      showToast(`Empresa "${deleteCompanyTarget.company_name}" excluída com sucesso.`);
      setDeleteCompanyTarget(null);
    } catch (err: any) {
      showToast(toFriendlyUiError(err, "general"));
    } finally {
      setDeletingCompany(false);
    }
  };

  const handleCopyCompanyCredentials = () => {
    const text = `*Portal Juvrrículo • SEJUVIR Carutapera*\nAcesso Empresarial configurado pela SEJUVIR:\n🏢 *Empresa:* ${adminCompanyForm.company_name}\n📧 *E-mail de acesso:* ${adminCompanyForm.email}\n\nAcesse com seu e-mail e senha (ou conta Google) em: ${window.location.origin}`;
    navigator.clipboard.writeText(text);
    setCopiedCompanyCreds(true);
    showToast("Informações da empresa copiadas!");
    setTimeout(() => setCopiedCompanyCreds(false), 3000);
  };

  const handleAdminSendResetLink = async (email: string, label: string, targetUid?: string) => {
    const cleanEmail = (email || "").toLowerCase().trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      showToast("Informe um e-mail válido antes de enviar o link de senha.");
      return;
    }
    try {
      await sendResetPasswordEmail(cleanEmail);
      await logAdminAuditEvent({
        action: "password_reset_email",
        target_uid: targetUid || null,
        target_email: cleanEmail,
        target_name: label,
        notes: "Link de redefinição de senha enviado pelo administrador SEJUVIR.",
      });
      showToast(`Link para redefinir senha enviado para ${label} (${cleanEmail})!`);
    } catch (err: any) {
      showToast(toFriendlyUiError(err, "login"));
    }
  };

  const handleOpenAdminCompanyResetModal = (comp: CompanyAccount) => {
    setAdminResetCompanyTarget(comp);
    setAdminResetMode("direct");
    setAdminTempPasswordInput("");
    setAdminResetConfirmPasswordInput("");
    setAdminResetForceChange(false);
    setShowAdminResetPwd(false);
    setShowAdminResetConfirmPwd(false);
    setAdminResetFeedback("");
    setAdminResetError("");
  };

  const handleAdminCompanyResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminResetCompanyTarget || !isSejuvirAdmin || adminResetBusy) return;
    setAdminResetError("");
    setAdminResetFeedback("");

    const cleanEmail = String(adminResetCompanyTarget.email || "").toLowerCase().trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setAdminResetError("Esta empresa não possui um e-mail válido cadastrado.");
      return;
    }

    if (adminResetMode === "direct") {
      if (adminTempPasswordInput.length < 6) {
        setAdminResetError("A nova senha deve ter no mínimo 6 caracteres.");
        return;
      }
      if (adminTempPasswordInput.length > 128) {
        setAdminResetError("A nova senha deve ter no máximo 128 caracteres.");
        return;
      }
      if (adminTempPasswordInput !== adminResetConfirmPasswordInput) {
        setAdminResetError("As senhas digitadas não conferem.");
        return;
      }
      if (!firebaseUser) {
        setAdminResetError("Sua sessão administrativa expirou. Entre novamente.");
        return;
      }
    }

    setAdminResetBusy(true);
    try {
      if (adminResetMode === "email") {
        await sendResetPasswordEmail(cleanEmail);
        await logAdminAuditEvent({
          action: "password_reset_email",
          target_uid: adminResetCompanyTarget.uid || adminResetCompanyTarget._docId || null,
          target_email: cleanEmail,
          target_name: adminResetCompanyTarget.company_name,
          notes: "Link de redefinição de senha enviado pelo painel administrativo SEJUVIR.",
        });
        setAdminResetFeedback(
          `E-mail de redefinição enviado para ${cleanEmail}. A própria empresa escolherá a nova senha pelo link recebido.`
        );
        showToast("Link de redefinição enviado!");
      } else {
        const res = await requestAdminResetCompanyPassword({
          targetDocId: adminResetCompanyTarget._docId,
          targetUid: adminResetCompanyTarget.uid || adminResetCompanyTarget._docId,
          targetEmail: cleanEmail,
          targetName: adminResetCompanyTarget.company_name,
          newPassword: adminTempPasswordInput,
          confirmPassword: adminResetConfirmPasswordInput,
          forcePasswordChange: adminResetForceChange,
        });
        setAdminTempPasswordInput("");
        setAdminResetConfirmPasswordInput("");
        setAdminResetFeedback(res.message);
        showToast("Nova senha salva com sucesso!");
        if (res.targetUid && res.targetUid !== adminResetCompanyTarget.uid) {
          setAdminResetCompanyTarget((prev) =>
            prev ? { ...prev, uid: res.targetUid, _docId: res.targetUid } : prev
          );
          loadAdminCompanies(true);
        }
      }
    } catch (err: any) {
      setAdminResetError(err?.message || "Não foi possível concluir a operação. Tente novamente.");
    } finally {
      setAdminResetBusy(false);
    }
  };

  const handleForcePasswordChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forcePwdBusy) return;
    setForcePwdError("");
    if (forcePwdNew.trim().length < 6) {
      setForcePwdError("A nova senha deve ter no mínimo 6 caracteres.");
      return;
    }
    if (forcePwdNew.trim() !== forcePwdConfirm.trim()) {
      setForcePwdError("As senhas digitadas não conferem.");
      return;
    }
    setForcePwdBusy(true);
    try {
      await changeCurrentUserPassword(forcePwdNew.trim());
      setForcePwdNew("");
      setForcePwdConfirm("");
      setForcePwdModalOpen(false);
      showToast("Sua nova senha foi salva com sucesso!");
    } catch (err: any) {
      setForcePwdError(err?.message || "Não foi possível atualizar sua senha.");
    } finally {
      setForcePwdBusy(false);
    }
  };

  // Save updated candidate contact/email (Admin SEJUVIR)
  const handleSaveCandidateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCredentialsCand) return;
    if (!credForm.email.trim()) {
      showToast("Informe um e-mail válido.");
      return;
    }

    setSavingCredentials(true);
    try {
      const payload = {
        newEmail: credForm.email.toLowerCase().trim(),
        newName: credForm.name.trim(),
        newPhone: credForm.phone.trim(),
      };

      await adminUpdateProfileContact(
        editingCredentialsCand._docId || editingCredentialsCand.id,
        payload
      );

      setCandidates((prev) =>
        prev.map((c) =>
          c.id === editingCredentialsCand.id
            ? {
                ...c,
                full_name: payload.newName || c.full_name,
                email: payload.newEmail,
                phone: payload.newPhone || c.phone,
              }
            : c
        )
      );

      if (myProfile && myProfile.id === editingCredentialsCand.id) {
        setMyProfile({
          ...myProfile,
          full_name: payload.newName || myProfile.full_name,
          email: payload.newEmail,
          phone: payload.newPhone || myProfile.phone,
        });
      }

      showToast(`Dados de acesso de "${credForm.name}" salvos com sucesso!`);
    } catch (err: any) {
      showToast(err?.message || "Erro ao salvar dados.");
    } finally {
      setSavingCredentials(false);
    }
  };

  const handleCopyCandidateCredentials = () => {
    if (!editingCredentialsCand) return;
    const text = `*Portal Juvrrículo • SEJUVIR Carutapera*\nOlá ${credForm.name}, seu cadastro foi atualizado pela SEJUVIR:\n📧 *E-mail de acesso:* ${credForm.email}\n\nEntre com seu e-mail e senha (ou com o Google) em: ${window.location.origin}`;
    navigator.clipboard.writeText(text);
    setCopiedCreds(true);
    showToast("Dados de acesso copiados!");
    setTimeout(() => setCopiedCreds(false), 3000);
  };

  const handleSendCredentialsViaWhatsApp = () => {
    if (!editingCredentialsCand) return;
    const cleanPhone = (credForm.phone || "").replace(/\D/g, "");
    const text = encodeURIComponent(
      `*Portal Juvrrículo • SEJUVIR Carutapera*\nOlá ${credForm.name}, seu cadastro foi atualizado pela SEJUVIR:\n\n📧 *E-mail de acesso:* ${credForm.email}\n\nEntre com seu e-mail e senha (ou com o Google) em: ${window.location.origin}`
    );
    const targetUrl = cleanPhone ? `https://wa.me/55${cleanPhone}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(targetUrl, "_blank");
  };

  // Abrir modal seguro para excluir currículo
  const handleDeleteCandidate = async (candId: number, candName: string, candEmail?: string) => {
    const found = candidates.find((c) => Number(c.id) === Number(candId));
    if (!isSejuvirAdmin) {
      const isMyOwn =
        isCandidate &&
        myProfile &&
        Number(myProfile.id) === Number(candId);

      if (!isMyOwn) {
        showToast("Acesso negado: você só pode excluir o seu próprio cadastro.");
        return;
      }
      setDeleteModalTarget({
        id: myProfile.id,
        _docId: myProfile._docId,
        name: myProfile.full_name || currentUser?.name || "Meu Currículo",
        email: myProfile.email || currentUser?.email,
        isSelf: true,
      });
      return;
    }

    setDeleteModalTarget({
      id: candId,
      _docId: found?._docId,
      name: candName,
      email: candEmail || found?.email,
      isSelf: false,
    });
  };

  const handleOpenDeleteMyOwnProfile = () => {
    if (!isCandidate || !myProfile || !currentUser) {
      showToast("Entre na sua conta para gerenciar seu cadastro.");
      return;
    }
    setDeleteModalTarget({
      id: myProfile.id,
      _docId: myProfile._docId,
      name: myProfile.full_name || currentUser.name,
      email: myProfile.email || currentUser.email,
      isSelf: true,
    });
  };

  // Executa a exclusão confirmada no modal diretamente no Firestore
  const handleConfirmDeleteProfile = async () => {
    if (!deleteModalTarget) return;

    if (deleteModalTarget.isSelf || isCandidate) {
      const isMyOwn = myProfile && Number(myProfile.id) === Number(deleteModalTarget.id);
      if (!isMyOwn && !isSejuvirAdmin) {
        showToast("Operação bloqueada: você só pode excluir o seu próprio cadastro.");
        setDeleteModalTarget(null);
        return;
      }
    }

    setDeletingProfile(true);
    try {
      const targetId = deleteModalTarget.id;
      const targetDocId = deleteModalTarget._docId || String(targetId);

      await deleteCandidateProfile(targetDocId);

      setCandidates((prev) => prev.filter((p) => Number(p.id) !== Number(targetId)));
      setPublicTalentsCount((prev) => Math.max(0, prev - 1));
      if (selectedCandidate?.id === targetId) setSelectedCandidate(null);

      const wasSelf = deleteModalTarget.isSelf;
      const deletedName = deleteModalTarget.name;
      setDeleteModalTarget(null);

      if (wasSelf) {
        setMyProfile(null);
        setIsEditingMyProfile(false);
        setTab("inicio");
        showToast("🗑️ Seu cadastro e currículo foram excluídos permanentemente.");
      } else {
        showToast(`Currículo de "${deletedName}" excluído com sucesso.`);
      }
    } catch (err: any) {
      showToast(err?.message || "Falha ao excluir cadastro.");
    } finally {
      setDeletingProfile(false);
    }
  };

  // Clear all test candidates (Protected Admin action requiring explicit confirmation text)
  const handleClearAllCandidates = async () => {
    if (!isSejuvirAdmin) return;
    const typed = window.prompt(
      'ATENÇÃO: Esta ação remove todos os currículos do Banco de Talentos. Para confirmar, digite "ZERAR" em letras maiúsculas:'
    );
    if (typed !== "ZERAR") {
      showToast("Operação cancelada. Os cadastros existentes foram preservados.");
      return;
    }
    try {
      await adminClearAllProfiles();
      setCandidates([]);
      setPublicTalentsCount(0);
      if (selectedCandidate) setSelectedCandidate(null);
      showToast("Todos os cadastros foram removidos do Firestore.");
    } catch (err: any) {
      showToast(toFriendlyUiError(err, "general"));
    }
  };


  // Filter & Sort candidates otimizado em memória com useMemo para busca e filtragem instantânea (<1ms)
  const filteredCandidates = useMemo(() => {
    if (!Array.isArray(candidates)) return [];
    const filtered = candidates.filter((c) => {
      if (!c) return false;
      // Se logado como candidato, restringe estritamente para o próprio currículo
      if (isCandidate) {
        const cEmail = String(c.email || "").toLowerCase().trim();
        const userEmail = String(currentUser?.email || "").toLowerCase().trim();
        const isMine =
          (currentUser?.id && c.user_id === currentUser.id) ||
          (userEmail && cEmail === userEmail) ||
          (myProfile?.id && c.id === myProfile.id);
        if (!isMine) return false;
      }

      const q = (candidateSearch || "").toLowerCase().trim();
      const skillsArray = Array.isArray(c.skills)
        ? c.skills.filter((s: any) => typeof s === "string")
        : [];
      const coursesArray = Array.isArray(c.courses) ? c.courses : [];

      const fullName = String(c.full_name || "").toLowerCase();
      const title = String(c.title || "").toLowerCase();
      const area = String(c.area || "").toLowerCase();
      const neighborhood = String(c.neighborhood || "").toLowerCase();
      const bio = String(c.bio || "").toLowerCase();

      const matchesSearch =
        !q ||
        fullName.includes(q) ||
        title.includes(q) ||
        area.includes(q) ||
        neighborhood.includes(q) ||
        bio.includes(q) ||
        skillsArray.some((s: string) => String(s).toLowerCase().includes(q)) ||
        coursesArray.some((cr: any) => String(cr?.name || "").toLowerCase().includes(q));

      const matchesArea =
        candidateAreaFilter === "todos" ||
        c.area === candidateAreaFilter ||
        title.includes(candidateAreaFilter.toLowerCase());

      const matchesNeighborhood =
        candidateNeighborhoodFilter === "todos" ||
        String(c.neighborhood || "").toLowerCase() === candidateNeighborhoodFilter.toLowerCase();

      const matchesSeniority =
        candidateSeniorityFilter === "todos" ||
        String(c.seniority || "junior") === candidateSeniorityFilter;

      const matchesShift =
        candidateShiftFilter === "todos" ||
        String(c.shift_preference || "Horário Comercial").toLowerCase().includes(candidateShiftFilter.toLowerCase());

      return matchesSearch && matchesArea && matchesNeighborhood && matchesSeniority && matchesShift;
    });

    return [...filtered].sort((a, b) => {
      if (candidateSortBy === "name") {
        return String(a.full_name || "").localeCompare(String(b.full_name || ""), "pt-BR");
      }
      if (candidateSortBy === "photo") {
        const hasPhotoA = a.photo_url ? 1 : 0;
        const hasPhotoB = b.photo_url ? 1 : 0;
        if (hasPhotoB !== hasPhotoA) return hasPhotoB - hasPhotoA;
      }
      if (candidateSortBy === "experience") {
        const expA = Array.isArray(a.experiences) ? a.experiences.length : 0;
        const expB = Array.isArray(b.experiences) ? b.experiences.length : 0;
        if (expB !== expA) return expB - expA;
      }
      return Number(b.id || 0) - Number(a.id || 0);
    });
  }, [
    candidates,
    candidateSearch,
    candidateAreaFilter,
    candidateNeighborhoodFilter,
    candidateSeniorityFilter,
    candidateShiftFilter,
    candidateSortBy,
    isCandidate,
    currentUser,
    myProfile,
  ]);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-sans selection:bg-[#FFD21A] selection:text-slate-900">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3.5 rounded-2xl sticker-shadow flex items-center gap-3 border-2 border-white">
          <CheckCircle className="w-5 h-5 text-[#FFD21A]" />
          <span className="text-sm font-bold">{toast}</span>
        </div>
      )}

      {/* Top Decorative Wavy Royal Blue Strip (Directly inspired by reference image top frame) */}
      <div className="bg-gradient-to-r from-[#0647F7] via-[#059669] to-[#0647F7] h-3 w-full border-b-2 border-slate-900" />

      {/* Main Header — Strict 3-Zone Contract adapted to the Theo Wilder Creative Aesthetic */}
      <header className="bg-white/95 backdrop-blur-md border-b-2 border-slate-900/10 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-8">
          {/* Zone 1: Official Juvrrículo Brand Identity Logo (Circular Blue Paper-Plane Curriculum Emblem + Wordmark) */}
          <button
            type="button"
            onClick={() => setTab("inicio")}
            className="text-left group cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2 focus:outline-none"
          >
            <JuvrriculoWordmark layout="horizontal" theme="light" size="md" showSublabel={true} />
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links with Active Underline */}
          <nav className="hidden md:flex items-center gap-6">
            <button
              type="button"
              onClick={() => setTab("inicio")}
              className={`py-1 text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tab === "inicio"
                  ? "text-slate-900 border-b-2 border-[#0647F7]"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Início
            </button>

            <button
              type="button"
              onClick={() => setTab("vagas")}
              className={`py-1 text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1 ${
                tab === "vagas"
                  ? "text-slate-900 border-b-2 border-[#0647F7]"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>💼</span> Vagas
            </button>

            {!currentUser && (
              <button
                type="button"
                onClick={() => setTab("cadastro")}
                className={`py-1 text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === "cadastro"
                    ? "text-slate-900 border-b-2 border-[#0647F7]"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Cadastrar Currículo
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (tab !== "inicio") {
                  setTab("inicio");
                  setTimeout(() => {
                    document.getElementById("modelo-curriculo")?.scrollIntoView({ behavior: "smooth" });
                  }, 100);
                } else {
                  document.getElementById("modelo-curriculo")?.scrollIntoView({ behavior: "smooth" });
                }
              }}
              className="py-1 text-xs font-extrabold uppercase tracking-wider text-slate-600 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Modelo PDF
            </button>

            {(isRecruiter || isSejuvirAdmin) && (
              <button
                type="button"
                onClick={() => setTab("talentos")}
                className={`py-1 text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === "talentos"
                    ? "text-slate-900 border-b-2 border-[#0647F7]"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Banco de Talentos
              </button>
            )}

            {(!currentUser || isRecruiter) && (
              <button
                type="button"
                onClick={() => setTab("empresas")}
                className={`py-1 text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === "empresas"
                    ? "text-slate-900 border-b-2 border-[#0647F7]"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {isRecruiter ? "Minha Empresa" : "Empresas"}
              </button>
            )}

            {isCandidate && (
              <button
                type="button"
                onClick={() => setTab("meu_curriculo")}
                className={`py-1 text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === "meu_curriculo"
                    ? "text-emerald-700 border-b-2 border-emerald-600"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Meu Currículo
              </button>
            )}

            {isSejuvirAdmin && (
              <button
                type="button"
                onClick={() => setTab("sejuvir")}
                className={`py-1 text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === "sejuvir"
                    ? "text-amber-800 border-b-2 border-amber-600"
                    : "text-slate-700 hover:text-slate-900"
                }`}
              >
                Painel SEJUVIR
              </button>
            )}
          </nav>

          {/* Zone 3: 1 Primary Action (Tilted Yellow Sticker Button like "LET'S WORK TOGETHER") */}
          <div className="flex items-center gap-3 shrink-0">
            {currentUser ? (
              <div className="flex items-center gap-2 bg-[#FFD21A] py-1.5 px-3.5 rounded-xl border-2 border-slate-900 sticker-shadow-sm">
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-black text-slate-900 leading-tight truncate max-w-[140px]">{currentUser.name}</p>
                  <p className="text-[10px] text-slate-800 font-bold">
                    {currentUser.role === "admin" ? "SEJUVIR Admin" : currentUser.role === "recruiter" ? "Empresa" : "Candidato"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-1.5 text-slate-900 hover:text-red-700 rounded-lg hover:bg-white/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title="Sair da Conta"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLoginModalOpen(true)}
                className="px-4 py-2.5 bg-[#FFD21A] hover:bg-amber-300 text-slate-900 font-display font-extrabold text-xs uppercase tracking-wide rounded-xl border-2 border-slate-900 sticker-shadow-sm -rotate-1 hover:rotate-0 transition-transform cursor-pointer whitespace-nowrap shrink-0"
              >
                Entrar no Portal
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Sub-Navigation Bar */}
      <div className="md:hidden bg-white border-b border-slate-200 px-3 py-2 overflow-x-auto flex items-center gap-1.5 scrollbar-none">
        <button
          onClick={() => setTab("inicio")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
            tab === "inicio" ? "bg-[#FFD21A] text-slate-900 border border-slate-900" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          Início
        </button>

        {!currentUser && (
          <button
            onClick={() => setTab("cadastro")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
              tab === "cadastro" ? "bg-[#FFD21A] text-slate-900 border border-slate-900" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Cadastrar
          </button>
        )}

        {(isRecruiter || isSejuvirAdmin) && (
          <button
            onClick={() => setTab("talentos")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
              tab === "talentos" ? "bg-[#FFD21A] text-slate-900 border border-slate-900" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Talentos
          </button>
        )}

        {(!currentUser || isRecruiter) && (
          <button
            onClick={() => setTab("empresas")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
              tab === "empresas" ? "bg-[#FFD21A] text-slate-900 border border-slate-900" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {isRecruiter ? "Minha Empresa" : "Empresas"}
          </button>
        )}

        {isCandidate && (
          <button
            onClick={() => setTab("meu_curriculo")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
              tab === "meu_curriculo" ? "bg-emerald-100 text-emerald-900 border border-emerald-700" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Meu Currículo
          </button>
        )}

        {isSejuvirAdmin && (
          <button
            onClick={() => setTab("sejuvir")}
            className={`px-3 py-1.5 rounded-lg text-xs font-black whitespace-nowrap transition-all cursor-pointer shrink-0 ${
              tab === "sejuvir" ? "bg-amber-200 text-amber-950 border border-amber-800" : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            SEJUVIR
          </button>
        )}
      </div>

      {/* Main Content Areas */}
      <main className="flex-1">
        {/* TAB 1: INÍCIO — FULL CREATIVE EDITORIAL PORTFOLIO DESIGN ADAPTATION */}
        {tab === "vagas" && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8 pb-20">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-[#0647F7] to-[#1E3A8A] text-white rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-3 z-10 text-center md:text-left">
                <span className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-black uppercase tracking-wider text-yellow-300">
                  <Briefcase className="w-4 h-4" /> Mural de Vagas Oficial • Carutapera-MA
                </span>
                <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Oportunidades para a Juventude</h1>
                <p className="text-blue-100 text-sm sm:text-base max-w-2xl">
                  Conectando jovens talentos a empresas locais. Encontre sua vaga e candidate-se com 1 clique utilizando seu currículo do JUVrriculo!
                </p>
              </div>
              {(isRecruiter || isSejuvirAdmin) && (
                <div className="z-10 flex flex-wrap gap-3">
                  <button
                    onClick={openNewJobModal}
                    className="px-5 py-3 bg-[#FFD21A] text-slate-900 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg hover:bg-yellow-400 transition-all cursor-pointer flex items-center gap-2 border-2 border-slate-900"
                  >
                    <Plus className="w-4 h-4" /> Publicar Nova Vaga
                  </button>
                </div>
              )}
            </div>

            {/* Sub-tabs for Recruiter/Admin or Candidate */}
            {(isRecruiter || isSejuvirAdmin) && (
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3 overflow-x-auto">
                <button
                  onClick={() => setCompanyTabSub("mural")}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                    companyTabSub === "mural" ? "bg-[#0647F7] text-white shadow" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  🔍 Mural Geral
                </button>
                <button
                  onClick={() => setCompanyTabSub("minhas_vagas")}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                    companyTabSub === "minhas_vagas" ? "bg-[#0647F7] text-white shadow" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  📋 Gerenciar Vagas ({companyJobs.length})
                </button>
                <button
                  onClick={openNewJobModal}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                    companyTabSub === "publicar" ? "bg-[#0647F7] text-white shadow" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  ➕ Publicar Vaga
                </button>
              </div>
            )}

            {isCandidate && (
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3 overflow-x-auto">
                <button
                  onClick={() => setCompanyTabSub("mural")}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                    companyTabSub === "mural" ? "bg-[#0647F7] text-white shadow" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  🔍 Encontrar Vagas
                </button>
                <button
                  onClick={() => setCompanyTabSub("candidaturas")}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer whitespace-nowrap ${
                    companyTabSub === "candidaturas" ? "bg-emerald-600 text-white shadow" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  🎯 Minhas Candidaturas ({myApplications.filter(a => !a.withdrawn_at).length})
                </button>
              </div>
            )}

            {/* CANDIDATE "MINHAS CANDIDATURAS" VIEW */}
            {isCandidate && companyTabSub === "candidaturas" ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-black text-slate-900">Acompanhamento das Suas Candidaturas</h2>
                  <span className="text-xs font-bold text-slate-500">{myApplications.length} registradas</span>
                </div>
                {myApplications.length === 0 ? (
                  <div className="bg-white rounded-3xl p-12 text-center border-2 border-slate-200 shadow-sm space-y-4">
                    <Briefcase className="w-12 h-12 text-slate-300 mx-auto" />
                    <h3 className="text-lg font-black text-slate-800">Você ainda não se candidatou a nenhuma vaga</h3>
                    <p className="text-sm text-slate-600 max-w-md mx-auto">
                      Explore o mural de oportunidades e candidate-se com 1 clique utilizando seu currículo cadastrado.
                    </p>
                    <button
                      onClick={() => setCompanyTabSub("mural")}
                      className="px-6 py-3 bg-[#0647F7] text-white font-black text-xs uppercase tracking-wider rounded-xl shadow hover:bg-blue-700 transition-all cursor-pointer"
                    >
                      Explorar Mural de Vagas
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {myApplications.map((app: any) => {
                      const isWithdrawn = Boolean(app.withdrawn_at);
                      return (
                        <div key={app.id} className="bg-white rounded-2xl p-6 border-2 border-slate-200 shadow-sm space-y-4 relative flex flex-col justify-between">
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <span className="text-xs font-bold text-slate-500 uppercase">{app.company_name}</span>
                                <h3 className="text-lg font-black text-slate-900">{app.job_title}</h3>
                              </div>
                              <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                                isWithdrawn ? "bg-slate-200 text-slate-700" :
                                app.status === "Recebida" ? "bg-blue-100 text-blue-800" :
                                app.status === "Em análise" ? "bg-amber-100 text-amber-800" :
                                app.status === "Selecionado para contato" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-800"
                              }`}>
                                {app.status}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-slate-400" /> {app.job_city || "Carutapera - MA"}</span>
                              <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-slate-400" /> Enviada em {new Date(app.applied_at).toLocaleDateString("pt-BR")}</span>
                            </div>
                          </div>

                          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-xs text-slate-500 font-medium">Currículo: {app.resume_snapshot_filename || "Currículo JUVrriculo"}</span>
                            {!isWithdrawn ? (
                              <button
                                onClick={() => handleWithdrawApplication(app.id)}
                                className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs rounded-lg transition-colors cursor-pointer border border-red-200"
                              >
                                Retirar Candidatura
                              </button>
                            ) : (
                              <span className="text-xs font-bold text-slate-400">Candidatura Retirada</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (isRecruiter || isSejuvirAdmin) && companyTabSub === "minhas_vagas" ? (
              /* RECRUITER / ADMIN "MINHAS VAGAS" VIEW */
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-black text-slate-900">Gerenciamento das Suas Vagas</h2>
                  <button
                    onClick={openNewJobModal}
                    className="px-4 py-2 bg-[#0647F7] text-white font-black text-xs uppercase tracking-wider rounded-xl shadow hover:bg-blue-700 cursor-pointer flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Nova Vaga
                  </button>
                </div>
                {loadingCompanyJobs ? (
                  <div className="text-center py-12">
                    <div className="animate-spin w-8 h-8 border-4 border-[#0647F7] border-t-transparent rounded-full mx-auto mb-3"></div>
                    <p className="text-xs font-bold text-slate-600">Carregando suas vagas...</p>
                  </div>
                ) : companyJobs.length === 0 ? (
                  <div className="bg-white rounded-3xl p-12 text-center border-2 border-slate-200 shadow-sm space-y-4">
                    <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
                    <h3 className="text-lg font-black text-slate-800">Sua empresa ainda não publicou vagas</h3>
                    <p className="text-sm text-slate-600 max-w-md mx-auto">
                      Publique oportunidades para começar a receber currículos qualificados de jovens de Carutapera.
                    </p>
                    <button
                      onClick={openNewJobModal}
                      className="px-6 py-3 bg-[#FFD21A] text-slate-900 font-black text-xs uppercase tracking-wider rounded-xl shadow hover:bg-yellow-400 cursor-pointer border-2 border-slate-900"
                    >
                      Publicar Primeira Vaga
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {companyJobs.map((job: any) => {
                      const expired = isJobExpired(job);
                      const lockedByAdmin = Boolean(job.paused_by_admin) && !isSejuvirAdmin;
                      return (
                        <div key={job.id} className="juv-interactive bg-white rounded-2xl p-6 border-2 border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="text-xs font-bold text-[#0647F7] uppercase">{job.professional_area || "Geral"}</span>
                                <h3 className="text-lg font-black text-slate-900">{job.title}</h3>
                                {job.company_name && (
                                  <p className="text-xs font-bold text-slate-500">{job.company_name}</p>
                                )}
                              </div>
                              <div className="flex flex-col items-end gap-1">
                                <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                                  job.status === "publicada" ? "bg-emerald-100 text-emerald-800" :
                                  job.status === "pausada" ? "bg-amber-100 text-amber-800" :
                                  job.status === "rascunho" ? "bg-blue-100 text-blue-800" : "bg-slate-200 text-slate-700"
                                }`}>
                                  {job.status === "pausada" ? "Pausada" : job.status}
                                </span>
                                {expired && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                                    Prazo vencido
                                  </span>
                                )}
                              </div>
                            </div>

                            {job.status === "pausada" && job.paused_by_admin && (
                              <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-xl text-[11px] text-amber-950 font-semibold space-y-0.5">
                                <p className="font-black">Pausada pela SEJUVIR (Intervenção Administrativa)</p>
                                {job.pause_reason && <p>Motivo: {job.pause_reason}</p>}
                                {!isSejuvirAdmin && (
                                  <p className="text-amber-800">Apenas a SEJUVIR pode liberar a reativação desta vaga.</p>
                                )}
                              </div>
                            )}

                            <p className="text-xs text-slate-600 line-clamp-2">{job.description}</p>
                            <div className="flex flex-wrap gap-2 text-xs text-slate-500 pt-1">
                              <span className="bg-slate-100 px-2 py-1 rounded">{formatModalityLabel(job.modality)}</span>
                              <span className="bg-slate-100 px-2 py-1 rounded">{formatJobLocationLabel(job)}</span>
                              <span className="bg-slate-100 px-2 py-1 rounded">
                                {job.show_salary === false ? "A combinar / Sob consulta" : (job.salary_range ? `R$ ${job.salary_range}` : "A combinar")}
                              </span>
                              <span className="bg-blue-50 text-blue-700 font-bold px-2 py-1 rounded">
                                {job.applications_count || 0} candidatos inscritos
                              </span>
                            </div>
                          </div>

                          <div className="pt-4 border-t border-slate-100 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => loadJobApplicants(job)}
                                className="juv-interactive flex-1 py-2 px-3 bg-blue-50 hover:bg-blue-100 text-[#0647F7] font-black text-xs rounded-xl cursor-pointer flex items-center justify-center gap-1.5"
                              >
                                <Eye className="w-4 h-4" /> Ver Candidatos ({job.applications_count || 0})
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditJobModal(job)}
                                className="juv-interactive p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl cursor-pointer"
                                title="Editar Vaga"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteJobTarget(job)}
                                className="juv-interactive p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl cursor-pointer"
                                title="Excluir Vaga"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              {job.status !== "publicada" && (
                                <button
                                  type="button"
                                  disabled={lockedByAdmin}
                                  onClick={() => handleChangeJobStatus(job.id, "publicada")}
                                  title={lockedByAdmin ? "Bloqueada pela SEJUVIR" : "Reativar vaga no mural público"}
                                  className="juv-interactive px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[11px] rounded-lg cursor-pointer inline-flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  <PlayCircle className="w-3.5 h-3.5" />
                                  <span>{job.paused_by_admin && isSejuvirAdmin ? "Liberar e Reativar Vaga" : "Reativar Vaga"}</span>
                                </button>
                              )}
                              {job.status === "publicada" && (
                                <button
                                  type="button"
                                  onClick={() => handleChangeJobStatus(job.id, "pausada")}
                                  className="juv-interactive px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[11px] rounded-lg cursor-pointer inline-flex items-center gap-1"
                                >
                                  <PauseCircle className="w-3.5 h-3.5" />
                                  <span>Pausar Vaga</span>
                                </button>
                              )}
                              {job.status !== "encerrada" && (
                                <button
                                  type="button"
                                  onClick={() => handleChangeJobStatus(job.id, "encerrada")}
                                  className="juv-interactive px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] rounded-lg cursor-pointer"
                                >
                                  Encerrar
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              /* MURAL GERAL DE VAGAS */
              <div className="space-y-8">
                {/* Search & Filter Bar */}
                <div className="bg-white rounded-3xl p-6 border-2 border-slate-200 shadow-sm space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="relative">
                      <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
                      <input
                        type="text"
                        value={jobSearch}
                        onChange={(e) => setJobSearch(e.target.value)}
                        placeholder="Buscar por cargo, empresa ou palavra-chave..."
                        className="w-full pl-12 pr-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm font-bold text-slate-800 focus:border-[#0647F7] focus:outline-none"
                      />
                    </div>
                    <div>
                      <select
                        value={jobModalityFilter}
                        onChange={(e) => setJobModalityFilter(e.target.value)}
                        className="w-full py-3 px-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm font-bold text-slate-800 focus:border-[#0647F7] focus:outline-none"
                      >
                        <option value="todos">Todas as Modalidades</option>
                        <option value="presencial">Presencial</option>
                        <option value="hibrido">Híbrida</option>
                        <option value="remoto">Remota</option>
                      </select>
                    </div>
                    <div>
                      <select
                        value={jobTypeFilter}
                        onChange={(e) => setJobTypeFilter(e.target.value)}
                        className="w-full py-3 px-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm font-bold text-slate-800 focus:border-[#0647F7] focus:outline-none"
                      >
                        <option value="todos">Todos os Tipos</option>
                        <option value="Emprego">Emprego Efetivo</option>
                        <option value="Estágio">Estágio</option>
                        <option value="Jovem Aprendiz">Jovem Aprendiz</option>
                        <option value="Temporário">Temporário</option>
                        <option value="Freelancer">Freelancer</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Job Cards Grid with Loading / Error / Empty / Pagination */}
                {loadingJobs ? (
                  <div className="text-center py-16">
                    <div className="animate-spin w-10 h-10 border-4 border-[#0647F7] border-t-transparent rounded-full mx-auto mb-4"></div>
                    <p className="text-sm font-bold text-slate-600">Carregando oportunidades disponíveis...</p>
                  </div>
                ) : jobsError ? (
                  <div className="bg-white rounded-3xl p-10 text-center border-2 border-red-200 shadow-sm space-y-4">
                    <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
                    <h3 className="text-lg font-black text-slate-900">Não foi possível carregar as vagas</h3>
                    <p className="text-sm text-slate-600 max-w-md mx-auto">{jobsError}</p>
                    <button
                      type="button"
                      onClick={() => loadJobs()}
                      className="juv-interactive px-6 py-3 bg-[#0647F7] hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer"
                    >
                      Tentar Novamente
                    </button>
                  </div>
                ) : jobs.length === 0 ? (
                  <div className="bg-white rounded-3xl p-10 sm:p-12 text-center border-2 border-slate-200 shadow-sm space-y-4">
                    <Briefcase className="w-12 h-12 text-[#0647F7] mx-auto" />
                    <h3 className="text-xl font-black text-slate-900">
                      {jobSearch || jobModalityFilter !== "todos" || jobTypeFilter !== "todos"
                        ? "Nenhuma vaga encontrada com esses filtros"
                        : "Novas oportunidades em breve!"}
                    </h3>
                    <p className="text-sm text-slate-600 max-w-md mx-auto">
                      {jobSearch || jobModalityFilter !== "todos" || jobTypeFilter !== "todos"
                        ? "Tente limpar ou ajustar os filtros para visualizar todas as vagas abertas."
                        : "As vagas publicadas pelas empresas e pela SEJUVIR aparecerão aqui. Enquanto isso, deixe seu currículo pronto."}
                    </p>
                    {jobSearch || jobModalityFilter !== "todos" || jobTypeFilter !== "todos" ? (
                      <button
                        type="button"
                        onClick={() => {
                          setJobSearch("");
                          setJobModalityFilter("todos");
                          setJobTypeFilter("todos");
                        }}
                        className="juv-interactive px-6 py-3 bg-[#0647F7] hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer"
                      >
                        Limpar filtros
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setTab(isCandidate && myProfile ? "meu_curriculo" : "cadastro");
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="juv-interactive px-6 py-3 bg-[#FFD21A] hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl border-2 border-slate-900 cursor-pointer"
                      >
                        Preparar meu currículo
                      </button>
                    )}
                  </div>
                ) : (
                  (() => {
                    const totalPages = Math.max(1, Math.ceil(jobs.length / MURAL_PAGE_SIZE));
                    const safePage = Math.min(muralPage, totalPages);
                    const startIndex = (safePage - 1) * MURAL_PAGE_SIZE;
                    const pageJobs = jobs.slice(startIndex, startIndex + MURAL_PAGE_SIZE);
                    return (
                      <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {pageJobs.map((job: any) => {
                            const alreadyApplied = myApplications.some(
                              (a) => Number(a.job_id) === Number(job.id) && !a.withdrawn_at
                            );
                            const isApplyingThis = applyingJobId === job.id;
                            return (
                              <div
                                key={job.id}
                                className="juv-interactive bg-white rounded-3xl p-6 border-2 border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 flex flex-col justify-between space-y-4"
                              >
                                <div className="space-y-3">
                                  {job.image_url ? (
                                    <div className="w-full h-40 rounded-2xl overflow-hidden bg-slate-100 border-2 border-slate-200 mb-1">
                                      <img src={job.image_url} alt={job.title} className="w-full h-full object-cover" />
                                    </div>
                                  ) : (
                                    <JobCardArtwork title={job.title} companyName={job.company_name} />
                                  )}
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="px-3 py-1 bg-blue-50 text-[#0647F7] font-black text-[11px] uppercase tracking-wider rounded-lg">
                                      {job.opportunity_type || "Emprego"}
                                    </span>
                                    <span className="text-xs font-bold text-slate-500 uppercase">
                                      {formatModalityLabel(job.modality)}
                                    </span>
                                  </div>

                                  <div>
                                    <h3 className="text-lg font-black text-slate-900">{job.title}</h3>
                                    <p className="text-xs font-bold text-slate-600">{job.company_name}</p>
                                  </div>

                                  <div className="space-y-1.5 text-xs text-slate-600">
                                    <div className="flex items-center gap-1.5">
                                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                      <span>{formatJobLocationLabel(job)}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                      <span className="font-bold text-slate-700">
                                        {job.show_salary === false
                                          ? "A combinar / Sob consulta"
                                          : job.salary_range
                                          ? `R$ ${job.salary_range}`
                                          : "A combinar"}
                                      </span>
                                    </div>
                                  </div>

                                  <p className="text-xs text-slate-600 line-clamp-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                                    {job.description}
                                  </p>
                                </div>

                                <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openJobDetailLive(job)}
                                    className="juv-interactive flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer text-center"
                                  >
                                    Ver vaga
                                  </button>
                                  {isCandidate ? (
                                    alreadyApplied ? (
                                      <button
                                        type="button"
                                        disabled
                                        className="flex-1 py-3 px-4 bg-emerald-100 text-emerald-800 font-black text-xs uppercase tracking-wider rounded-xl cursor-default text-center"
                                      >
                                        ✓ Candidatado
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={isApplyingThis || applyingJobId !== null}
                                        onClick={() => handleApplyJob(job.id)}
                                        className="juv-interactive flex-1 py-3 px-4 bg-[#0647F7] hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow cursor-pointer text-center disabled:opacity-50"
                                      >
                                        {isApplyingThis ? "Enviando..." : "Candidatar-se"}
                                      </button>
                                    )
                                  ) : null}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {totalPages > 1 && (
                          <div className="flex items-center justify-between bg-white px-5 py-3.5 rounded-2xl border-2 border-slate-200">
                            <span className="text-xs font-bold text-slate-600">
                              Página {safePage} de {totalPages} • {jobs.length} vagas disponíveis
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={safePage <= 1}
                                onClick={() => {
                                  setMuralPage((p) => Math.max(1, p - 1));
                                  window.scrollTo({ top: 120, behavior: "smooth" });
                                }}
                                className="juv-interactive px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl cursor-pointer disabled:opacity-40 flex items-center gap-1"
                              >
                                <ChevronLeft className="w-4 h-4" />
                                <span>Anterior</span>
                              </button>
                              <button
                                type="button"
                                disabled={safePage >= totalPages}
                                onClick={() => {
                                  setMuralPage((p) => Math.min(totalPages, p + 1));
                                  window.scrollTo({ top: 120, behavior: "smooth" });
                                }}
                                className="juv-interactive px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl cursor-pointer disabled:opacity-40 flex items-center gap-1"
                              >
                                <span>Próxima</span>
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 1: INÍCIO — FULL CREATIVE EDITORIAL PORTFOLIO DESIGN ADAPTATION */}
        {tab === "inicio" && (
          <div className="space-y-16 sm:space-y-24 pb-12">
            {/* =====================================================================
                SECTION 1: HERO ("CURRÍCULOS QUE CONECTAM." / "BRANDS THAT STICK.")
               ===================================================================== */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-14 relative">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
                {/* Left Column: Oversized Stacked Display Typography + Lightning Doodle + CTAs */}
                <div className="lg:col-span-7 space-y-6 text-left relative">
                  {/* Official Main Logo Lockup + Institutional Kicker */}
                  <div className="space-y-3">
                    <div className="inline-flex items-center gap-3 bg-slate-50/90 border-2 border-slate-900/15 rounded-2xl px-3.5 py-2">
                      <img
                        src={MAIN_LOGO_IMAGE_URL}
                        alt="Logo Principal Juvrrículo"
                        className="h-11 sm:h-13 w-auto object-contain block"
                      />
                      <div className="h-7 w-[2px] bg-slate-200 hidden sm:block" />
                      <div className="hidden sm:flex flex-col text-left">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0647F7]">
                          SEJUVIR · Carutapera - MA
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700">
                          Prefeitura Municipal · Quem Ama Cuida
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Giant Display Headline with Starburst Doodle */}
                  <div className="relative">
                    {/* Hand-drawn Coral Starburst SVG on left */}
                    <svg
                      className="hidden sm:block w-12 h-12 text-[#FF3B1D] absolute -left-12 top-2"
                      viewBox="0 0 64 64"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M32 6V58M6 32H58M14 14L50 50M50 14L14 50"
                        stroke="currentColor"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />
                    </svg>

                    <h1
                      className="font-display font-extrabold tracking-tight text-slate-900 leading-[0.95]"
                      style={{ fontSize: "clamp(2.65rem, 6vw, 4.75rem)", textWrap: "balance" }}
                    >
                      <span className="block text-slate-900">CURRÍCULOS</span>
                      <span className="flex flex-wrap items-baseline gap-x-3 mt-1">
                        <span className="text-slate-900 text-2xl sm:text-4xl font-extrabold -rotate-3 inline-block">
                          QUE
                        </span>
                        <span className="text-[#0647F7] tracking-tight">CONECTAM.</span>
                      </span>
                    </h1>
                  </div>

                  {/* Subheadline with Yellow Lightning Bolt SVG */}
                  <div className="flex items-start gap-4 max-w-xl pt-1">
                    {/* Yellow Lightning Bolt Sticker SVG */}
                    <svg
                      className="w-10 h-12 shrink-0 mt-0.5"
                      viewBox="0 0 48 64"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M28 4L6 34H24L18 60L42 28H24L28 4Z"
                        fill="#FFD21A"
                        stroke="#0F172A"
                        strokeWidth="3.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <p className="text-sm sm:text-base text-slate-700 font-medium leading-relaxed">
                      Plataforma criativa e oficial da juventude de <strong>Carutapera - MA</strong>. Cadastre seu perfil gratuitamente, baixe seu <strong>currículo oficial em PDF A4 com foto</strong> sem sobreposição de palavras e conecte-se às empresas locais.
                    </p>
                  </div>

                  {/* Primary Action Row (Pill CTA + Underlined Text Link) */}
                  <div className="flex flex-wrap items-center gap-5 pt-2">
                    {isCandidate ? (
                      <button
                        type="button"
                        onClick={() => setTab("meu_curriculo")}
                        className="px-6 py-3.5 bg-[#FF3B1D] hover:bg-red-600 text-white font-display font-extrabold text-sm uppercase tracking-wide rounded-full border-2 border-slate-900 sticker-shadow transition-transform hover:-translate-y-0.5 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>Ver Meu Currículo Oficial</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    ) : isRecruiter || isSejuvirAdmin ? (
                      <button
                        type="button"
                        onClick={() => setTab("talentos")}
                        className="px-6 py-3.5 bg-[#0647F7] hover:bg-blue-700 text-white font-display font-extrabold text-sm uppercase tracking-wide rounded-full border-2 border-slate-900 sticker-shadow transition-transform hover:-translate-y-0.5 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>Explorar Banco de Talentos</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setTab("cadastro")}
                        className="px-6 py-3.5 bg-[#FF3B1D] hover:bg-red-600 text-white font-display font-extrabold text-sm uppercase tracking-wide rounded-full border-2 border-slate-900 sticker-shadow transition-transform hover:-translate-y-0.5 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>Criar Meu Currículo</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    )}

                    <a
                      href="#modelo-curriculo"
                      className="font-display font-extrabold text-xs sm:text-sm uppercase tracking-wider text-slate-900 border-b-2 border-slate-900 pb-0.5 hover:text-[#0647F7] hover:border-[#0647F7] transition-colors whitespace-nowrap shrink-0"
                    >
                      Ver Exemplo em PDF
                    </a>

                    {!currentUser && (
                      <button
                        type="button"
                        onClick={() => setTab("empresas")}
                        className="font-display font-extrabold text-xs sm:text-sm uppercase tracking-wider text-emerald-800 border-b-2 border-emerald-700 pb-0.5 hover:text-emerald-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Área da Empresa
                      </button>
                    )}
                  </div>
                </div>

                {/* Right Column: Cutout Portrait with Royal Blue Sticker Outline + Speech Bubble + Doodles */}
                <div className="lg:col-span-5 relative flex items-center justify-center pt-4 lg:pt-0">
                  {/* Black Speech Bubble ("OLÁ! SOMOS A SEJUVIR") */}
                  <div className="absolute -top-3 right-2 sm:right-6 z-20 bg-slate-900 text-white px-4 py-3 rounded-3xl border-2 border-slate-900 shadow-lg rotate-3">
                    <p className="font-display font-extrabold text-xs sm:text-sm leading-tight uppercase text-center">
                      OLÁ! SOMOS A
                      <span className="block text-[#FFD21A] text-sm sm:text-base underline decoration-2">
                        SEJUVIR
                      </span>
                    </p>
                  </div>

                  {/* Red Star Character with Cartoon Eyes (Right side doodle) */}
                  <div
                    className="hidden sm:flex absolute top-20 -right-4 z-20 w-16 h-16 items-center justify-center"
                    aria-hidden="true"
                  >
                    <svg viewBox="0 0 80 80" className="w-full h-full">
                      <polygon
                        points="40,4 50,26 74,18 60,40 74,62 50,54 40,76 30,54 6,62 20,40 6,18 30,26"
                        fill="#FF3B1D"
                        stroke="#0F172A"
                        strokeWidth="3"
                        strokeLinejoin="round"
                      />
                      <ellipse cx="34" cy="38" rx="5.5" ry="7.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
                      <ellipse cx="46" cy="38" rx="5.5" ry="7.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
                      <circle cx="35" cy="39" r="2.5" fill="#0F172A" />
                      <circle cx="45" cy="39" r="2.5" fill="#0F172A" />
                    </svg>
                  </div>

                  {/* Centerpiece Cutout Card with Thick Royal Blue Sticker Outline */}
                  <div className="relative bg-gradient-to-b from-[#0647F7] via-[#047857] to-[#0647F7] p-3 rounded-[2.5rem] border-3 border-slate-900 sticker-shadow-lg max-w-xs w-full">
                    <div className="bg-white rounded-[2rem] border-2 border-slate-900 overflow-hidden p-5 text-center space-y-3 relative">
                      {/* Top Carutapera Color Dots */}
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                        <span className="font-display font-extrabold text-[11px] uppercase tracking-wider text-[#0647F7]">
                          Talento Carutapera
                        </span>
                        <span className="font-mono text-[11px] font-bold text-slate-600 tabular-nums">
                          PDF · A4
                        </span>
                      </div>

                      {/* Illustrated Youth Character Avatar in Yellow Sweater & Blue Beanie */}
                      <div className="w-36 h-40 mx-auto rounded-2xl bg-[#0647F7] border-2 border-slate-900 overflow-hidden relative flex items-end justify-center shadow-inner">
                        <img
                          src={SAMPLE_RESUME_MODEL.photo_url}
                          alt="Jovem Talento de Carutapera"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div>
                        <h2 className="font-display font-extrabold text-lg text-slate-900 leading-tight">
                          {SAMPLE_RESUME_MODEL.full_name}
                        </h2>
                        <p className="text-xs font-bold text-[#0647F7] mt-0.5">
                          Jovem Aprendiz · Administração
                        </p>
                      </div>

                      <div className="bg-[#FFD21A] border-2 border-slate-900 rounded-xl py-2 px-3 text-xs font-extrabold text-slate-900 flex items-center justify-between">
                        <span>Currículo Verificado</span>
                        <span>✓ Pronto</span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom-Right "FUTURO COM PERSONALIDADE" Note + Pencil SVG */}
                  <div className="hidden sm:block absolute -bottom-5 -right-2 bg-white px-3.5 py-2 rounded-2xl border-2 border-slate-900 sticker-shadow-sm rotate-2">
                    <p className="font-display font-extrabold text-[11px] uppercase text-slate-900 leading-tight">
                      TALENTOS COM{" "}
                      <span className="inline-block px-2 py-0.5 rounded-full border-2 border-[#0647F7] text-[#0647F7]">
                        FUTURO
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* =====================================================================
                SECTION 1B: CARROSSEL HORIZONTAL DE VAGAS NA PÁGINA INICIAL
               ===================================================================== */}
            <HomeJobsCarousel
              jobs={homeJobs}
              loading={loadingHomeJobs}
              error={homeJobsError}
              onRetry={() => loadHomeJobs(false)}
              onOpenJob={(job) => openJobDetailLive(job)}
              onViewAllJobs={() => {
                setCompanyTabSub("mural");
                setTab("vagas");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onPrepareResume={() => {
                setTab(isCandidate && myProfile ? "meu_curriculo" : "cadastro");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />

            {/* =====================================================================
                SECTION 2: ROYAL BLUE & CARUTAPERA GRADIENT BANNER ("OLÁ, JOVEM DE CARUTAPERA!")
                Directly inspired by the "HI, I'M THEO!" block with Polaroid + Graph Paper + Binder Clip
               ===================================================================== */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6">
              <div className="bg-gradient-to-br from-[#0647F7] via-[#0047BA] to-[#047857] rounded-[2.5rem] border-3 border-slate-900 sticker-shadow-lg p-6 sm:p-10 lg:p-12 text-white relative">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  {/* Left: Tilted Polaroid Card Featuring the Reformulated Main Juvrrículo Logo */}
                  <div className="lg:col-span-3 flex flex-col items-center">
                    <div
                      onClick={() => setBrandModalOpen(true)}
                      title="Clique para ampliar a Identidade Visual Oficial do Juvrrículo"
                      className="relative bg-white text-slate-900 p-3 pb-4 rounded-2xl border-2 border-slate-900 sticker-shadow -rotate-3 w-56 cursor-pointer hover:rotate-0 transition-transform group"
                    >
                      {/* Red Tape at top */}
                      <div className="w-14 h-4 bg-[#FF3B1D] border border-slate-900 mx-auto -mt-5 mb-2 rotate-2" />
                      {/* Official Main Juvrrículo Logo (Clean Transparent PNG) */}
                      <div className="bg-white rounded-xl border-2 border-slate-900 h-40 w-full p-3 overflow-hidden relative flex items-center justify-center">
                        <img
                          src={MAIN_LOGO_IMAGE_URL}
                          alt="Logo Principal Oficial Juvrrículo"
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                        />
                      </div>
                      {/* Official 3-Color Palette Bar from Brand Identity Sheet */}
                      <div className="grid grid-cols-3 gap-1.5 w-40 mx-auto mt-2.5">
                        <div className="h-2 rounded-full bg-[#0647F7] border border-slate-900/20" />
                        <div className="h-2 rounded-full bg-[#FFD21A] border border-slate-900/20" />
                        <div className="h-2 rounded-full bg-[#F23814] border border-slate-900/20" />
                      </div>
                    </div>

                    {/* Yellow Sticky Note Overlapping Bottom of Polaroid */}
                    <button
                      type="button"
                      onClick={() => setBrandModalOpen(true)}
                      className="bg-[#FFD21A] hover:bg-amber-300 text-slate-900 px-4 py-2.5 rounded-xl border-2 border-slate-900 sticker-shadow-sm rotate-2 -mt-3 z-10 w-48 text-center cursor-pointer transition-colors"
                    >
                      <p className="font-display font-extrabold text-[11px] uppercase leading-tight">
                        LOGO OFICIAL JUVRRÍCULO ↗
                      </p>
                    </button>
                  </div>

                  {/* Center: "OLÁ, JOVEM DE CARUTAPERA!" Intro Copy + White Pill Button */}
                  <div className="lg:col-span-5 space-y-4 text-left">
                    <h2 className="font-display font-extrabold text-2xl sm:text-4xl tracking-tight text-white uppercase">
                      OLÁ, JOVEM DE CARUTAPERA!
                    </h2>
                    <div className="w-32 h-1.5 bg-[#FFD21A] rounded-full" />
                    <p className="text-sm sm:text-base text-white/95 leading-relaxed font-medium">
                      A <strong>Secretaria Municipal de Juventude e Igualdade Racial (SEJUVIR)</strong> desenvolveu o Juvrrículo para transformar sua dedicação em oportunidades reais de emprego e estágio em nossa cidade.
                    </p>
                    <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                      Acreditamos que todo jovem merece um currículo profissional impecável, com foto 3x4, diagramação limpa sem palavras sobrepostas e acesso direto às empresas locais.
                    </p>
                    <div className="pt-2 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => setTab(isCandidate ? "meu_curriculo" : "cadastro")}
                        className="px-6 py-3 bg-white hover:bg-[#FFD21A] text-slate-900 font-display font-extrabold text-xs uppercase tracking-wider rounded-full border-2 border-slate-900 sticker-shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {isCandidate ? "Acessar Meu Currículo" : "Cadastrar Meu Currículo"}
                      </button>
                      <span className="text-xs font-bold text-[#FFD21A] tabular-nums">
                        {candidates.length > 0 ? candidates.length : publicTalentsCount > 0 ? publicTalentsCount : 0} jovens ativos no portal
                      </span>
                    </div>
                  </div>

                  {/* Right: Graph-Paper Notepad with Black Binder Clip at Top */}
                  <div className="lg:col-span-4 relative pt-4 lg:pt-0">
                    {/* Binder Clip SVG at top center */}
                    <div className="w-12 h-12 mx-auto -mb-5 relative z-20" aria-hidden="true">
                      <svg viewBox="0 0 64 64" className="w-full h-full">
                        <path
                          d="M22 24V12C22 7.5 26 4 32 4C38 4 42 7.5 42 12V24"
                          stroke="#0F172A"
                          strokeWidth="4"
                          fill="none"
                        />
                        <rect x="12" y="22" width="40" height="24" rx="4" fill="#0F172A" />
                        <rect x="18" y="28" width="28" height="6" rx="2" fill="#FFFFFF" />
                      </svg>
                    </div>

                    <div className="bg-graph-paper text-slate-900 p-6 sm:p-7 rounded-2xl border-2 border-slate-900 sticker-shadow rotate-1 space-y-4 relative">
                      <h3 className="font-display font-extrabold text-sm sm:text-base uppercase tracking-wide text-slate-900 border-b-2 border-slate-900/15 pb-2">
                        AO SE CADASTRAR VOCÊ TEM:
                      </h3>

                      <ul className="space-y-3 text-xs sm:text-sm font-bold text-slate-800">
                        <li className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-[#FFD21A] border-2 border-slate-900 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4 text-slate-900" />
                          </span>
                          <span>Currículo Oficial A4 com Foto 3x4</span>
                        </li>
                        <li className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-emerald-300 border-2 border-slate-900 flex items-center justify-center shrink-0">
                            <Check className="w-4 h-4 text-slate-900" />
                          </span>
                          <span>PDF limpo e sem palavras sobrepostas</span>
                        </li>
                         <li className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-blue-200 border-2 border-slate-900 flex items-center justify-center shrink-0">
                            <Key className="w-4 h-4 text-slate-900" />
                          </span>
                          <span>Login e Senha para editar seu currículo</span>
                        </li>
                        <li className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-lg bg-rose-200 border-2 border-slate-900 flex items-center justify-center shrink-0">
                            <Phone className="w-4 h-4 text-slate-900" />
                          </span>
                          <span>Contato rápido via WhatsApp pelas empresas</span>
                        </li>
                      </ul>

                      {/* Hand-drawn Coral Heart SVG in bottom right */}
                      <svg
                        className="w-8 h-8 text-[#FF3B1D] ml-auto -mt-2"
                        viewBox="0 0 32 32"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M16 27C16 27 4 19 4 10.5C4 6.5 7.2 4 10.5 4C13 4 15 5.5 16 7.5C17 5.5 19 4 21.5 4C24.8 4 28 6.5 28 10.5C28 19 16 27 16 27Z"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* =====================================================================
                SECTION 3: "O QUE FAZEMOS" — REMODELED EDITORIAL 3-PILLAR SHOWCASE
                (Removed "CURSOS & OFICINAS"; Custom Hand-Drawn Sticker Illustrations)
               ===================================================================== */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Left Section Title + Crown Doodle */}
                <div className="lg:col-span-3 flex flex-col justify-between text-left py-2">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0647F7] block mb-1">
                      Simples & Gratuito
                    </span>
                    <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-slate-900 uppercase leading-none tracking-tight">
                      O QUE
                      <span className="block mt-1">FAZEMOS</span>
                    </h2>
                    {/* Double Blue Hand-Drawn Underline */}
                    <div className="mt-2.5 space-y-1">
                      <div className="w-28 h-1.5 bg-[#0647F7] rounded-full -rotate-2" />
                      <div className="w-16 h-1 bg-[#0647F7] rounded-full -rotate-1" />
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 font-medium mt-4 leading-relaxed">
                      Criamos a ponte oficial entre os jovens talentos de Carutapera e as empresas da nossa cidade, com tecnologia rápida e currículo profissional.
                    </p>
                  </div>

                  {/* Hand-drawn Crown + Sparkle Doodle */}
                  <div className="hidden lg:flex items-center gap-3 pt-6" aria-hidden="true">
                    <svg viewBox="0 0 64 48" className="w-16 h-12 text-slate-900">
                      <path
                        d="M8 38L4 14L20 26L32 8L44 26L60 14L56 38H8Z"
                        fill="#FFD21A"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="text-[11px] font-display font-extrabold uppercase text-slate-500">
                      SEJUVIR · Carutapera
                    </span>
                  </div>
                </div>

                {/* Right 3 Remodeled Vibrant Cards with Hand-Drawn Sticker Illustrations */}
                <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Card 1: Sunshine Yellow — CURRÍCULO OFICIAL EM PDF */}
                  <div
                    onClick={() => setTab(isCandidate ? "meu_curriculo" : "cadastro")}
                    className="bg-[#FFD21A] text-slate-900 p-6 sm:p-7 rounded-3xl border-2 border-slate-900 sticker-shadow flex flex-col justify-between cursor-pointer hover:-translate-y-1.5 transition-transform group"
                  >
                    <div className="space-y-4">
                      {/* Custom Hand-Drawn Lightbulb & Curriculum Illustration */}
                      <div className="flex items-center justify-between">
                        <svg viewBox="0 0 88 80" className="w-20 h-18" fill="none" aria-hidden="true">
                          {/* Rays */}
                          <path
                            d="M44 4V11M14 20L20 24M74 20L68 24M10 44H17M78 44H71"
                            stroke="#0A2246"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                          />
                          {/* Bulb Body */}
                          <path
                            d="M28 42C28 31 35 23 44 23C53 23 60 31 60 42C60 48.5 55.5 53 52 57.5L51 63H37L36 57.5C32.5 53 28 48.5 28 42Z"
                            fill="#FFFFFF"
                            stroke="#0A2246"
                            strokeWidth="3.5"
                            strokeLinejoin="round"
                          />
                          {/* Screw Base */}
                          <rect x="37" y="63" width="14" height="5" rx="2" fill="#E2E8F0" stroke="#0A2246" strokeWidth="3" />
                          <path d="M40 71H48" stroke="#0A2246" strokeWidth="3.2" strokeLinecap="round" />
                          {/* Inner Filament Smile */}
                          <path d="M39 43C41 47 47 47 49 43" stroke="#0647F7" strokeWidth="3" strokeLinecap="round" />
                        </svg>
                        <span className="font-mono font-bold text-xs px-2.5 py-1 rounded-full bg-white/80 border border-slate-900 text-slate-900">
                          01 · PDF A4
                        </span>
                      </div>

                      <div className="space-y-2 text-left">
                        <h3 className="font-display font-extrabold text-base sm:text-lg uppercase tracking-tight leading-snug text-slate-900">
                          CURRÍCULO OFICIAL EM PDF
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-900/90 leading-relaxed font-medium">
                          Geração imediata de folha A4 oficial com foto 3x4, sem palavras sobrepostas e pronta para baixar no celular ou imprimir.
                        </p>
                      </div>
                    </div>

                    <div className="pt-5 mt-4 border-t border-slate-900/15 flex items-center justify-between text-xs font-display font-extrabold uppercase tracking-wider text-slate-900">
                      <span>{isCandidate ? "Ver Meu PDF" : "Criar Meu PDF"}</span>
                      <span className="text-lg leading-none group-hover:translate-x-1 transition-transform">→</span>
                    </div>
                  </div>

                  {/* Card 2: Coral Red-Orange — 1º EMPREGO & JOVEM APRENDIZ */}
                  <div
                    onClick={() => setTab(isCandidate ? "meu_curriculo" : "cadastro")}
                    className="bg-[#FF3B1D] text-white p-6 sm:p-7 rounded-3xl border-2 border-slate-900 sticker-shadow flex flex-col justify-between cursor-pointer hover:-translate-y-1.5 transition-transform group"
                  >
                    <div className="space-y-4">
                      {/* Custom Hand-Drawn Tag Illustration (Inspired by Theo Wilder Card 2) */}
                      <div className="flex items-center justify-between">
                        <svg viewBox="0 0 88 80" className="w-20 h-18" fill="none" aria-hidden="true">
                          <path
                            d="M18 46L48 16L72 20L76 44L46 74L18 46Z"
                            fill="#FFFFFF"
                            stroke="#0A2246"
                            strokeWidth="3.5"
                            strokeLinejoin="round"
                          />
                          <circle cx="61" cy="31" r="4.5" fill="#FFD21A" stroke="#0A2246" strokeWidth="3" />
                          <path d="M34 46L48 32M40 54L54 40" stroke="#0A2246" strokeWidth="3.5" strokeLinecap="round" />
                          <path d="M68 14L77 8M78 24L85 21" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
                        </svg>
                        <span className="font-mono font-bold text-xs px-2.5 py-1 rounded-full bg-slate-900 text-[#FFD21A]">
                          02 · JOVEM
                        </span>
                      </div>

                      <div className="space-y-2 text-left">
                        <h3 className="font-display font-extrabold text-base sm:text-lg uppercase tracking-tight leading-snug text-white">
                          1º EMPREGO & APRENDIZ
                        </h3>
                        <p className="text-xs sm:text-sm text-white/95 leading-relaxed font-medium">
                          Modo especial para quem busca a primeira oportunidade, valorizando sua dedicação, escolaridade e vontade de crescer.
                        </p>
                      </div>
                    </div>

                    <div className="pt-5 mt-4 border-t border-white/25 flex items-center justify-between text-xs font-display font-extrabold uppercase tracking-wider text-white">
                      <span>Destacar Perfil</span>
                      <span className="text-lg leading-none group-hover:translate-x-1 transition-transform">→</span>
                    </div>
                  </div>

                  {/* Card 3: Royal Blue — PONTE DIRETA COM EMPRESAS */}
                  <div
                    onClick={() => setTab(isRecruiter || isSejuvirAdmin ? "talentos" : "empresas")}
                    className="bg-[#0647F7] text-white p-6 sm:p-7 rounded-3xl border-2 border-slate-900 sticker-shadow flex flex-col justify-between cursor-pointer hover:-translate-y-1.5 transition-transform group"
                  >
                    <div className="space-y-4">
                      {/* Custom Hand-Drawn Megaphone Illustration (Inspired by Theo Wilder Card 4) */}
                      <div className="flex items-center justify-between">
                        <svg viewBox="0 0 88 80" className="w-20 h-18" fill="none" aria-hidden="true">
                          <path
                            d="M18 36L58 18V62L18 46V36Z"
                            fill="#FFFFFF"
                            stroke="#0A2246"
                            strokeWidth="3.5"
                            strokeLinejoin="round"
                          />
                          <rect x="11" y="34" width="8" height="14" rx="3" fill="#FFD21A" stroke="#0A2246" strokeWidth="3" />
                          <path
                            d="M24 48L29 64H38L34 49"
                            fill="#FFD21A"
                            stroke="#0A2246"
                            strokeWidth="3.2"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M67 28L77 22M69 40H80M67 52L77 58"
                            stroke="#FFD21A"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                          />
                        </svg>
                        <span className="font-mono font-bold text-xs px-2.5 py-1 rounded-full bg-[#FFD21A] text-slate-900 border border-slate-900">
                          03 · CONEXÃO
                        </span>
                      </div>

                      <div className="space-y-2 text-left">
                        <h3 className="font-display font-extrabold text-base sm:text-lg uppercase tracking-tight leading-snug text-white">
                          PONTE COM EMPRESAS
                        </h3>
                        <p className="text-xs sm:text-sm text-blue-100 leading-relaxed font-medium">
                          Empresas e comércios de Carutapera acessam o Banco de Talentos em tempo real, baixam seu PDF e chamam você no WhatsApp.
                        </p>
                      </div>
                    </div>

                    <div className="pt-5 mt-4 border-t border-white/20 flex items-center justify-between text-xs font-display font-extrabold uppercase tracking-wider text-[#FFD21A]">
                      <span>{isRecruiter || isSejuvirAdmin ? "Abrir Banco de Talentos" : "Área das Empresas"}</span>
                      <span className="text-lg leading-none group-hover:translate-x-1 transition-transform">→</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* =====================================================================
                SECTION 4: "ÁREAS DE TALENTO & MODELO OFICIAL DE CURRÍCULO"
                (Inspired by "SELECTED BRAND WORK" + Interactive Live A4 PDF Preview)
               ===================================================================== */}
            <section id="modelo-curriculo" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
              {/* Header Bar */}
              <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-slate-900/10 pb-4">
                <div>
                  <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 uppercase tracking-tight">
                    ÁREAS EM DESTAQUE & MODELO A4
                  </h2>
                  <div className="w-56 h-2 bg-[#FFD21A] rounded-full mt-1" />
                </div>

                <button
                  type="button"
                  onClick={() => handleDownloadPdfClient(SAMPLE_RESUME_MODEL)}
                  disabled={downloadingPdf}
                  className="font-display font-extrabold text-xs sm:text-sm uppercase tracking-wider text-[#0647F7] hover:text-blue-800 border-b-2 border-[#0647F7] pb-0.5 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{downloadingPdf ? "Gerando PDF..." : "Baixar Exemplo Oficial em PDF"}</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>

              {/* 4 Showcase Cards (Sunnyside / Shake Well / Paper Plane / Wild Child adaptation) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Track 1: Yellow */}
                <div
                  onClick={() => {
                    if (!isCandidate) setCandForm(buildEmptyCandForm());
                    setTab(isCandidate ? "meu_curriculo" : "cadastro");
                  }}
                  className="group cursor-pointer space-y-2.5 text-left"
                >
                  <div className="h-44 rounded-3xl bg-[#FFD21A] border-2 border-slate-900 sticker-shadow p-5 flex flex-col justify-between relative overflow-hidden group-hover:-translate-y-1 transition-transform">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold uppercase text-slate-900">01 · Carutapera</span>
                      <span className="w-7 h-7 rounded-full bg-slate-900 text-[#FFD21A] flex items-center justify-center text-xs font-black">
                        ☺
                      </span>
                    </div>
                    <div>
                      <p className="font-display font-extrabold text-2xl text-slate-900 uppercase leading-none -rotate-2">
                        JOVEM
                        <span className="block">APRENDIZ</span>
                      </p>
                      <p className="text-xs font-bold text-slate-800 mt-1">1º Emprego & Estágio</p>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-display font-extrabold text-xs uppercase text-slate-900">
                      PRIMEIRO EMPREGO & APRENDIZ
                    </h3>
                    <p className="text-[11px] text-slate-500">Auxiliar · Recepção · Apoio Jovem</p>
                  </div>
                </div>

                {/* Track 2: Soft Pink */}
                <div
                  onClick={() => {
                    if (!isCandidate) setCandForm(buildEmptyCandForm());
                    setTab(isCandidate ? "meu_curriculo" : "cadastro");
                  }}
                  className="group cursor-pointer space-y-2.5 text-left"
                >
                  <div className="h-44 rounded-3xl bg-pink-200 border-2 border-slate-900 sticker-shadow p-5 flex flex-col justify-between relative overflow-hidden group-hover:-translate-y-1 transition-transform">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold uppercase text-slate-900">02 · Varejo Local</span>
                      <Briefcase className="w-5 h-5 text-slate-900" />
                    </div>
                    <div>
                      <p className="font-display font-extrabold text-2xl text-slate-900 uppercase leading-none">
                        COMÉRCIO
                        <span className="block text-rose-700">& VENDAS</span>
                      </p>
                      <p className="text-xs font-bold text-slate-800 mt-1">Atendimento & Caixa</p>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-display font-extrabold text-xs uppercase text-slate-900">
                      COMÉRCIO & ATENDIMENTO
                    </h3>
                    <p className="text-[11px] text-slate-500">Vendas · Operação de Caixa · Balcão</p>
                  </div>
                </div>

                {/* Track 3: Royal Blue ("PAPER PLANE") */}
                <div
                  onClick={() => {
                    if (!isCandidate) setCandForm(buildEmptyCandForm());
                    setTab(isCandidate ? "meu_curriculo" : "cadastro");
                  }}
                  className="group cursor-pointer space-y-2.5 text-left"
                >
                  <div className="h-44 rounded-3xl bg-[#0647F7] text-white border-2 border-slate-900 sticker-shadow p-5 flex flex-col justify-between relative overflow-hidden group-hover:-translate-y-1 transition-transform">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold uppercase text-blue-200">03 · Digital</span>
                      <Send className="w-5 h-5 text-[#FFD21A]" />
                    </div>
                    <div>
                      <p className="font-display font-extrabold text-2xl text-white uppercase leading-none">
                        GESTÃO &
                        <span className="block text-[#FFD21A]">INFORMÁTICA</span>
                      </p>
                      <p className="text-xs font-bold text-blue-100 mt-1">Pacote Office & Suporte</p>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-display font-extrabold text-xs uppercase text-slate-900">
                      ESCRITÓRIO & TECNOLOGIA
                    </h3>
                    <p className="text-[11px] text-slate-500">Digitação · Arquivos · Informática</p>
                  </div>
                </div>

                {/* Track 4: Coral Red ("WILD CHILD") */}
                <div
                  onClick={() => {
                    if (!isCandidate) setCandForm(buildEmptyCandForm());
                    setTab(isCandidate ? "meu_curriculo" : "cadastro");
                  }}
                  className="group cursor-pointer space-y-2.5 text-left"
                >
                  <div className="h-44 rounded-3xl bg-[#FF3B1D] text-white border-2 border-slate-900 sticker-shadow p-5 flex flex-col justify-between relative overflow-hidden group-hover:-translate-y-1 transition-transform">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold uppercase text-amber-200">04 · Serviços</span>
                      <span className="bg-slate-900 text-[#FFD21A] text-[10px] font-black uppercase px-2 py-0.5 rounded-full">
                        ALTA BUSCA
                      </span>
                    </div>
                    <div>
                      <p className="font-display font-extrabold text-2xl text-white uppercase leading-none -rotate-1">
                        SAÚDE &
                        <span className="block text-[#FFD21A]">LOGÍSTICA</span>
                      </p>
                      <p className="text-xs font-bold text-white/90 mt-1">Farmácias & Estoque</p>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-display font-extrabold text-xs uppercase text-slate-900">
                      SAÚDE, FARMÁCIA & ESTOQUE
                    </h3>
                    <p className="text-[11px] text-slate-500">Atendente · Repositor · Logística</p>
                  </div>
                </div>
              </div>

              {/* Interactive A4 Curriculum Model Preview Card */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4">
                <div className="lg:col-span-7 bg-white rounded-3xl border-3 border-slate-900 sticker-shadow-lg overflow-hidden relative">
                  {/* Top Ribbon - Carutapera Colors */}
                  <div className="grid grid-cols-4 h-2.5 w-full border-b-2 border-slate-900">
                    <div className="bg-[#0047BA]" />
                    <div className="bg-[#FFD21A]" />
                    <div className="bg-[#CBD5E1]" />
                    <div className="bg-[#16A34A]" />
                  </div>

                  <div className="p-6 sm:p-8 space-y-5 text-slate-800 text-left">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                      <div className="flex items-center gap-2">
                        <JuvrriculoMarkSvg className="w-6 h-6 shrink-0" variant="blue-circle" />
                        <p className="text-[10px] font-extrabold tracking-wider text-[#0047BA] uppercase">
                          JUVRRÍCULO · PREFEITURA MUNICIPAL DE CARUTAPERA - MA · SEJUVIR
                        </p>
                      </div>
                      <span className="text-[11px] font-bold text-emerald-700">
                        ✓ Modelo Oficial A4 Sem Sobreposição
                      </span>
                    </div>

                    {/* Candidate Header Box */}
                    <div className="bg-slate-50 border-2 border-slate-900 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 items-start justify-between">
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <h3 className="font-display text-lg font-extrabold text-slate-900 uppercase leading-tight truncate">
                          {SAMPLE_RESUME_MODEL.full_name}
                        </h3>
                        <p className="text-xs font-extrabold text-[#0647F7] uppercase tracking-wide">
                          {SAMPLE_RESUME_MODEL.title}
                        </p>
                        <p className="text-[11px] text-slate-600 leading-snug">
                          WhatsApp: {SAMPLE_RESUME_MODEL.phone} · E-mail: {SAMPLE_RESUME_MODEL.email} · 18 anos · Solteiro
                        </p>
                        <p className="text-[11px] text-slate-500 leading-snug">
                          Endereço: {SAMPLE_RESUME_MODEL.street}, {SAMPLE_RESUME_MODEL.neighborhood} · {SAMPLE_RESUME_MODEL.city} - {SAMPLE_RESUME_MODEL.state}
                        </p>
                        <p className="text-[10px] font-bold text-slate-700 pt-1">
                          Área: {SAMPLE_RESUME_MODEL.area} · Turno: {SAMPLE_RESUME_MODEL.shift_preference} · Disponível Imediato
                        </p>
                      </div>

                      {/* Photo 3x4 */}
                      <div className="shrink-0 mx-auto sm:mx-0">
                        <img
                          src={SAMPLE_RESUME_MODEL.photo_url}
                          alt="Foto 3x4 do Modelo"
                          referrerPolicy="no-referrer"
                          className="w-16 h-20 object-cover rounded-xl border-2 border-slate-900 bg-[#0647F7]"
                        />
                      </div>
                    </div>

                    {/* Section 1: Objetivo */}
                    <div className="space-y-1">
                      <h4 className="font-display text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                        01. Objetivo Profissional & Apresentação
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {SAMPLE_RESUME_MODEL.bio}
                      </p>
                    </div>

                    {/* Section 2: Formação */}
                    <div className="space-y-1">
                      <h4 className="font-display text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                        02. Formação Acadêmica
                      </h4>
                      <div className="text-xs flex items-center justify-between font-bold text-slate-900">
                        <span>Ensino Médio Regular — Centro de Ensino Manoel Beckman</span>
                        <span className="text-[11px] font-normal text-slate-500 tabular-nums">2024</span>
                      </div>
                    </div>

                    {/* Section 3: Cursos */}
                    <div className="space-y-1">
                      <h4 className="font-display text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                        03. Cursos de Qualificação & Certificados
                      </h4>
                      <div className="space-y-1 text-xs">
                        {SAMPLE_RESUME_MODEL.courses.map((c, i) => (
                          <div key={i} className="text-[11px] text-slate-700">
                            <strong>{c.name}</strong> · {c.institution} · <span className="text-slate-500 tabular-nums">{c.hours}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Section 4: Competências (Unboxed clean metadata separator style) */}
                    <div className="space-y-1">
                      <h4 className="font-display text-xs font-extrabold text-slate-900 uppercase tracking-wide">
                        04. Competências & Habilidades
                      </h4>
                      <p className="text-xs text-slate-700 font-semibold leading-relaxed">
                        {SAMPLE_RESUME_MODEL.skills.join("  ·  ")}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
                      <span>SEJUVIR Carutapera · Documento Oficial Emitido</span>
                      <span className="font-mono tabular-nums">Página 1 de 1</span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Actionable Preview Controls */}
                <div className="lg:col-span-5 space-y-5 text-left">
                  <div className="bg-[#FFD21A] p-6 sm:p-7 rounded-3xl border-2 border-slate-900 sticker-shadow space-y-4">
                    <h3 className="font-display font-extrabold text-xl sm:text-2xl text-slate-900 tracking-tight uppercase">
                      POR QUE ESTE MODELO FUNCIONA?
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-900 font-medium leading-relaxed">
                      Nosso motor de geração em PDF calcula automaticamente a largura e altura de cada linha, garantindo que <strong>nenhuma palavra fique em cima da outra</strong>, mesmo em currículos com muitos cursos ou experiências.
                    </p>
                    <ul className="space-y-2.5 text-xs font-bold text-slate-900">
                      <li className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-900 text-[#FFD21A] flex items-center justify-center text-[10px]">✓</span>
                        <span>Diagramação A4 limpa e fácil de ler em 10 segundos</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-900 text-[#FFD21A] flex items-center justify-center text-[10px]">✓</span>
                        <span>Foto 3x4 comprimida com nitidez profissional</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-900 text-[#FFD21A] flex items-center justify-center text-[10px]">✓</span>
                        <span>Mesclagem opcional com seus certificados em PDF</span>
                      </li>
                    </ul>
                  </div>

                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => handleDownloadPdfClient(SAMPLE_RESUME_MODEL)}
                      disabled={downloadingPdf}
                      className="w-full py-4 px-5 bg-[#0647F7] hover:bg-blue-700 text-white font-display font-extrabold text-xs sm:text-sm uppercase tracking-wider rounded-2xl border-2 border-slate-900 sticker-shadow transition-transform hover:-translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      <Download className="w-4 h-4 text-[#FFD21A]" />
                      <span>{downloadingPdf ? "Gerando PDF..." : "Baixar Este Exemplo em PDF (A4)"}</span>
                    </button>

                    {!currentUser && (
                      <button
                        type="button"
                        onClick={() => setTab("cadastro")}
                        className="w-full py-4 px-5 bg-emerald-600 hover:bg-emerald-700 text-white font-display font-extrabold text-xs sm:text-sm uppercase tracking-wider rounded-2xl border-2 border-slate-900 sticker-shadow transition-transform hover:-translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                      >
                        <FileText className="w-4 h-4 text-[#FFD21A]" />
                        <span>Criar Meu Currículo Grátis Agora</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* =====================================================================
                SECTION 5: "VOZES DE CARUTAPERA" (Inspired by the Red "KIND WORDS" Block)
               ===================================================================== */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6">
              <div className="bg-[#FF3B1D] rounded-[2.5rem] border-3 border-slate-900 sticker-shadow-lg p-6 sm:p-10 text-white">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  {/* Left Heading ("KIND WORDS" -> "QUEM APOIA") */}
                  <div className="lg:col-span-3 text-left space-y-2">
                    <h2 className="font-display font-extrabold text-3xl sm:text-4xl uppercase leading-none tracking-tight text-white">
                      VOZES DA
                      <span className="block mt-1">CIDADE</span>
                    </h2>
                    {/* Yellow wavy underline SVG */}
                    <svg viewBox="0 0 140 16" className="w-32 h-4 text-[#FFD21A]" fill="none" aria-hidden="true">
                      <path
                        d="M2 10 Q18 2 34 10 T66 10 T98 10 T136 8"
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    </svg>
                    <p className="text-xs text-white/90 font-medium pt-1">
                      Como o Juvrrículo transforma a rotina de jovens e empresas em Carutapera - MA.
                    </p>
                  </div>

                  {/* Right 3 White Quote Cards */}
                  <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white text-slate-900 p-5 rounded-2xl border-2 border-slate-900 flex flex-col justify-between space-y-4 text-left">
                      <p className="text-xs text-slate-700 leading-relaxed font-medium">
                        “Antes eu tentava montar currículo pelo celular e saía tudo desalinhado. No Juvrrículo preenchi meus cursos, coloquei minha foto e o PDF saiu perfeito na hora.”
                      </p>
                      <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
                        <div className="w-9 h-9 rounded-full bg-[#FFD21A] border-2 border-slate-900 flex items-center justify-center font-display font-extrabold text-xs">
                          LS
                        </div>
                        <div>
                          <p className="font-display font-extrabold text-xs uppercase text-slate-900">Lucas Silva</p>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Jovem Aprendiz · Centro</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white text-slate-900 p-5 rounded-2xl border-2 border-slate-900 flex flex-col justify-between space-y-4 text-left">
                      <p className="text-xs text-slate-700 leading-relaxed font-medium">
                        “Para o nosso comércio local ficou muito mais rápido. Filtramos por área de atuação, baixamos a ficha em PDF A4 e chamamos o candidato direto no WhatsApp.”
                      </p>
                      <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
                        <div className="w-9 h-9 rounded-full bg-[#0647F7] text-white border-2 border-slate-900 flex items-center justify-center font-display font-extrabold text-xs">
                          RC
                        </div>
                        <div>
                          <p className="font-display font-extrabold text-xs uppercase text-slate-900">Rede Comercial</p>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Empresas Parceiras · Carutapera</p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white text-slate-900 p-5 rounded-2xl border-2 border-slate-900 flex flex-col justify-between space-y-4 text-left">
                      <p className="text-xs text-slate-700 leading-relaxed font-medium">
                        “Nosso objetivo na SEJUVIR é garantir igualdade de oportunidades: todo jovem de Carutapera tem acesso gratuito a um currículo oficial valorizado.”
                      </p>
                      <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
                        <div className="w-9 h-9 rounded-full bg-emerald-500 text-white border-2 border-slate-900 flex items-center justify-center font-display font-extrabold text-xs">
                          SJ
                        </div>
                        <div>
                          <p className="font-display font-extrabold text-xs uppercase text-slate-900">Equipe SEJUVIR</p>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Prefeitura de Carutapera - MA</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* =====================================================================
                SECTION 6: "COMO FUNCIONA" (Inspired by "MY PROCESS" 1-2-3-4-5 Flow)
               ===================================================================== */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Title + Light-Blue Sticky Note ("SIMPLE, COLLABORATIVE & FUN!") */}
                <div className="lg:col-span-3 space-y-4 text-left">
                  <div>
                    <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 uppercase tracking-tight">
                      PASSO A PASSO
                    </h2>
                    <div className="w-28 h-1.5 bg-[#FF3B1D] rounded-full mt-1" />
                  </div>

                  <div className="bg-sky-200 text-slate-900 p-4 rounded-2xl border-2 border-slate-900 sticker-shadow-sm -rotate-2 max-w-[200px]">
                    <p className="font-display font-extrabold text-xs uppercase leading-snug text-center">
                      SIMPLES, RÁPIDO & 100% GRATUITO! ☺
                    </p>
                  </div>
                </div>

                {/* Right 5 Numbered Steps */}
                <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-5 gap-6 text-left">
                  {/* Step 1 */}
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-full bg-[#0647F7] text-white border-2 border-slate-900 font-display font-extrabold text-sm flex items-center justify-center tabular-nums">
                        1
                      </span>
                      <span className="text-slate-400 font-bold hidden sm:inline">───→</span>
                    </div>
                    <h3 className="font-display font-extrabold text-sm uppercase text-slate-900">CADASTRE</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Preencha seus dados pessoais, bairro em Carutapera e escolha sua foto 3x4.
                    </p>
                  </div>

                  {/* Step 2 */}
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-full bg-[#FF3B1D] text-white border-2 border-slate-900 font-display font-extrabold text-sm flex items-center justify-center tabular-nums">
                        2
                      </span>
                      <span className="text-slate-400 font-bold hidden sm:inline">───→</span>
                    </div>
                    <h3 className="font-display font-extrabold text-sm uppercase text-slate-900">QUALIFIQUE</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Adicione escolaridade, cursos realizados e marque suas principais habilidades.
                    </p>
                  </div>

                  {/* Step 3 */}
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-full bg-[#FFD21A] text-slate-900 border-2 border-slate-900 font-display font-extrabold text-sm flex items-center justify-center tabular-nums">
                        3
                      </span>
                      <span className="text-slate-400 font-bold hidden sm:inline">───→</span>
                    </div>
                    <h3 className="font-display font-extrabold text-sm uppercase text-slate-900">BAIXE O PDF</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Seu currículo oficial A4 é baixado automaticamente no seu celular ou computador.
                    </p>
                  </div>

                  {/* Step 4 */}
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-full bg-[#0647F7] text-white border-2 border-slate-900 font-display font-extrabold text-sm flex items-center justify-center tabular-nums">
                        4
                      </span>
                      <span className="text-slate-400 font-bold hidden sm:inline">───→</span>
                    </div>
                    <h3 className="font-display font-extrabold text-sm uppercase text-slate-900">ATUALIZE</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Entre com seu e-mail e senha (ou conta Google) para editar seu currículo sempre que fizer novos cursos.
                    </p>
                  </div>

                  {/* Step 5 */}
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-full bg-[#10B981] text-slate-900 border-2 border-slate-900 font-display font-extrabold text-sm flex items-center justify-center tabular-nums">
                        5
                      </span>
                    </div>
                    <h3 className="font-display font-extrabold text-sm uppercase text-slate-900">CONECTE</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Empresas credenciadas visualizam seu perfil e chamam você direto no WhatsApp!
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* =====================================================================
                SECTION 7: YELLOW CTA BANNER ("READY TO BUILD A BRAND THAT STICKS?")
               ===================================================================== */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6">
              <div className="bg-[#FFD21A] rounded-[2.25rem] border-3 border-slate-900 sticker-shadow-lg p-6 sm:p-10 flex flex-col lg:flex-row items-center justify-between gap-6">
                {/* Left: Blue Star Character + Headline */}
                <div className="flex items-center gap-5 text-left">
                  <div className="hidden sm:flex w-16 h-16 shrink-0 items-center justify-center" aria-hidden="true">
                    <svg viewBox="0 0 80 80" className="w-full h-full">
                      <polygon
                        points="40,4 50,26 74,18 60,40 74,62 50,54 40,76 30,54 6,62 20,40 6,18 30,26"
                        fill="#0647F7"
                        stroke="#0F172A"
                        strokeWidth="3"
                        strokeLinejoin="round"
                      />
                      <ellipse cx="34" cy="38" rx="5.5" ry="7.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
                      <ellipse cx="46" cy="38" rx="5.5" ry="7.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
                      <circle cx="35" cy="39" r="2.5" fill="#0F172A" />
                      <circle cx="45" cy="39" r="2.5" fill="#0F172A" />
                    </svg>
                  </div>

                  <div>
                    <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900 uppercase leading-tight">
                      PRONTO PARA CRIAR UM CURRÍCULO QUE{" "}
                      <span className="inline-block px-3 py-0.5 rounded-full border-2 border-[#0647F7] text-[#0647F7]">
                        SE DESTACA?
                      </span>
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-800 font-medium mt-1">
                      Junte-se ao Banco Municipal de Talentos da SEJUVIR Carutapera - MA.
                    </p>
                  </div>
                </div>

                {/* Right: Black Pill CTA + Speech Bubble */}
                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => setTab(isCandidate ? "meu_curriculo" : "cadastro")}
                    className="px-7 py-4 bg-slate-900 hover:bg-slate-800 text-white font-display font-extrabold text-xs sm:text-sm uppercase tracking-wider rounded-full border-2 border-slate-900 transition-transform hover:-translate-y-0.5 flex items-center gap-3 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{isCandidate ? "Ver Meu Currículo" : "Cadastrar Agora"}</span>
                    <span aria-hidden="true">→</span>
                  </button>

                  <div className="bg-white text-slate-900 px-4 py-2.5 rounded-2xl border-2 border-slate-900 font-display font-extrabold text-xs uppercase rotate-2">
                    100% GRATUITO!
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: CADASTRO DO JOVEM */}
        {tab === "cadastro" && (
          <div className="py-10 max-w-4xl mx-auto px-4">
            {isRecruiter ? (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
                  <Building2 className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-black text-slate-900">Acesso Restrito: Perfil de Empresa</h2>
                <p className="text-sm text-slate-600 max-w-lg mx-auto">
                  Você está logado como <strong>Empresa Credenciada</strong>. O cadastro de currículos é exclusivo para os <strong>jovens candidatos</strong>. Seu perfil permite consultar o Banco de Talentos, baixar currículos em PDF e entrar em contato por WhatsApp e E-mail.
                </p>
                <button
                  onClick={() => setTab("talentos")}
                  className="px-6 py-3 bg-[#0647F7] text-white font-extrabold text-sm rounded-xl"
                >
                  Ir para o Banco de Talentos
                </button>
              </div>
            ) : isCandidate ? (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-black text-slate-900">Você Já Possui um Currículo Cadastrado!</h2>
                <p className="text-sm text-slate-600 max-w-lg mx-auto">
                  Seu currículo já está ativo no Banco Municipal de Talentos. Você pode visualizar suas informações, baixar a cópia oficial em PDF ou fazer edições completas a qualquer momento.
                </p>
                <div className="flex justify-center gap-3">
                  <button
                    onClick={() => {
                      setTab("meu_curriculo");
                      setIsEditingMyProfile(true);
                    }}
                    className="px-6 py-3 bg-[#0647F7] text-white font-extrabold text-sm rounded-xl flex items-center gap-2"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Editar Meu Currículo</span>
                  </button>
                  {myProfile && (
                    <button
                      onClick={() => handleDownloadPdfClient(myProfile)}
                      className="px-6 py-3 bg-[#166534] text-white font-extrabold text-sm rounded-xl flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-amber-300" />
                      <span>Baixar PDF Oficial</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border-2 border-slate-900 sticker-shadow p-5 sm:p-8 lg:p-10 space-y-6">
                {/* Banner para Jovem que Já Tem Cadastro */}
                <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-left">
                    <p className="text-xs font-extrabold text-emerald-950">
                      🔑 Já cadastrou seu currículo antes?
                    </p>
                    <p className="text-[11px] text-emerald-800">
                      Entre com seu e-mail e senha (ou Google) para <strong>editar seu currículo completo, adicionar cursos/experiências, baixar o PDF ou excluir seu cadastro</strong>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLoginModalOpen(true)}
                    className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs rounded-xl border border-slate-900 cursor-pointer shrink-0 flex items-center justify-center gap-1.5"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#FFD21A]" />
                    <span>Entrar para Editar Meu Currículo</span>
                  </button>
                </div>

                {/* Top Header + Mode Toggle */}
                <div className="border-b-2 border-slate-100 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-left">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-black uppercase text-[#0647F7] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg">
                        ✨ Cadastro Fácil e Rápido • SEJUVIR Carutapera
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAllRegSteps(!showAllRegSteps)}
                        className="text-[11px] font-extrabold text-slate-600 hover:text-[#0647F7] underline cursor-pointer"
                      >
                        {showAllRegSteps ? "Voltar para o Modo Passo a Passo" : "Prefiro ver tudo na mesma tela"}
                      </button>
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                      Monte Seu Currículo em 3 Passos Simples
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1">
                      Você não precisa saber montar currículo! Basta tocar nas opções abaixo que o sistema <strong>escreve e formata sua folha A4 oficial com foto automaticamente</strong>.
                    </p>
                  </div>
                  <div className="shrink-0 hidden sm:block">
                    <JuvrriculoWordmark layout="stacked" theme="light" size="sm" />
                  </div>
                </div>

                {/* Botão para retornar à vaga escolhida, caso tenha vindo de uma oportunidade */}
                {(() => {
                  let pendingJobId = "";
                  try {
                    pendingJobId = sessionStorage.getItem("juvrriculo_pending_job_id") || "";
                  } catch {}
                  if (!pendingJobId) return null;
                  return (
                    <div className="bg-blue-50 border border-blue-200 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-800">
                        Você iniciou o cadastro para se candidatar a uma vaga. Ao concluir, você poderá voltar direto para ela.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setTab("vagas");
                          setCompanyTabSub("mural");
                          openJobDetailLive(pendingJobId);
                        }}
                        className="px-3 py-1.5 bg-white hover:bg-blue-100 text-[#0647F7] font-extrabold rounded-xl border border-blue-300 cursor-pointer juv-interactive"
                      >
                        ← Voltar para a vaga
                      </button>
                    </div>
                  );
                })()}

                {/* Interactive 3-Step Progress Bar & Completeness Meter */}
                {(() => {
                  let score = 0;
                  if (candForm.name.trim().length > 3) score += 20;
                  if (candForm.phone.trim().length >= 10) score += 15;
                  if (candForm.email.trim().includes("@")) score += 15;
                  if (candForm.experienceChoice) score += 10;
                  if (candForm.title.trim().length > 2) score += 15;
                  if (candForm.skillsList.length > 0) score += 15;
                  if (candPhotoPreview) score += 10;
                  const pct = Math.min(100, score);

                  return (
                    <div className="bg-slate-50 border-2 border-slate-900/15 rounded-2xl p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
                          <span>🚀 Progresso do Seu Currículo:</span>
                          <span className="text-[#0647F7] font-black">{pct}% preenchido</span>
                        </span>
                        <span className="text-[11px] font-bold text-emerald-700">
                          {pct >= 85
                            ? "✓ Pronto para gerar um ótimo PDF!"
                            : pct === 0
                            ? "Preencha os campos abaixo para montar seu currículo"
                            : "Continue preenchendo os dados básicos"}
                        </span>
                      </div>

                      <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#0647F7] via-[#10B981] to-[#FFD21A] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      {/* Step Selector Buttons */}
                      {!showAllRegSteps && (
                        <div className="grid grid-cols-3 gap-2 pt-1">
                          {[
                            { step: 1 as const, title: "1. Quem é Você", subtitle: "Nome, Foto e Contato" },
                            { step: 2 as const, title: "2. O Que Procura", subtitle: "Área, Vaga e Horário" },
                            { step: 3 as const, title: "3. Estudos & Baixar", subtitle: "Escola, Qualidades e PDF" },
                          ].map((st) => {
                            const isCurrent = regStep === st.step;
                            const isDone = regStep > st.step;
                            return (
                              <button
                                key={st.step}
                                type="button"
                                onClick={() => {
                                  setCandidateError("");
                                  setRegStep(st.step);
                                }}
                                className={`p-2.5 sm:p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                                  isCurrent
                                    ? "bg-[#0647F7] text-white border-slate-900 shadow-xs"
                                    : isDone
                                      ? "bg-emerald-50 text-emerald-900 border-emerald-400"
                                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-display font-extrabold text-xs sm:text-sm leading-tight">
                                    {st.title}
                                  </span>
                                  {isDone && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                                </div>
                                <span
                                  className={`text-[10px] font-semibold hidden sm:block mt-0.5 ${
                                    isCurrent ? "text-blue-100" : "text-slate-500"
                                  }`}
                                >
                                  {st.subtitle}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {candidateError && (
                  <div className="p-4 bg-red-50 border-2 border-red-300 rounded-2xl text-red-800 text-xs sm:text-sm font-bold space-y-3 animate-fadeIn">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600 mt-0.5" />
                      <span>{candidateError}</span>
                    </div>
                    {candEmailExists && (
                      <div className="flex flex-wrap items-center gap-2 pl-8">
                        <button
                          type="button"
                          onClick={() => {
                            setLoginEmail(candForm.email.trim());
                            setLoginError("");
                            setLoginModalOpen(true);
                          }}
                          className="px-4 py-2 bg-[#0647F7] hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl cursor-pointer juv-interactive"
                        >
                          Entrar
                        </button>
                        <button
                          type="button"
                          disabled={candResetSending}
                          onClick={async () => {
                            const targetEmail = candForm.email.toLowerCase().trim();
                            if (!targetEmail || !targetEmail.includes("@")) return;
                            setCandResetSending(true);
                            setCandResetSentMsg("");
                            try {
                              await sendResetPasswordEmail(targetEmail);
                              setCandResetSentMsg(`Enviamos um link para redefinir sua senha para ${targetEmail}.`);
                              showToast("Link de redefinição de senha enviado!");
                            } catch (err: any) {
                              showToast(toFriendlyUiError(err, "login"));
                            } finally {
                              setCandResetSending(false);
                            }
                          }}
                          className="px-4 py-2 bg-white hover:bg-amber-50 text-slate-900 border-2 border-slate-900 font-extrabold text-xs rounded-xl cursor-pointer disabled:opacity-50 juv-interactive"
                        >
                          {candResetSending ? "Enviando..." : "Redefinir senha"}
                        </button>
                      </div>
                    )}
                    {candResetSentMsg && (
                      <p className="pl-8 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
                        {candResetSentMsg}
                      </p>
                    )}
                  </div>
                )}

                <form onSubmit={handleRegisterCandidate} className="space-y-8 text-left">
                  {/* =================================================================
                      PASSO 1: QUEM É VOCÊ, FOTO E CONTATO
                     ================================================================= */}
                  {(showAllRegSteps || regStep === 1) && (
                    <div className="space-y-6 animate-fadeIn">
                      <div className="flex items-center justify-between border-b-2 border-slate-100 pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-xl bg-[#0647F7] text-white font-display font-extrabold text-sm flex items-center justify-center">
                            1
                          </span>
                          <div>
                            <h3 className="font-display font-extrabold text-base sm:text-lg text-slate-900 uppercase">
                              Quem é Você & Como a Empresa Entra em Contato
                            </h3>
                            <p className="text-xs text-slate-500">
                              Coloque seu nome, seu WhatsApp e escolha seu bairro em Carutapera.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* FOTO DO CURRÍCULO (3x4) — SIMPLES E AMIGÁVEL */}
                      <div className="bg-gradient-to-r from-blue-50/90 to-indigo-50/50 p-5 rounded-3xl border-2 border-blue-200 flex flex-col sm:flex-row items-center gap-5">
                        <div className="relative">
                          <div className="w-24 h-32 rounded-2xl overflow-hidden border-2 border-[#0647F7] bg-white shadow-sm flex items-center justify-center">
                            {candPhotoPreview ? (
                              <img src={candPhotoPreview} alt="Foto do Candidato" className="w-full h-full object-cover" />
                            ) : (
                              <div className="text-center p-2">
                                <Camera className="w-8 h-8 text-[#0647F7] mx-auto" />
                                <span className="text-[10px] font-black text-slate-500 block mt-1 uppercase">
                                  Sua Foto
                                </span>
                              </div>
                            )}
                          </div>
                          {candPhotoPreview && (
                            <button
                              type="button"
                              onClick={() => {
                                setCandPhotoPreview(null);
                                setCandPhotoFile(null);
                              }}
                              className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center text-xs shadow-md cursor-pointer"
                              title="Remover Foto"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        <div className="space-y-2 text-center sm:text-left flex-1">
                          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                            <span className="px-2.5 py-0.5 bg-[#FFD21A] text-slate-900 text-[10px] font-black uppercase rounded-md border border-slate-900">
                              📸 Foto de Rosto (Opcional)
                            </span>
                            {candPhotoPreview && (
                              <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase rounded-md">
                                ✓ Foto Pronta!
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm sm:text-base font-black text-slate-900">
                            Coloque uma Foto de Rosto no Seu Currículo
                          </h4>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            Pode ser uma foto tirada com o celular perto de uma parede clara. Se não tiver foto agora, <strong>não tem problema</strong>, pode continuar assim mesmo!
                          </p>
                          <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                            <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0647F7] hover:bg-blue-700 text-white rounded-xl text-xs font-black shadow-xs cursor-pointer transition-all">
                              <Camera className="w-4 h-4 text-[#FFD21A]" />
                              <span>{candPhotoPreview ? "Trocar Minha Foto" : "Tirar Selfie ou Escolher Foto"}</span>
                              <input type="file" accept="image/*" className="hidden" onChange={handlePhotoSelect} />
                            </label>
                          </div>
                        </div>
                      </div>

                      {/* NOME E WHATSAPP */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                            1. Qual é o seu Nome Completo? <span className="text-red-600">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Ex: Lucas Silva Santos"
                            value={candForm.name}
                            onChange={(e) => setCandForm({ ...candForm, name: e.target.value })}
                            className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:border-[#0647F7] focus:bg-white focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                            2. Qual é o seu WhatsApp? <span className="text-red-600">*</span>
                          </label>
                          <input
                            type="tel"
                            required
                            placeholder="(98) 98456-7890"
                            value={candForm.phone}
                            onChange={(e) => setCandForm({ ...candForm, phone: formatPhoneBr(e.target.value) })}
                            className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:border-[#0647F7] focus:bg-white focus:outline-none"
                          />
                          <p className="text-[11px] text-slate-500 mt-1">
                            É por esse número que as empresas de Carutapera vão chamar você!
                          </p>
                        </div>
                      </div>

                      {/* BAIRRO EM CARUTAPERA EM 1 CLIQUE */}
                      <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="block text-xs font-extrabold text-slate-800">
                            3. Em qual Bairro de Carutapera você mora? (Toque no seu bairro):
                          </label>
                          <span className="text-[11px] font-bold text-[#0647F7] bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
                            📍 Bairros Oficiais de Carutapera - MA
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {CARUTAPERA_NEIGHBORHOODS.map((nb) => {
                            const active = candForm.neighborhood.toLowerCase() === nb.toLowerCase();
                            return (
                              <button
                                key={nb}
                                type="button"
                                onClick={() => setCandForm({ ...candForm, neighborhood: nb })}
                                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                                  active
                                    ? "bg-[#0647F7] text-white border-slate-900 shadow-xs"
                                    : "bg-white hover:bg-blue-50 text-slate-700 border-slate-300"
                                }`}
                              >
                                {active ? `📍 ${nb}` : nb}
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => {
                              setCandForm({ ...candForm, neighborhood: "" });
                              const el = document.getElementById("custom-neighborhood-input");
                              if (el) el.focus();
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer border border-dashed ${
                              candForm.neighborhood &&
                              !CARUTAPERA_NEIGHBORHOODS.some(
                                (n) => n.toLowerCase() === candForm.neighborhood.toLowerCase()
                              )
                                ? "bg-amber-400 text-slate-950 border-slate-900"
                                : "bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-400"
                            }`}
                          >
                            ✍️ Outro Bairro / Povoado...
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              Bairro selecionado (ou digite o nome se for outro):
                            </label>
                            <input
                              id="custom-neighborhood-input"
                              type="text"
                              value={candForm.neighborhood}
                              onChange={(e) => setCandForm({ ...candForm, neighborhood: e.target.value })}
                              placeholder="Ex: Centro, Vila Dourado, Santa Rita, Elísio..."
                              className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold focus:border-[#0647F7] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              Nome da Rua, Travessa ou Ponto de Referência (Opcional):
                            </label>
                            <input
                              type="text"
                              value={candForm.street}
                              onChange={(e) => setCandForm({ ...candForm, street: e.target.value })}
                              placeholder="Ex: Rua São Benedito, nº 120 (Próximo à Praça)"
                              className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs focus:border-[#0647F7] focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      {/* DATA DE NASCIMENTO, ESTADO CIVIL E CNH SIMPLIFICADOS */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block text-xs font-extrabold text-slate-800">
                              Data de Nascimento
                            </label>
                            {candForm.birth_date && calculateAge(candForm.birth_date) !== null && (
                              <span className="text-[11px] font-black text-blue-800 bg-blue-100 px-2 py-0.5 rounded-full">
                                🎂 {calculateAge(candForm.birth_date)} anos
                              </span>
                            )}
                          </div>
                          <input
                            type="date"
                            value={candForm.birth_date}
                            onChange={(e) => setCandForm({ ...candForm, birth_date: e.target.value })}
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:border-[#0647F7] focus:bg-white focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-extrabold text-slate-800 mb-1">
                            Estado Civil
                          </label>
                          <div className="grid grid-cols-2 gap-1.5">
                            {["Solteiro(a)", "Casado(a)", "União Estável"].map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setCandForm({ ...candForm, marital_status: st })}
                                className={`py-2 px-2 rounded-xl text-[11px] font-bold border cursor-pointer transition-all ${
                                  candForm.marital_status === st
                                    ? "bg-slate-900 text-white border-slate-900"
                                    : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100"
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-extrabold text-slate-800 mb-1">
                            Tem Carteira de Motorista (CNH)?
                          </label>
                          <div className="grid grid-cols-2 gap-1.5">
                            {[
                              { val: "Nao possui", label: "Não tenho" },
                              { val: "Categoria A (Moto)", label: "Moto (A)" },
                              { val: "Categoria B (Carro)", label: "Carro (B)" },
                              { val: "Categoria AB (Carro e Moto)", label: "Carro e Moto" },
                            ].map((c) => (
                              <button
                                key={c.val}
                                type="button"
                                onClick={() => setCandForm({ ...candForm, cnh: c.val })}
                                className={`py-2 px-2 rounded-xl text-[11px] font-bold border cursor-pointer transition-all ${
                                  candForm.cnh === c.val
                                    ? "bg-slate-900 text-white border-slate-900"
                                    : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100"
                                }`}
                              >
                                {c.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* E-MAIL E SENHA DE ACESSO (OU GOOGLE) */}
                      <div className="bg-amber-50/70 border-2 border-amber-200 rounded-2xl p-4 sm:p-5 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <h4 className="text-xs sm:text-sm font-black text-slate-900">
                              🔑 E-mail e Senha para Entrar no Seu Currículo
                            </h4>
                            <p className="text-[11px] text-slate-600">
                              Crie um e-mail e senha para editar seu currículo ou baixar o PDF quando quiser (ou conecte o Google).
                            </p>
                          </div>
                          {firebaseUser ? (
                            <span className="px-3 py-1.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-[11px] font-black shrink-0">
                              ✓ Conta conectada: {firebaseUser.email}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={handleGoogleSignIn}
                              disabled={signingIn}
                              className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-900 border-2 border-slate-900 rounded-xl text-xs font-extrabold cursor-pointer shrink-0"
                            >
                              {signingIn ? "Conectando..." : "Ou Conectar Google"}
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-xs font-extrabold text-slate-800 mb-1">
                              Seu E-mail de Acesso <span className="text-red-600">*</span>
                            </label>
                            <input
                              type="email"
                              required
                              placeholder="seunome@gmail.com"
                              value={candForm.email}
                              onBlur={() => handleCheckEmailDuplicate(candForm.email)}
                              onChange={(e) => {
                                setCandForm({ ...candForm, email: e.target.value });
                                if (emailDuplicateWarning) setEmailDuplicateWarning(null);
                              }}
                              className={`w-full px-4 py-2.5 bg-white border-2 rounded-xl text-sm font-bold focus:outline-none ${
                                emailDuplicateWarning
                                  ? "border-amber-500 ring-2 ring-amber-200"
                                  : "border-slate-300 focus:border-[#0647F7]"
                              }`}
                            />
                            {emailCheckLoading && (
                              <p className="text-[10px] text-blue-600 mt-1">Verificando e-mail...</p>
                            )}
                            {emailDuplicateWarning && (
                              <div className="mt-2 p-3 bg-white border border-amber-400 rounded-xl text-amber-900 text-xs space-y-2">
                                <p className="font-bold leading-tight">
                                  Este e-mail já está cadastrado. Entre na sua conta. Se esqueceu a senha, clique em “Redefinir senha” para criar uma nova.
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLoginEmail(candForm.email.trim());
                                      setLoginError("");
                                      setLoginModalOpen(true);
                                    }}
                                    className="px-3 py-1.5 bg-[#0647F7] hover:bg-blue-700 text-white font-extrabold text-[11px] rounded-lg cursor-pointer juv-interactive"
                                  >
                                    Entrar
                                  </button>
                                  <button
                                    type="button"
                                    disabled={candResetSending}
                                    onClick={async () => {
                                      const targetEmail = candForm.email.toLowerCase().trim();
                                      if (!targetEmail || !targetEmail.includes("@")) return;
                                      setCandResetSending(true);
                                      setCandResetSentMsg("");
                                      try {
                                        await sendResetPasswordEmail(targetEmail);
                                        setCandResetSentMsg(`Enviamos um link para redefinir sua senha para ${targetEmail}.`);
                                        showToast("Link de redefinição de senha enviado!");
                                      } catch (err: any) {
                                        showToast(toFriendlyUiError(err, "login"));
                                      } finally {
                                        setCandResetSending(false);
                                      }
                                    }}
                                    className="px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-slate-900 font-extrabold text-[11px] rounded-lg border border-amber-400 cursor-pointer disabled:opacity-50 juv-interactive"
                                  >
                                    {candResetSending ? "Enviando..." : "Redefinir senha"}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>

                          {!firebaseUser && (
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="block text-xs font-extrabold text-slate-800">
                                  Crie uma Senha (mín. 6 dígitos) <span className="text-red-600">*</span>
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const randomDigits = Math.floor(1000 + Math.random() * 9000);
                                    setCandPassword(`jovem${randomDigits}`);
                                    setShowCandPassword(true);
                                  }}
                                  className="text-[10px] font-extrabold text-[#0647F7] hover:underline cursor-pointer"
                                >
                                  Gerar senha fácil
                                </button>
                              </div>
                              <div className="relative">
                                <input
                                  type={showCandPassword ? "text" : "password"}
                                  required={!firebaseUser}
                                  minLength={6}
                                  placeholder="Mínimo 6 caracteres"
                                  value={candPassword}
                                  onChange={(e) => setCandPassword(e.target.value)}
                                  className="w-full px-4 py-2.5 pr-10 bg-white border-2 border-slate-300 focus:border-[#0647F7] rounded-xl text-sm font-bold focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowCandPassword((prev) => !prev)}
                                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                                  title={showCandPassword ? "Ocultar senha" : "Mostrar senha"}
                                >
                                  {showCandPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                              </div>
                              <p className="text-[10px] text-slate-500 mt-1">
                                Anote seu e-mail e senha para atualizar seu currículo depois.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      {!showAllRegSteps && (
                        <div className="flex justify-end pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (!candForm.name.trim()) {
                                setCandidateError("Digite seu Nome Completo antes de ir para o próximo passo.");
                                return;
                              }
                              if (!candForm.phone.trim()) {
                                setCandidateError("Digite seu número de WhatsApp antes de continuar.");
                                return;
                              }
                              if (!candForm.email.trim() || !candForm.email.includes("@")) {
                                setCandidateError("Digite seu E-mail (ex: nome@gmail.com) para continuar.");
                                return;
                              }
                              if (!firebaseUser && candPassword.trim().length < 6) {
                                setCandidateError("Crie uma Senha com pelo menos 6 caracteres (ou clique em 'Ou Conectar Google') antes de continuar.");
                                return;
                              }
                              setCandidateError("");
                              setRegStep(2);
                              window.scrollTo({ top: 120, behavior: "smooth" });
                            }}
                            className="w-full sm:w-auto px-8 py-4 bg-[#0647F7] hover:bg-blue-700 text-white font-display font-extrabold text-sm uppercase tracking-wider rounded-2xl border-2 border-slate-900 sticker-shadow transition-transform hover:-translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span>Continuar para o Passo 2: O Que Você Procura</span>
                            <span>→</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* =================================================================
                      PASSO 2: O QUE VOCÊ PROCURA (1 TOQUE!)
                     ================================================================= */}
                  {(showAllRegSteps || regStep === 2) && (
                    <div className="space-y-6 animate-fadeIn">
                      <div className="flex items-center justify-between border-b-2 border-slate-100 pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-xl bg-[#FF3B1D] text-white font-display font-extrabold text-sm flex items-center justify-center">
                            2
                          </span>
                          <div>
                            <h3 className="font-display font-extrabold text-base sm:text-lg text-slate-900 uppercase">
                              Em Que Você Quer Trabalhar?
                            </h3>
                            <p className="text-xs text-slate-500">
                              Toque nas opções abaixo. O sistema monta seu objetivo profissional sozinho!
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* PERGUNTA 1: 1º EMPREGO OU JÁ TRABALHOU? */}
                      <div className="space-y-2.5">
                        <label className="block text-xs font-extrabold text-slate-800">
                          1. Você já trabalhou antes ou está buscando o 1º Emprego?
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              setCandForm((prev) => ({
                                ...prev,
                                experienceChoice: "primeiro_emprego",
                                hasExperience: false,
                                seniority: "primeiro_emprego",
                              }))
                            }
                            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
                              candForm.experienceChoice === "primeiro_emprego"
                                ? "bg-[#FFD21A] border-slate-900 sticker-shadow-sm text-slate-900"
                                : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            <span className="text-2xl">🌟</span>
                            <div>
                              <span className="font-display font-extrabold text-sm uppercase block">
                                Busco Meu 1º Emprego / Jovem Aprendiz
                              </span>
                              <span className="text-xs font-medium opacity-90 block mt-0.5">
                                Ainda não tenho experiência formal, mas aprendo rápido e tenho muita vontade de trabalhar!
                              </span>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setCandForm((prev) => ({
                                ...prev,
                                experienceChoice: "experiente",
                                hasExperience: true,
                                seniority: "experiente",
                              }))
                            }
                            className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-3 ${
                              candForm.experienceChoice === "experiente"
                                ? "bg-[#0647F7] border-slate-900 sticker-shadow-sm text-white"
                                : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            <span className="text-2xl">💼</span>
                            <div>
                              <span className="font-display font-extrabold text-sm uppercase block">
                                Já Trabalhei Antes (Tenho Experiência)
                              </span>
                              <span
                                className={`text-xs font-medium block mt-0.5 ${
                                  candForm.experienceChoice === "experiente" ? "text-blue-100" : "text-slate-500"
                                }`}
                              >
                                Já trabalhei em loja, comércio, vendas, atendimento, lanchonete ou serviços.
                              </span>
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* PERGUNTA 2: QUAL ÁREA VOCÊ PREFERE? */}
                      <div className="space-y-2.5">
                        <label className="block text-xs font-extrabold text-slate-800">
                          2. Qual área você mais gosta? (Toque para escolher):
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {EASY_AREAS.map((ar) => {
                            const selected = candForm.area === ar.id;
                            return (
                              <button
                                key={ar.id}
                                type="button"
                                onClick={() => {
                                  setCandForm((prev) => ({
                                    ...prev,
                                    area: ar.id,
                                    title: ar.defaultRole,
                                  }));
                                }}
                                className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                                  selected
                                    ? "bg-[#0647F7] text-white border-slate-900 shadow-xs"
                                    : "bg-white hover:bg-blue-50/60 text-slate-800 border-slate-200"
                                }`}
                              >
                                <span className="text-xl shrink-0">{ar.emoji}</span>
                                <div className="min-w-0">
                                  <span className="font-extrabold text-xs block truncate">{ar.label}</span>
                                  <span
                                    className={`text-[10px] block truncate ${
                                      selected ? "text-[#FFD21A] font-bold" : "text-slate-400"
                                    }`}
                                  >
                                    {ar.defaultRole}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* PERGUNTA 3: VAGA / CARGO DESEJADO */}
                      <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-3">
                        <label className="block text-xs font-extrabold text-slate-800">
                          3. Qual função ou cargo você quer colocar no topo do currículo? (Toque em um botão ou digite):
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {JOB_TITLE_SUGGESTIONS.map((tj) => {
                            const active = candForm.title.toLowerCase() === tj.toLowerCase();
                            return (
                              <button
                                key={tj}
                                type="button"
                                onClick={() => setCandForm({ ...candForm, title: tj })}
                                className={`text-xs font-bold px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                                  active
                                    ? "bg-slate-900 text-[#FFD21A] border-slate-900"
                                    : "bg-white hover:bg-blue-50 text-slate-700 border-slate-300"
                                }`}
                              >
                                {active ? `✓ ${tj}` : `+ ${tj}`}
                              </button>
                            );
                          })}
                        </div>

                        <input
                          type="text"
                          required
                          placeholder="Ex: Jovem Aprendiz, Atendente de Farmácia, Vendedor(a)"
                          value={candForm.title}
                          onChange={(e) => setCandForm({ ...candForm, title: e.target.value })}
                          className="w-full px-4 py-2.5 bg-white border-2 border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:border-[#0647F7] focus:outline-none"
                        />
                      </div>

                      {/* PERGUNTA 4: QUAL HORÁRIO VOCÊ PODE TRABALHAR? */}
                      <div className="space-y-2">
                        <label className="block text-xs font-extrabold text-slate-800">
                          4. Qual horário você tem disponível para trabalhar?
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                          {[
                            { val: "Horário Comercial", label: "🕘 Dia Todo (Comercial)" },
                            { val: "Manhã", label: "☀️ Só Manhã" },
                            { val: "Tarde", label: "🌤️ Só Tarde" },
                            { val: "Noite", label: "🌙 Só Noite" },
                            { val: "Qualquer Turno", label: "✅ Qualquer Horário" },
                          ].map((sh) => (
                            <button
                              key={sh.val}
                              type="button"
                              onClick={() => setCandForm({ ...candForm, shift_preference: sh.val })}
                              className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                                candForm.shift_preference === sh.val
                                  ? "bg-emerald-600 text-white border-slate-900 shadow-xs"
                                  : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300"
                              }`}
                            >
                              {sh.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* PERGUNTA 5: TEXTO DE APRESENTAÇÃO PRONTO EM 1 CLIQUE */}
                      <div className="bg-blue-50/60 border border-blue-200 rounded-2xl p-4 sm:p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <label className="block text-xs font-extrabold text-slate-900">
                              5. Frase de Apresentação para o Currículo (Escolha uma opção pronta em 1 clique!):
                            </label>
                            <p className="text-[11px] text-slate-600">
                              Não sabe o que escrever? Toque em um dos botões abaixo e nós preenchemos para você!
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleSuggestBio}
                            className="px-3 py-1.5 bg-[#0647F7] hover:bg-blue-700 text-white text-xs font-extrabold rounded-xl cursor-pointer flex items-center gap-1"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-[#FFD21A]" />
                            <span>Gerar Frase Automática</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {[
                            {
                              label: "✨ Opção 1: Jovem Dedicado e Pontual",
                              text: `Jovem pontual, dedicado(a) e responsável em busca de oportunidade como ${candForm.title || "a vaga desejada"}. Tenho facilidade para aprender novas funções rapidamente e muita vontade de somar com a empresa.`,
                            },
                            {
                              label: "😊 Opção 2: Ótimo Atendimento ao Público",
                              text: `Perfil comunicativo, educado e prestativo para atuar como ${candForm.title || "a vaga desejada"}. Gosto de lidar com o público, trabalhar em equipe e manter o ambiente sempre organizado.`,
                            },
                            {
                              label: "🚀 Opção 3: Proativo e Pronto para Começar",
                              text: `Disponibilidade imediata para atuar como ${candForm.title || "a vaga desejada"}${candForm.area ? ` na área de ${candForm.area}` : ""}. Comprometimento com horários, agilidade nas tarefas diárias e foco no crescimento da empresa.`,
                            },
                          ].map((tpl, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => {
                                setCandForm({ ...candForm, bio: tpl.text });
                                showToast("Frase adicionada ao seu currículo!");
                              }}
                              className="p-2.5 bg-white hover:bg-[#FFD21A]/30 border border-blue-200 rounded-xl text-left text-[11px] font-bold text-slate-800 cursor-pointer transition-colors"
                            >
                              <span className="text-[#0647F7] block mb-0.5">{tpl.label}</span>
                              <span className="text-slate-500 font-normal line-clamp-2">{tpl.text}</span>
                            </button>
                          ))}
                        </div>

                        <textarea
                          rows={2}
                          value={candForm.bio}
                          onChange={(e) => setCandForm({ ...candForm, bio: e.target.value })}
                          placeholder="Se você deixar em branco, o sistema cria uma apresentação profissional automática para você na hora de gerar o PDF!"
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800 focus:border-[#0647F7] focus:outline-none"
                        />
                      </div>

                      {!showAllRegSteps && (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRegStep(1);
                              window.scrollTo({ top: 120, behavior: "smooth" });
                            }}
                            className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                          >
                            ← Voltar ao Passo 1
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setCandidateError("");
                              setRegStep(3);
                              window.scrollTo({ top: 120, behavior: "smooth" });
                            }}
                            className="px-8 py-4 bg-[#0647F7] hover:bg-blue-700 text-white font-display font-extrabold text-sm uppercase tracking-wider rounded-2xl border-2 border-slate-900 sticker-shadow transition-transform hover:-translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span>Último Passo: Estudos e Baixar PDF</span>
                            <span>→</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* =================================================================
                      PASSO 3: ESTUDOS, QUALIDADES E CONCLUIR
                     ================================================================= */}
                  {(showAllRegSteps || regStep === 3) && (
                    <div className="space-y-6 animate-fadeIn">
                      <div className="flex items-center justify-between border-b-2 border-slate-100 pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-xl bg-emerald-600 text-white font-display font-extrabold text-sm flex items-center justify-center">
                            3
                          </span>
                          <div>
                            <h3 className="font-display font-extrabold text-base sm:text-lg text-slate-900 uppercase">
                              Seus Estudos, Qualidades & Emitir PDF
                            </h3>
                            <p className="text-xs text-slate-500">
                              Marque sua escolaridade e suas melhores qualidades para finalizar seu currículo!
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* 1. ESCOLARIDADE EM 1 TOQUE */}
                      <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-4">
                        <label className="block text-xs font-extrabold text-slate-800">
                          1. Qual é a sua Escolaridade atual? (Toque na opção certa):
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {EASY_EDUCATION_LEVELS.map((edLvl) => {
                            const currentEdu = candForm.education[0] || {
                              institution: "",
                              degree: "",
                              period: "",
                            };
                            const active = currentEdu.degree === edLvl.degree;
                            return (
                              <button
                                key={edLvl.degree}
                                type="button"
                                onClick={() => {
                                  const updated = [...candForm.education];
                                  updated[0] = {
                                    ...currentEdu,
                                    degree: edLvl.degree,
                                    period: edLvl.period,
                                  };
                                  setCandForm({ ...candForm, education: updated });
                                }}
                                className={`p-3 rounded-xl border-2 text-left text-xs font-extrabold cursor-pointer transition-all ${
                                  active
                                    ? "bg-[#0647F7] text-white border-slate-900 shadow-xs"
                                    : "bg-white hover:bg-blue-50 text-slate-800 border-slate-300"
                                }`}
                              >
                                {edLvl.label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Escolha rápida da Escola em Carutapera */}
                        <div className="space-y-2 pt-1">
                          <label className="block text-[11px] font-bold text-slate-700">
                            Em qual escola ou instituição você estuda ou estudou? (Toque ou digite):
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {CARUTAPERA_SCHOOLS.map((sch) => {
                              const currentEdu = candForm.education[0] || {
                                institution: "",
                                degree: "",
                                period: "",
                              };
                              const active = currentEdu.institution === sch;
                              return (
                                <button
                                  key={sch}
                                  type="button"
                                  onClick={() => {
                                    const updated = [...candForm.education];
                                    updated[0] = { ...currentEdu, institution: sch };
                                    setCandForm({ ...candForm, education: updated });
                                  }}
                                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-all ${
                                    active
                                      ? "bg-slate-900 text-[#FFD21A] border-slate-900"
                                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                                  }`}
                                >
                                  {active ? `🏫 ${sch}` : sch}
                                </button>
                              );
                            })}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                            <input
                              type="text"
                              value={candForm.education[0]?.institution || ""}
                              onChange={(e) => {
                                const updated = [...candForm.education];
                                updated[0] = {
                                  ...(updated[0] || { degree: "", period: "" }),
                                  institution: e.target.value,
                                };
                                setCandForm({ ...candForm, education: updated });
                              }}
                              placeholder="Nome da sua Escola ou Faculdade"
                              className="px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold"
                            />
                            <input
                              type="text"
                              value={candForm.education[0]?.period || ""}
                              onChange={(e) => {
                                const updated = [...candForm.education];
                                updated[0] = {
                                  ...(updated[0] || { degree: "", institution: "" }),
                                  period: e.target.value,
                                };
                                setCandForm({ ...candForm, education: updated });
                              }}
                              placeholder="Ano ou situação (Ex: Concluído em 2025 ou Cursando)"
                              className="px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                            />
                          </div>
                        </div>
                      </div>

                      {/* 2. SUAS QUALIDADES E PONTOS FORTES (EM 1 CLIQUE) */}
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-extrabold text-slate-800">
                            2. Quais são suas principais qualidades? (Toque nas que combinam com você):
                          </label>
                          <p className="text-[11px] text-slate-500">
                            As selecionadas em azul vão aparecer na seção de Competências do seu currículo!
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {COMMON_SKILLS.map((sk) => {
                            const selected = candForm.skillsList.includes(sk);
                            return (
                              <button
                                key={sk}
                                type="button"
                                onClick={() => toggleSkill(sk)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                                  selected
                                    ? "bg-[#0647F7] text-white border-slate-900 shadow-xs"
                                    : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100"
                                }`}
                              >
                                {selected ? `✓ ${sk}` : `+ ${sk}`}
                              </button>
                            );
                          })}
                        </div>

                        {/* Add custom skill input */}
                        <div className="flex gap-2 max-w-md pt-1">
                          <input
                            type="text"
                            placeholder="Quer digitar outra qualidade? Escreva aqui..."
                            value={candForm.newSkillInput}
                            onChange={(e) => setCandForm({ ...candForm, newSkillInput: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleAddCustomSkill();
                              }
                            }}
                            className="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs flex-1 focus:bg-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleAddCustomSkill}
                            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer"
                          >
                            + Incluir
                          </button>
                        </div>
                      </div>

                      {/* 3. EXPERIÊNCIA PROFISSIONAL (SÓ APARECE SE MARCOU QUE JÁ TRABALHOU, OU SE QUISER ATIVAR) */}
                      {candForm.hasExperience && (
                        <div className="bg-blue-50/50 p-4 sm:p-5 rounded-2xl border border-blue-200 space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-extrabold text-slate-900 uppercase">
                              💼 Onde você já trabalhou?
                            </h4>
                            <button
                              type="button"
                              onClick={() =>
                                setCandForm({
                                  ...candForm,
                                  experiences: [
                                    ...candForm.experiences,
                                    { company: "", role: "", period: "", description: "" },
                                  ],
                                })
                              }
                              className="text-[11px] font-extrabold text-[#0647F7] hover:underline cursor-pointer"
                            >
                              + Adicionar Outro Trabalho
                            </button>
                          </div>

                          {candForm.experiences.map((exp, idx) => (
                            <div key={idx} className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2.5 relative">
                              {candForm.experiences.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCandForm({
                                      ...candForm,
                                      experiences: candForm.experiences.filter((_, i) => i !== idx),
                                    })
                                  }
                                  className="absolute top-2 right-2 text-slate-400 hover:text-red-600 cursor-pointer"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <input
                                  type="text"
                                  value={exp.company}
                                  onChange={(e) => {
                                    const newEx = [...candForm.experiences];
                                    newEx[idx].company = e.target.value;
                                    setCandForm({ ...candForm, experiences: newEx });
                                  }}
                                  placeholder="Nome da Loja / Empresa / Local"
                                  className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                                />
                                <input
                                  type="text"
                                  value={exp.role}
                                  onChange={(e) => {
                                    const newEx = [...candForm.experiences];
                                    newEx[idx].role = e.target.value;
                                    setCandForm({ ...candForm, experiences: newEx });
                                  }}
                                  placeholder="Sua função (Ex: Atendente, Caixa)"
                                  className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                                />
                                <input
                                  type="text"
                                  value={exp.period}
                                  onChange={(e) => {
                                    const newEx = [...candForm.experiences];
                                    newEx[idx].period = e.target.value;
                                    setCandForm({ ...candForm, experiences: newEx });
                                  }}
                                  placeholder="Quanto tempo? (Ex: 1 ano / 2024)"
                                  className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                                />
                              </div>
                              <input
                                type="text"
                                value={exp.description}
                                onChange={(e) => {
                                  const newEx = [...candForm.experiences];
                                  newEx[idx].description = e.target.value;
                                  setCandForm({ ...candForm, experiences: newEx });
                                }}
                                placeholder="O que você fazia lá? (Ex: Atendimento aos clientes, vendas e organização)"
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      {/* 4. CURSOS EXTRAS / ANEXO PDF (OPCIONAL E ESCONDIDO POR PADRÃO PARA NÃO COMPLICAR) */}
                      <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/60">
                        <button
                          type="button"
                          onClick={() => setShowExtraCourses(!showExtraCourses)}
                          className="w-full flex items-center justify-between text-xs font-extrabold text-slate-700 hover:text-[#0647F7] cursor-pointer"
                        >
                          <span>
                            {showExtraCourses ? "▼" : "▶"} Tem cursos extras (Informática, Atendimento) ou quer anexar um PDF? (Opcional)
                          </span>
                          <span className="text-[11px] font-bold text-[#0647F7]">
                            {showExtraCourses ? "Ocultar" : "Clique se quiser adicionar"}
                          </span>
                        </button>

                        {showExtraCourses && (
                          <div className="pt-4 mt-3 border-t border-slate-200 space-y-4 animate-fadeIn">
                            <div>
                              <span className="text-[11px] font-bold text-slate-600 block mb-1.5">
                                Toque para adicionar um curso que você já fez:
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {POPULAR_COURSES.map((pc, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => handleAddPopularCourse(pc)}
                                    className="text-[11px] font-bold px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 rounded-lg cursor-pointer"
                                  >
                                    + {pc.name}
                                  </button>
                                ))}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCandForm({
                                      ...candForm,
                                      courses: [...candForm.courses, { name: "", institution: "", hours: "" }],
                                    })
                                  }
                                  className="text-[11px] font-bold px-2.5 py-1.5 bg-blue-50 text-[#0647F7] border border-blue-200 rounded-lg cursor-pointer"
                                >
                                  + Digitar outro curso
                                </button>
                              </div>
                            </div>

                            {candForm.courses.map((crs, idx) => (
                              <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-white p-3 rounded-xl border border-slate-200 relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCandForm({
                                      ...candForm,
                                      courses: candForm.courses.filter((_, i) => i !== idx),
                                    })
                                  }
                                  className="absolute top-1.5 right-2 text-slate-400 hover:text-red-600 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                                <input
                                  type="text"
                                  value={crs.name}
                                  onChange={(e) => {
                                    const newCr = [...candForm.courses];
                                    newCr[idx].name = e.target.value;
                                    setCandForm({ ...candForm, courses: newCr });
                                  }}
                                  placeholder="Nome do Curso"
                                  className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                                />
                                <input
                                  type="text"
                                  value={crs.institution}
                                  onChange={(e) => {
                                    const newCr = [...candForm.courses];
                                    newCr[idx].institution = e.target.value;
                                    setCandForm({ ...candForm, courses: newCr });
                                  }}
                                  placeholder="Onde fez o curso"
                                  className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                                />
                                <input
                                  type="text"
                                  value={crs.hours}
                                  onChange={(e) => {
                                    const newCr = [...candForm.courses];
                                    newCr[idx].hours = e.target.value;
                                    setCandForm({ ...candForm, courses: newCr });
                                  }}
                                  placeholder="Carga horária (Ex: 40h)"
                                  className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                                />
                              </div>
                            ))}

                            <div className="pt-2 flex flex-wrap items-center gap-3">
                              <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-700 cursor-pointer">
                                <FileText className="w-4 h-4 text-rose-600" />
                                <span>{resumePdfFile ? "Trocar Certificado PDF" : "Anexar Certificado em PDF (Opcional)"}</span>
                                <input
                                  type="file"
                                  accept="application/pdf,.pdf"
                                  className="hidden"
                                  onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                      setResumePdfFile(e.target.files[0]);
                                      showToast(`PDF anexo: ${e.target.files[0].name}`);
                                    }
                                  }}
                                />
                              </label>
                              {resumePdfFile && (
                                <span className="text-xs font-bold text-emerald-700">
                                  ✓ {resumePdfFile.name}
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* RESUMO DO CURRÍCULO ANTES DE GERAR O PDF */}
                      <div className="bg-gradient-to-r from-emerald-50 to-blue-50 border-2 border-slate-900 rounded-2xl p-4 sm:p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black uppercase text-emerald-800 bg-emerald-200/80 px-2.5 py-0.5 rounded-md">
                            ✓ Prévia Rápida do Seu Currículo
                          </span>
                          <span className="text-[11px] font-bold text-slate-500">Folha Oficial A4</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">Candidato(a)</span>
                            <span className="font-extrabold text-slate-900">{candForm.name || "Não informado"}</span>
                            <span className="block text-[11px] text-slate-600">{candForm.phone || "-"} · {candForm.neighborhood || "-"}</span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">Vaga / Área</span>
                            <span className="font-extrabold text-[#0647F7]">{candForm.title || "Não informado"}</span>
                            <span className="block text-[11px] text-slate-600">{candForm.area || "-"} · {candForm.shift_preference || "-"}</span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">Escolaridade & Qualidades</span>
                            <span className="font-extrabold text-slate-900">{candForm.education[0]?.degree || "Não informada"}</span>
                            <span className="block text-[11px] text-emerald-700 font-bold">
                              {candForm.skillsList.length} qualidades selecionadas
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* BOTÕES FINAIS DE ENVIO E DOWNLOAD */}
                      <div className="pt-2 space-y-3">
                        <div className="flex flex-col sm:flex-row items-center gap-3">
                          {!showAllRegSteps && (
                            <button
                              type="button"
                              onClick={() => {
                                setRegStep(2);
                                window.scrollTo({ top: 120, behavior: "smooth" });
                              }}
                              className="w-full sm:w-auto px-5 py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-2xl cursor-pointer"
                            >
                              ← Voltar
                            </button>
                          )}

                          <button
                            type="submit"
                            disabled={submittingCandidate}
                            className="flex-1 w-full py-4 px-6 bg-[#166534] hover:bg-green-800 text-white font-display font-extrabold text-sm sm:text-base uppercase tracking-wide rounded-2xl border-2 border-slate-900 sticker-shadow transition-transform hover:-translate-y-0.5 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
                          >
                            <Download className="w-5 h-5 text-[#FFD21A] shrink-0" />
                            <span>
                              {submittingCandidate
                                ? "Salvando e Gerando Seu PDF..."
                                : "Pronto! Salvar e Baixar Meu Currículo em PDF"}
                            </span>
                          </button>
                        </div>
                        <p className="text-center text-[11px] text-slate-500">
                          Ao tocar no botão verde, seu currículo entra na hora no <strong>Banco Municipal de Talentos</strong> e o arquivo <strong>PDF Oficial A4</strong> baixa automaticamente no seu celular ou computador!
                        </p>
                      </div>
                    </div>
                  )}
                </form>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: BANCO DE TALENTOS DINÂMICO E OTIMIZADO (EMPRESAS CREDENCIADAS E ADMIN SEJUVIR) */}
        {tab === "talentos" && !isCandidate && (
          <div className="py-10 max-w-7xl mx-auto px-4 space-y-6">
            {isRecruiter || isSejuvirAdmin ? (
              <div className="space-y-6">
                {/* Header Card + Live Sync Controls */}
                <div className="bg-white p-6 sm:p-8 rounded-3xl border-2 border-slate-900 sticker-shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
                  <div className="flex items-start gap-4">
                    <JuvrriculoMarkSvg className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 mt-1" variant="blue-circle" />
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-black uppercase text-emerald-900 bg-emerald-100 border border-emerald-400 px-3 py-1 rounded-full">
                          {isSejuvirAdmin ? "🏛️ Administração Municipal SEJUVIR" : `🏢 Empresa Credenciada: ${currentUser?.name}`}
                        </span>
                        <span className="text-[11px] font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full">
                          ⚡ Sincronizado em Tempo Real {lastTalentSyncTime ? `(${lastTalentSyncTime})` : ""}
                        </span>
                      </div>
                      <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                        BANCO MUNICIPAL DE TALENTOS
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600">
                        Consulte os currículos dos jovens de Carutapera com filtragem instantânea, baixe o PDF oficial A4 e chame direto no WhatsApp.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        loadCandidates();
                        showToast("Banco de Talentos sincronizado com sucesso!");
                      }}
                      disabled={loadingCandidates}
                      className="px-4 py-2.5 bg-[#FFD21A] hover:bg-amber-400 text-slate-900 font-display font-extrabold text-xs uppercase rounded-xl border-2 border-slate-900 sticker-shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer flex items-center gap-2"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{loadingCandidates ? "Sincronizando..." : "Atualizar Talentos"}</span>
                    </button>
                    {isSejuvirAdmin && (
                      <button
                        type="button"
                        onClick={() => setTab("sejuvir")}
                        className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-display font-extrabold text-xs uppercase rounded-xl border-2 border-slate-900 transition-colors cursor-pointer"
                      >
                        Painel Gestor SEJUVIR
                      </button>
                    )}
                  </div>
                </div>

                {/* Live KPI Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white p-4 rounded-2xl border-2 border-slate-900/15 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase text-slate-500 block">Total no Banco</span>
                      <span className="font-display text-2xl font-extrabold text-slate-900">{candidates.length}</span>
                      <span className="text-[11px] text-emerald-700 font-bold block">Jovens cadastrados</span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0647F7] flex items-center justify-center font-black">
                      <User className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border-2 border-slate-900/15 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase text-slate-500 block">Exibidos no Filtro</span>
                      <span className="font-display text-2xl font-extrabold text-[#0647F7]">{filteredCandidates.length}</span>
                      <span className="text-[11px] text-slate-500 font-semibold block">Perfis compatíveis</span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-black">
                      <Filter className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border-2 border-slate-900/15 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase text-slate-500 block">Disponível Imediato</span>
                      <span className="font-display text-2xl font-extrabold text-[#166534]">
                        {candidates.filter((c) => c.availability !== "flexivel").length}
                      </span>
                      <span className="text-[11px] text-emerald-700 font-semibold block">Prontos para início</span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#166534] flex items-center justify-center font-black">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border-2 border-slate-900/15 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase text-slate-500 block">Com Cursos / Foto</span>
                      <span className="font-display text-2xl font-extrabold text-slate-900">
                        {candidates.filter((c) => c.photo_url || (Array.isArray(c.courses) && c.courses.length > 0)).length}
                      </span>
                      <span className="text-[11px] text-blue-700 font-semibold block">Currículos enriquecidos</span>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0647F7] flex items-center justify-center font-black">
                      <Award className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                {/* Quick Area Filter Pills + Multi-Filter Bar */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                  {/* Area Quick Pills */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {[
                      { id: "todos", label: "Todas as Áreas" },
                      { id: "Comércio e Vendas", label: "Comércio & Vendas" },
                      { id: "Administração e Escritório", label: "Administração" },
                      { id: "Saúde e Farmácia", label: "Saúde & Farmácia" },
                      { id: "Alimentação e Gastronomia", label: "Alimentação" },
                      { id: "Logística e Estoque", label: "Logística" },
                      { id: "Tecnologia e Informática", label: "Tecnologia" },
                      { id: "Serviços Gerais e Apoio", label: "Serviços Gerais" },
                    ].map((areaTab) => {
                      const count =
                        areaTab.id === "todos"
                          ? candidates.length
                          : candidates.filter((c) => c.area === areaTab.id).length;
                      const active = candidateAreaFilter === areaTab.id;
                      return (
                        <button
                          key={areaTab.id}
                          type="button"
                          onClick={() => setCandidateAreaFilter(areaTab.id)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all cursor-pointer flex items-center gap-1.5 border ${
                            active
                              ? "bg-[#0647F7] text-white border-slate-900 shadow-xs"
                              : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          <span>{areaTab.label}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                              active ? "bg-[#FFD21A] text-slate-900" : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Multi-Filter Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-2 border-t border-slate-100">
                    {/* Search Input */}
                    <div className="relative sm:col-span-2">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        placeholder="Buscar por nome, cargo, habilidade, curso ou bairro..."
                        value={candidateSearch}
                        onChange={(e) => setCandidateSearch(e.target.value)}
                        className="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:border-[#0647F7] focus:bg-white focus:outline-none"
                      />
                      {candidateSearch && (
                        <button
                          type="button"
                          onClick={() => setCandidateSearch("")}
                          className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {/* Neighborhood Filter */}
                    <select
                      value={candidateNeighborhoodFilter}
                      onChange={(e) => setCandidateNeighborhoodFilter(e.target.value)}
                      className="py-2.5 px-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 focus:border-[#0647F7] focus:outline-none"
                    >
                      <option value="todos">📍 Todos os Bairros</option>
                      {CARUTAPERA_NEIGHBORHOODS.map((nb) => (
                        <option key={nb} value={nb}>
                          {nb}
                        </option>
                      ))}
                    </select>

                    {/* Seniority / Experience Filter */}
                    <select
                      value={candidateSeniorityFilter}
                      onChange={(e) => setCandidateSeniorityFilter(e.target.value)}
                      className="py-2.5 px-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 focus:border-[#0647F7] focus:outline-none"
                    >
                      <option value="todos">🎯 Qualquer Experiência</option>
                      <option value="primeiro_emprego">Primeiro Emprego / Aprendiz</option>
                      <option value="junior">Iniciante / Júnior</option>
                      <option value="estagio">Estágio</option>
                      <option value="experiente">Com Experiência Prévia</option>
                    </select>

                    {/* Shift Filter */}
                    <select
                      value={candidateShiftFilter}
                      onChange={(e) => setCandidateShiftFilter(e.target.value)}
                      className="py-2.5 px-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 focus:border-[#0647F7] focus:outline-none"
                    >
                      <option value="todos">🕒 Qualquer Turno</option>
                      <option value="Comercial">Horário Comercial</option>
                      <option value="Manhã">Turno Manhã</option>
                      <option value="Tarde">Turno Tarde</option>
                      <option value="Noite">Turno Noite</option>
                    </select>

                    {/* Sort By */}
                    <select
                      value={candidateSortBy}
                      onChange={(e) => setCandidateSortBy(e.target.value as any)}
                      className="py-2.5 px-3 bg-blue-50/70 border border-blue-200 rounded-xl text-xs font-extrabold text-[#0647F7] focus:border-[#0647F7] focus:outline-none"
                    >
                      <option value="recent">⚡ Mais Recentes</option>
                      <option value="name">🔤 Ordem Alfabética (A-Z)</option>
                      <option value="photo">📸 Com Foto 3x4 Primeiro</option>
                      <option value="experience">💼 Mais Experientes</option>
                    </select>
                  </div>

                  {/* Active Filter Reset Bar */}
                  {(candidateSearch ||
                    candidateAreaFilter !== "todos" ||
                    candidateNeighborhoodFilter !== "todos" ||
                    candidateSeniorityFilter !== "todos" ||
                    candidateShiftFilter !== "todos") && (
                    <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                      <span>
                        Mostrando <strong>{filteredCandidates.length}</strong> de <strong>{candidates.length}</strong> jovens cadastrados
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCandidateSearch("");
                          setCandidateAreaFilter("todos");
                          setCandidateNeighborhoodFilter("todos");
                          setCandidateSeniorityFilter("todos");
                          setCandidateShiftFilter("todos");
                        }}
                        className="text-xs font-extrabold text-red-600 hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Limpar Todos os Filtros</span>
                      </button>
                    </div>
                  )}
                </div>

                {loadingCandidates && candidates.length === 0 ? (
                  <div className="p-12 text-center text-slate-500 font-bold text-sm">
                    Sincronizando currículos do Banco Municipal de Talentos...
                  </div>
                ) : filteredCandidates.length === 0 ? (
                  <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
                    <p className="font-extrabold text-base text-slate-800">Nenhum currículo encontrado para este filtro</p>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Experimente limpar os filtros de busca ou clique em "Atualizar Talentos" para sincronizar os cadastros mais recentes dos jovens.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCandidateSearch("");
                        setCandidateAreaFilter("todos");
                        setCandidateNeighborhoodFilter("todos");
                        setCandidateSeniorityFilter("todos");
                        setCandidateShiftFilter("todos");
                        loadCandidates();
                      }}
                      className="px-5 py-2.5 bg-[#0647F7] text-white font-extrabold text-xs rounded-xl cursor-pointer"
                    >
                      Mostrar Todos os Currículos
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredCandidates.map((cand) => {
                      const age = cand.birth_date ? calculateAge(cand.birth_date) : null;
                      const expCount = Array.isArray(cand.experiences)
                        ? cand.experiences.filter((x) => x && (x.company || x.role)).length
                        : 0;
                      const courseCount = Array.isArray(cand.courses)
                        ? cand.courses.filter((x) => x && x.name).length
                        : 0;
                      const seniorityLabel =
                        cand.seniority === "primeiro_emprego"
                          ? "1º Emprego / Aprendiz"
                          : cand.seniority === "experiente"
                          ? "Experiente"
                          : cand.seniority === "estagio"
                          ? "Estágio"
                          : "Júnior / Iniciante";

                      return (
                        <div
                          key={cand.id}
                          className="bg-white rounded-3xl border-2 border-slate-900/15 hover:border-[#0647F7] shadow-xs p-6 space-y-4 hover:shadow-md transition-all flex flex-col justify-between"
                        >
                          <div className="space-y-3">
                            {/* Top Row: Photo + Name + Role + Badges */}
                            <div className="flex items-start gap-3.5">
                              <div
                                onClick={() => setSelectedCandidate(cand)}
                                className="w-16 h-20 rounded-2xl bg-blue-50 overflow-hidden flex-shrink-0 border-2 border-slate-900/20 flex items-center justify-center cursor-pointer"
                              >
                                {cand.photo_url ? (
                                  <img src={cand.photo_url} alt={cand.full_name} className="w-full h-full object-cover" />
                                ) : (
                                  <span className="font-display font-extrabold text-lg text-[#0647F7]">
                                    {String(cand.full_name || "J")
                                      .split(" ")
                                      .slice(0, 2)
                                      .map((n) => n[0])
                                      .join("")
                                      .toUpperCase()}
                                  </span>
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-1">
                                  <span className="text-[10px] font-black uppercase text-[#0647F7] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                                    {cand.area || "Geral"}
                                  </span>
                                  <span className="text-[10px] font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-md">
                                    {seniorityLabel}
                                  </span>
                                </div>
                                <h3
                                  onClick={() => setSelectedCandidate(cand)}
                                  className="font-black text-base text-slate-900 mt-1.5 truncate hover:text-[#0647F7] cursor-pointer"
                                >
                                  {cand.full_name}
                                </h3>
                                <p className="text-xs font-extrabold text-[#0647F7] truncate">{cand.title}</p>
                              </div>
                            </div>

                            {/* Metadata Strip: Neighborhood, Age, Shift, CNH */}
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 font-semibold pt-1">
                              <span className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md">
                                <MapPin className="w-3 h-3 text-[#0647F7]" />
                                <span>{cand.neighborhood || "Centro"}</span>
                              </span>
                              {age !== null && (
                                <span className="bg-slate-100 px-2 py-0.5 rounded-md">{age} anos</span>
                              )}
                              <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md">
                                {cand.shift_preference || "Horário Comercial"}
                              </span>
                              {cand.cnh && cand.cnh !== "Nao possui" && (
                                <span className="bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-md font-bold">
                                  CNH: {cand.cnh.replace("Categoria ", "")}
                                </span>
                              )}
                            </div>

                            {/* Bio Snippet */}
                            {cand.bio && (
                              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                                {cand.bio}
                              </p>
                            )}

                            {/* Experience & Courses Summary */}
                            <div className="flex items-center gap-3 text-[11px] font-bold text-slate-500">
                              <span>
                                💼 {expCount > 0 ? `${expCount} experiência(s)` : "Busca 1º Emprego"}
                              </span>
                              <span>•</span>
                              <span>
                                🎓 {courseCount > 0 ? `${courseCount} curso(s)` : "Formação Escolar"}
                              </span>
                            </div>

                            {/* Skills Chips */}
                            {cand.skills && Array.isArray(cand.skills) && (
                              <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {cand.skills
                                  .filter((s: any) => typeof s === "string" && s.trim())
                                  .slice(0, 4)
                                  .map((s: string, idx: number) => (
                                    <span
                                      key={idx}
                                      className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md"
                                    >
                                      {s}
                                    </span>
                                  ))}
                              </div>
                            )}
                          </div>

                          {/* Botões de Ação e Contato para a Empresa e SEJUVIR */}
                          <div className="pt-3 border-t border-slate-100 space-y-2">
                            <div className="grid grid-cols-3 gap-1.5">
                              {/* WhatsApp Direto */}
                              {cand.phone ? (
                                <a
                                  href={`https://wa.me/55${String(cand.phone || "").replace(/\D/g, "")}?text=${encodeURIComponent(
                                    `Olá ${cand.full_name}, sou da ${isSejuvirAdmin ? "SEJUVIR Carutapera" : `empresa ${currentUser?.name || "credenciada"}`} no portal Juvrrículo. Vimos seu currículo e temos interesse em seu perfil profissional!`
                                  )}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="py-2.5 px-2 bg-[#166534] hover:bg-emerald-800 text-white font-extrabold text-[11px] rounded-xl flex items-center justify-center gap-1 transition-all shadow-xs"
                                  title="Conversar no WhatsApp"
                                >
                                  <Phone className="w-3.5 h-3.5" />
                                  <span>WhatsApp</span>
                                </a>
                              ) : (
                                <div className="py-2.5 px-2 bg-slate-100 text-slate-400 text-[11px] font-bold rounded-xl text-center">
                                  Sem Tel
                                </div>
                              )}

                              {/* Email */}
                              {cand.email ? (
                                <a
                                  href={`mailto:${cand.email}?subject=${encodeURIComponent(
                                    "Oportunidade de Trabalho - Juvrrículo SEJUVIR"
                                  )}&body=${encodeURIComponent(
                                    `Olá ${cand.full_name},\n\nVimos seu currículo no portal Juvrrículo (SEJUVIR Carutapera) e gostaríamos de conversar sobre uma oportunidade.`
                                  )}`}
                                  className="py-2.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-[11px] rounded-xl flex items-center justify-center gap-1 transition-all"
                                  title="Enviar E-mail"
                                >
                                  <Mail className="w-3.5 h-3.5 text-[#0647F7]" />
                                  <span>E-mail</span>
                                </a>
                              ) : (
                                <div className="py-2.5 px-2 bg-slate-100 text-slate-400 text-[11px] font-bold rounded-xl text-center">
                                  Sem E-mail
                                </div>
                              )}

                              {/* Baixar PDF com Foto */}
                              <button
                                type="button"
                                onClick={() => handleDownloadPdfClient(cand)}
                                className="py-2.5 px-2 bg-[#0647F7] hover:bg-blue-700 text-white font-extrabold text-[11px] rounded-xl flex items-center justify-center gap-1 transition-all shadow-xs cursor-pointer"
                                title="Baixar Currículo em PDF A4 com Foto"
                              >
                                <Download className="w-3.5 h-3.5 text-[#FFD21A]" />
                                <span>Baixar PDF</span>
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => setSelectedCandidate(cand)}
                              className="w-full py-2 bg-blue-50/70 hover:bg-blue-100 text-[#0647F7] font-extrabold text-xs rounded-xl text-center cursor-pointer transition-colors"
                            >
                              Ver Currículo Completo →
                            </button>

                            {/* Controles Exclusivos do SEJUVIR Admin */}
                            {isSejuvirAdmin && (
                              <div className="grid grid-cols-2 gap-1.5 pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleOpenCredentialsModal(cand)}
                                  className="py-1.5 px-2 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-black rounded-xl border border-amber-300 transition-all flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Key className="w-3 h-3" />
                                  <span>Acesso</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCandidate(cand.id, cand.full_name)}
                                  className="py-1.5 px-2 bg-red-50 hover:bg-red-100 text-red-600 text-[11px] font-black rounded-xl border border-red-200 transition-all flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Excluir</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              /* 3. VISITANTE NÃO LOGADO: PORTAL DE ACESSO COM PROTEÇÃO DE PRIVACIDADE */
              <div className="max-w-4xl mx-auto space-y-8 py-6">
                <div className="text-center space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-100 text-[#0647F7] rounded-full text-xs font-bold">
                    <Shield className="w-3.5 h-3.5" />
                    <span>Ambiente Oficial • Proteção de Dados dos Jovens</span>
                  </div>
                  <h2 className="text-3xl font-black text-slate-900">Banco Municipal de Talentos</h2>
                  <p className="text-sm text-slate-600 max-w-xl mx-auto">
                    Para garantir a privacidade dos jovens de Carutapera, o banco completo com contatos é exclusivo para empresas credenciadas e para a SEJUVIR. Os candidatos têm acesso exclusivo ao seu próprio currículo.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Card 1: Empresas e Administradores */}
                  <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 flex flex-col justify-between space-y-6 hover:shadow-md transition-all">
                    <div className="space-y-4">
                      <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center">
                        <Building2 className="w-6 h-6" />
                      </div>
                      <h3 className="text-xl font-black text-slate-900">Sou Empresa / Recrutador</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Acesse sua conta para consultar os jovens qualificados de Carutapera, baixar os currículos oficiais em PDF e <strong>entrar em contato direto por WhatsApp e E-mail</strong>.
                      </p>
                    </div>

                    <div className="space-y-2 pt-2">
                      <button
                        onClick={() => setLoginModalOpen(true)}
                        className="w-full py-3.5 bg-[#0647F7] hover:bg-blue-700 text-white font-extrabold text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Lock className="w-4 h-4 text-yellow-300" />
                        <span>Entrar na Minha Conta de Empresa</span>
                      </button>
                      <button
                        onClick={() => setTab("empresas")}
                        className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl text-center cursor-pointer transition-colors"
                      >
                        Credenciar Nova Empresa
                      </button>
                    </div>
                  </div>

                  {/* Card 2: Jovens Candidatos */}
                  <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 flex flex-col justify-between space-y-6 hover:shadow-md transition-all">
                    <div className="space-y-4">
                      <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0647F7] flex items-center justify-center">
                        <User className="w-6 h-6" />
                      </div>
                      <h3 className="text-xl font-black text-slate-900">Sou Jovem de Carutapera</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Cadastre gratuitamente seu currículo com foto para ser encontrado pelas empresas da região ou acesse sua conta para visualizar e baixar sua versão oficial em PDF.
                      </p>
                    </div>

                    <div className="space-y-2 pt-2">
                      <button
                        onClick={() => setTab("cadastro")}
                        className="w-full py-3.5 bg-[#FFD21A] hover:bg-amber-400 text-slate-900 font-black text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Cadastrar Meu Currículo com Foto</span>
                      </button>
                      <button
                        onClick={() => setLoginModalOpen(true)}
                        className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl text-center cursor-pointer transition-colors"
                      >
                        Já Sou Cadastrado (Acessar Meu Currículo)
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: ÁREA DA EMPRESA */}
        {tab === "empresas" && (
          <div className="py-10 max-w-2xl mx-auto px-4">
            {isRecruiter ? (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6">
                <div className="flex items-center gap-3 border-b pb-4">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0647F7] flex items-center justify-center">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      Empresa Credenciada Ativa
                    </span>
                    <h2 className="text-xl font-black text-slate-900 mt-1">{currentUser?.name}</h2>
                    <p className="text-xs text-slate-500">{currentUser?.email}</p>
                  </div>
                </div>

                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-2 text-xs">
                  <p className="font-bold text-slate-800">Recursos Disponíveis para Sua Empresa:</p>
                  <ul className="list-disc pl-5 space-y-1 text-slate-600">
                    <li>Pesquisa de jovens profissionais por cargo, bairro e área de atuação em Carutapera.</li>
                    <li>Download do currículo oficial em PDF gerado pelo sistema para imprimir ou salvar.</li>
                    <li>Contato direto com o jovem com 1 clique pelo WhatsApp ou E-mail.</li>
                  </ul>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => setTab("talentos")}
                    className="w-full py-3.5 px-4 bg-[#0647F7] hover:bg-blue-700 text-white font-black text-sm rounded-2xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Search className="w-4 h-4 text-amber-300" />
                    <span>Banco de Talentos</span>
                  </button>
                  <button
                    onClick={() => {
                      setTab("vagas");
                      setCompanyTabSub("minhas_vagas");
                    }}
                    className="w-full py-3.5 px-4 bg-[#FFD21A] hover:bg-yellow-400 text-slate-900 border-2 border-slate-900 font-black text-sm rounded-2xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Briefcase className="w-4 h-4" />
                    <span>Publicar e Gerenciar Vagas</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6">
                <div className="border-b border-slate-100 pb-5">
                  <span className="text-[11px] font-black uppercase text-[#0647F7] bg-blue-50 px-2.5 py-1 rounded-md">
                    Acesso Empresarial
                  </span>
                  <h2 className="text-2xl font-black text-slate-900 mt-2">Credenciar Empresa em Carutapera</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Empresas credenciadas têm acesso completo ao Banco de Talentos para baixar currículos e entrar em contato direto com os jovens.
                  </p>
                </div>

                {companyError && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-semibold space-y-2.5">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                      <span>{companyError}</span>
                    </div>
                    {companyEmailExists && (
                      <div className="flex flex-wrap items-center gap-2 pl-8">
                        <button
                          type="button"
                          onClick={() => {
                            setLoginEmail(companyForm.email.trim());
                            setLoginError("");
                            setLoginModalOpen(true);
                          }}
                          className="px-4 py-2 bg-[#0647F7] hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl cursor-pointer juv-interactive"
                        >
                          Entrar
                        </button>
                        <button
                          type="button"
                          disabled={companyResetSending}
                          onClick={async () => {
                            const targetEmail = companyForm.email.toLowerCase().trim();
                            if (!targetEmail || !targetEmail.includes("@")) return;
                            setCompanyResetSending(true);
                            setCompanyResetSentMsg("");
                            try {
                              await sendResetPasswordEmail(targetEmail);
                              setCompanyResetSentMsg(`Enviamos o link de redefinição para ${targetEmail}.`);
                              showToast("Link de redefinição enviado para a empresa!");
                            } catch (err: any) {
                              showToast(toFriendlyUiError(err, "login"));
                            } finally {
                              setCompanyResetSending(false);
                            }
                          }}
                          className="px-4 py-2 bg-white hover:bg-amber-50 text-slate-900 border border-slate-400 font-extrabold text-xs rounded-xl cursor-pointer disabled:opacity-50 juv-interactive"
                        >
                          {companyResetSending ? "Enviando..." : "Redefinir senha"}
                        </button>
                      </div>
                    )}
                    {companyResetSentMsg && (
                      <p className="pl-8 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
                        {companyResetSentMsg}
                      </p>
                    )}
                  </div>
                )}

                <form onSubmit={handleRegisterCompany} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nome Fantasia / Razão Social *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Comercial Carutapera, Farmácia Central"
                      value={companyForm.company_name}
                      onChange={(e) => setCompanyForm({ ...companyForm, company_name: e.target.value })}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Segmento / Ramo de Atuação</label>
                      <select
                        value={companyForm.segment}
                        onChange={(e) => setCompanyForm({ ...companyForm, segment: e.target.value })}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                      >
                        <option value="">Selecione uma opção</option>
                        <option value="Comércio Varejista">Comércio Varejista</option>
                        <option value="Supermercados & Mercearias">Supermercados & Mercearias</option>
                        <option value="Farmácias & Saúde">Farmácias & Saúde</option>
                        <option value="Restaurantes & Gastronomia">Restaurantes & Gastronomia</option>
                        <option value="Escritórios & Serviços">Escritórios & Serviços</option>
                        <option value="Tecnologia & TI">Tecnologia & TI</option>
                        <option value="Logística & Distribuição">Logística & Distribuição</option>
                        <option value="Construção & Reformas">Construção & Reformas</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">CNPJ (Opcional)</label>
                      <input
                        type="text"
                        placeholder="00.000.000/0001-00"
                        value={companyForm.cnpj}
                        onChange={(e) => setCompanyForm({ ...companyForm, cnpj: e.target.value })}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Responsável / Contato do RH *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Carlos (Gerente de RH)"
                        value={companyForm.representative_name}
                        onChange={(e) => setCompanyForm({ ...companyForm, representative_name: e.target.value })}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Comercial *</label>
                      <input
                        type="text"
                        required
                        placeholder="(98) 98765-1122"
                        value={companyForm.phone}
                        onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">E-mail Comercial *</label>
                      <input
                        type="email"
                        required
                        placeholder="rh@empresa.com.br"
                        value={companyForm.email}
                        onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })}
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                    {!firebaseUser ? (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Senha de Acesso Empresarial (mín. 6 dígitos) *
                        </label>
                        <div className="relative">
                          <input
                            type={showCompanyPassword ? "text" : "password"}
                            required={!firebaseUser}
                            minLength={6}
                            placeholder="Crie uma senha para entrar depois"
                            value={companyPassword}
                            onChange={(e) => setCompanyPassword(e.target.value)}
                            className="w-full px-4 py-2.5 pr-10 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:border-blue-600 focus:bg-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowCompanyPassword((prev) => !prev)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            {showCompanyPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-end">
                        <div className="w-full px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-semibold">
                          ✓ Conta conectada: {firebaseUser.email}
                        </div>
                      </div>
                    )}
                  </div>

                  {firebaseUser && !firebaseUser.emailVerified && (
                    <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-950 space-y-2">
                      <p className="font-bold">
                        Sua empresa já havia sido pré-cadastrada pela SEJUVIR com este e-mail? Confirme seu e-mail para liberar seu acesso automaticamente!
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleResendVerification}
                          disabled={resendingVerification}
                          className="px-3 py-1.5 bg-white border border-amber-400 text-amber-900 font-bold rounded-lg cursor-pointer"
                        >
                          {resendingVerification ? "Enviando..." : "Reenviar E-mail de Confirmação"}
                        </button>
                        <button
                          type="button"
                          onClick={handleCheckVerification}
                          disabled={checkingVerification}
                          className="px-3 py-1.5 bg-amber-900 text-white font-bold rounded-lg cursor-pointer"
                        >
                          {checkingVerification ? "Verificando..." : "Já confirmei — Atualizar Acesso"}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="pt-4 space-y-2.5">
                    <button
                      type="submit"
                      disabled={submittingCompany || signingIn}
                      className="w-full py-3.5 bg-[#0647F7] hover:bg-blue-700 text-white font-black text-sm rounded-2xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Building2 className="w-4 h-4 text-amber-300" />
                      <span>{submittingCompany ? "Credenciando Empresa..." : "Credenciar Empresa e Acessar Banco de Talentos"}</span>
                    </button>

                    {!firebaseUser && (
                      <div className="space-y-3 pt-1">
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setLoginModalOpen(true)}
                              className="font-bold text-[#0647F7] hover:underline cursor-pointer"
                            >
                              Já sou empresa credenciada: Entrar com E-mail e Senha
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCompanyForgotOpen((prev) => !prev);
                                setCompanyForgotEmail(companyForm.email || "");
                                setCompanyForgotMsg("");
                                setCompanyForgotErr("");
                              }}
                              className="font-bold text-slate-700 hover:text-[#0647F7] underline cursor-pointer"
                            >
                              Esqueci minha senha
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={handleGoogleSignIn}
                            disabled={signingIn}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg cursor-pointer"
                          >
                            Ou conectar Conta Google
                          </button>
                        </div>

                        {companyForgotOpen && (
                          <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-3">
                            <p className="text-xs font-extrabold text-slate-900">
                              Recuperar Senha da Empresa
                            </p>
                            <p className="text-[11px] text-slate-600">
                              Informe o e-mail comercial cadastrado para receber o link de redefinição de senha.
                            </p>
                            {companyForgotErr && (
                              <p className="text-xs font-bold text-red-700">{companyForgotErr}</p>
                            )}
                            {companyForgotMsg && (
                              <p className="text-xs font-bold text-emerald-800">{companyForgotMsg}</p>
                            )}
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="email"
                                placeholder="rh@empresa.com.br"
                                value={companyForgotEmail}
                                onChange={(e) => setCompanyForgotEmail(e.target.value)}
                                className="flex-1 px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold focus:border-[#0647F7] focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={companyResetSending}
                                onClick={async () => {
                                  const clean = companyForgotEmail.toLowerCase().trim();
                                  setCompanyForgotErr("");
                                  setCompanyForgotMsg("");
                                  if (!clean || !clean.includes("@")) {
                                    setCompanyForgotErr("Digite um e-mail comercial válido.");
                                    return;
                                  }
                                  setCompanyResetSending(true);
                                  try {
                                    await sendResetPasswordEmail(clean);
                                    setCompanyForgotMsg(
                                      `Enviamos um link para redefinir a senha para "${clean}". Verifique sua caixa de entrada e spam.`
                                    );
                                  } catch (err: any) {
                                    setCompanyForgotErr(toFriendlyUiError(err, "login"));
                                  } finally {
                                    setCompanyResetSending(false);
                                  }
                                }}
                                className="px-4 py-2 bg-[#0647F7] hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl cursor-pointer disabled:opacity-50 juv-interactive"
                              >
                                {companyResetSending ? "Enviando..." : "Enviar Link"}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: MEU CURRÍCULO (JOVEM CANDIDATO — EDIÇÃO COMPLETA E EXCLUSÃO PRÓPRIA) */}
        {tab === "meu_curriculo" && (
          <div className="py-10 max-w-4xl mx-auto px-4 space-y-6">
            {!isCandidate || !myProfile ? (
              <div className="bg-white p-8 rounded-3xl border-2 border-slate-900 sticker-shadow text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-blue-50 text-[#0647F7] flex items-center justify-center mx-auto border border-blue-200">
                  <Lock className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-black text-slate-900">
                  {firebaseUser ? "Seu Currículo Ainda Não Está Vinculado" : "Acesse Sua Conta de Candidato"}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                  {firebaseUser
                    ? `Você está conectado como ${firebaseUser.email}. Caso já tenha cadastrado seu currículo anteriormente com este e-mail, confirme o link enviado para sua caixa de entrada para vinculá-lo automaticamente, ou crie um novo currículo agora.`
                    : "Entre com seu e-mail e senha (ou conta Google) para editar seu currículo completo, baixar sua folha A4 em PDF ou gerenciar seu cadastro."}
                </p>

                {firebaseUser && !firebaseUser.emailVerified && (
                  <div className="max-w-md mx-auto p-4 bg-amber-50 border-2 border-amber-300 rounded-2xl text-left text-xs text-amber-950 space-y-2.5">
                    <p className="font-bold">
                      📩 Confirmação de e-mail pendente para <strong>{firebaseUser.email}</strong>:
                    </p>
                    <p>
                      Por segurança, para resgatar automaticamente um currículo antigo cadastrado com este mesmo e-mail, clique no link de confirmação que enviamos ao seu e-mail.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleResendVerification}
                        disabled={resendingVerification}
                        className="px-3 py-2 bg-white border border-amber-400 text-amber-900 font-extrabold rounded-xl cursor-pointer"
                      >
                        {resendingVerification ? "Enviando..." : "Reenviar E-mail de Confirmação"}
                      </button>
                      <button
                        type="button"
                        onClick={handleCheckVerification}
                        disabled={checkingVerification}
                        className="px-3 py-2 bg-[#0647F7] text-white font-extrabold rounded-xl cursor-pointer"
                      >
                        {checkingVerification ? "Verificando..." : "Já Confirmei — Atualizar"}
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  {!firebaseUser && (
                    <button
                      type="button"
                      onClick={() => setLoginModalOpen(true)}
                      className="px-6 py-3 bg-[#0647F7] hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl border border-slate-900 cursor-pointer"
                    >
                      🔑 Entrar com E-mail e Senha
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setTab("cadastro")}
                    className="px-6 py-3 bg-[#FFD21A] hover:bg-amber-300 text-slate-900 font-extrabold text-xs rounded-xl border border-slate-900 cursor-pointer"
                  >
                    ✨ Criar Novo Currículo
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* CABEÇALHO DO PAINEL DO JOVEM */}
                <div className="bg-white p-6 sm:p-8 rounded-3xl border-2 border-slate-900 sticker-shadow-sm space-y-5">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 text-left">
                      <div className="w-18 h-22 rounded-2xl overflow-hidden bg-slate-100 border-2 border-[#0647F7] flex-shrink-0 flex items-center justify-center shadow-xs">
                        {myProfile.photo_url ? (
                          <img src={myProfile.photo_url} alt={myProfile.full_name} className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-8 h-8 text-slate-300" />
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-black uppercase text-emerald-800 bg-emerald-100 border border-emerald-400 px-2.5 py-0.5 rounded-md">
                            ✅ Ativo no Banco de Talentos
                          </span>
                          <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                            🔒 Só você pode editar ou excluir seu currículo
                          </span>
                        </div>
                        <h2 className="text-2xl font-black text-slate-900 mt-1">{myProfile.full_name}</h2>
                        <p className="text-xs font-extrabold text-[#0647F7]">
                          {myProfile.title} • {myProfile.area || "Geral"}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          📍 {myProfile.neighborhood || "Centro"}, Carutapera - MA • {myProfile.email}
                        </p>
                      </div>
                    </div>

                    {/* Botões Principais: Baixar PDF, Editar Tudo, Excluir Meu Cadastro */}
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => handleDownloadPdfClient(myProfile)}
                        disabled={downloadingPdf}
                        className="flex-1 sm:flex-initial px-4 py-3 bg-[#166534] hover:bg-green-800 text-white font-black text-xs rounded-xl border border-slate-900 shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                      >
                        <Download className="w-4 h-4 text-[#FFD21A]" />
                        <span>{downloadingPdf ? "Gerando PDF..." : "Baixar PDF Oficial"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsEditingMyProfile(!isEditingMyProfile)}
                        className={`flex-1 sm:flex-initial px-4 py-3 font-extrabold text-xs rounded-xl border-2 transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          isEditingMyProfile
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-[#FFD21A] hover:bg-amber-300 text-slate-900 border-slate-900"
                        }`}
                      >
                        <Edit3 className="w-4 h-4" />
                        <span>{isEditingMyProfile ? "Voltar ao Resumo" : "✏️ Editar Currículo Completo"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenDeleteMyOwnProfile}
                        className="px-3.5 py-3 bg-red-50 hover:bg-red-600 text-red-700 hover:text-white font-extrabold text-xs rounded-xl border border-red-300 hover:border-red-700 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        title="Excluir permanentemente o meu cadastro"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Excluir Meu Cadastro</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* ==============================================================
                    MODO EDIÇÃO COMPLETA DO CURRÍCULO DO JOVEM
                   ============================================================== */}
                {isEditingMyProfile && editFormData ? (
                  <div className="bg-white p-5 sm:p-8 rounded-3xl border-2 border-slate-900 sticker-shadow space-y-8 text-left">
                    <div className="border-b-2 border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-black uppercase text-[#0647F7] bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
                          ✏️ Editor Completo do Seu Currículo
                        </span>
                        <h3 className="text-xl font-black text-slate-900 mt-1">
                          Adicione ou Mude Qualquer Informação
                        </h3>
                        <p className="text-xs text-slate-500">
                          Tudo o que você alterar ou adicionar aqui atualiza automaticamente seu currículo no Banco de Talentos e o seu PDF oficial.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsEditingMyProfile(false)}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs rounded-xl cursor-pointer self-start"
                      >
                        ✕ Cancelar Edição
                      </button>
                    </div>

                    <form onSubmit={(e) => handleSaveEditedProfile(e, false)} className="space-y-8">
                      {/* 1. FOTO E DADOS PESSOAIS */}
                      <div className="space-y-4">
                        <h4 className="text-sm font-black uppercase text-slate-900 flex items-center gap-2 border-b pb-2">
                          <span className="w-6 h-6 rounded-lg bg-[#0647F7] text-white text-xs flex items-center justify-center">1</span>
                          <span>Foto 3x4, Dados Pessoais & Bairro em Carutapera</span>
                        </h4>

                        <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                          <div className="w-20 h-24 rounded-xl overflow-hidden bg-white border-2 border-[#0647F7] flex items-center justify-center shrink-0">
                            {editPhotoPreview ? (
                              <img src={editPhotoPreview} alt="Foto" className="w-full h-full object-cover" />
                            ) : (
                              <User className="w-8 h-8 text-slate-300" />
                            )}
                          </div>
                          <div className="space-y-2 text-center sm:text-left">
                            <p className="text-xs font-extrabold text-slate-800">Sua Foto de Rosto (3x4)</p>
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0647F7] hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer">
                                <Camera className="w-3.5 h-3.5 text-[#FFD21A]" />
                                <span>Trocar / Escolher Foto</span>
                                <input type="file" accept="image/*" className="hidden" onChange={handleEditPhotoSelect} />
                              </label>
                              {editPhotoPreview && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditPhotoPreview(null);
                                    setEditFormData({ ...editFormData, photo_url: null });
                                  }}
                                  className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-xl text-xs font-bold border border-red-200 cursor-pointer"
                                >
                                  Remover Foto
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-extrabold text-slate-700 mb-1">Nome Completo *</label>
                            <input
                              type="text"
                              required
                              value={editFormData.full_name}
                              onChange={(e) => setEditFormData({ ...editFormData, full_name: e.target.value })}
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:bg-white focus:border-[#0647F7] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-extrabold text-slate-700 mb-1">WhatsApp com DDD *</label>
                            <input
                              type="tel"
                              value={editFormData.phone}
                              onChange={(e) => setEditFormData({ ...editFormData, phone: formatPhoneBr(e.target.value) })}
                              placeholder="(98) 98888-7777"
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:bg-white focus:border-[#0647F7] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-extrabold text-slate-700 mb-1">Data de Nascimento</label>
                            <input
                              type="date"
                              value={editFormData.birth_date || ""}
                              onChange={(e) => setEditFormData({ ...editFormData, birth_date: e.target.value })}
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold focus:bg-white focus:border-[#0647F7] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-extrabold text-slate-700 mb-1">Estado Civil (1 Toque)</label>
                            <div className="flex flex-wrap gap-1.5">
                              {["Solteiro(a)", "Casado(a)", "União Estável", "Outro"].map((st) => {
                                const active = (editFormData.marital_status || "") === st;
                                return (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => setEditFormData({ ...editFormData, marital_status: st })}
                                    className={`px-2.5 py-2 rounded-xl text-[11px] font-extrabold border cursor-pointer transition-all ${
                                      active
                                        ? "bg-[#0647F7] text-white border-slate-900"
                                        : "bg-slate-50 hover:bg-blue-50 text-slate-700 border-slate-300"
                                    }`}
                                  >
                                    {st}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs font-extrabold text-slate-700 mb-1">Carteira CNH (1 Toque)</label>
                            <div className="flex flex-wrap gap-1.5">
                              {[
                                { label: "Não possui", value: "Nao possui" },
                                { label: "A (Moto)", value: "Categoria A (Moto)" },
                                { label: "B (Carro)", value: "Categoria B (Carro)" },
                                { label: "AB (Carro/Moto)", value: "Categoria AB (Carro e Moto)" },
                                { label: "D (Transporte)", value: "Categoria D (Transporte)" },
                              ].map((c) => {
                                const active = (editFormData.cnh || "") === c.value;
                                return (
                                  <button
                                    key={c.value}
                                    type="button"
                                    onClick={() => setEditFormData({ ...editFormData, cnh: c.value })}
                                    className={`px-2.5 py-2 rounded-xl text-[11px] font-extrabold border cursor-pointer transition-all ${
                                      active
                                        ? "bg-[#0647F7] text-white border-slate-900"
                                        : "bg-slate-50 hover:bg-blue-50 text-slate-700 border-slate-300"
                                    }`}
                                  >
                                    {c.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Seleção Rápida de Bairros de Carutapera na Edição */}
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                          <label className="block text-xs font-extrabold text-slate-800">
                            📍 Bairro onde você mora em Carutapera (Toque para selecionar ou digite abaixo):
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {CARUTAPERA_NEIGHBORHOODS.map((nb) => {
                              const active = (editFormData.neighborhood || "").toLowerCase() === nb.toLowerCase();
                              return (
                                <button
                                  key={nb}
                                  type="button"
                                  onClick={() => setEditFormData({ ...editFormData, neighborhood: nb })}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                                    active
                                      ? "bg-[#0647F7] text-white border-slate-900"
                                      : "bg-white hover:bg-blue-50 text-slate-700 border-slate-300"
                                  }`}
                                >
                                  {active ? `📍 ${nb}` : nb}
                                </button>
                              );
                            })}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                Bairro (ou digite se for outro bairro/povoado):
                              </label>
                              <input
                                type="text"
                                value={editFormData.neighborhood}
                                onChange={(e) => setEditFormData({ ...editFormData, neighborhood: e.target.value })}
                                placeholder="Ex: Centro, Vila Dourado, Santa Rita, Elísio..."
                                className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                Rua, Número ou Ponto de Referência:
                              </label>
                              <input
                                type="text"
                                value={editFormData.street || ""}
                                onChange={(e) => setEditFormData({ ...editFormData, street: e.target.value })}
                                placeholder="Ex: Rua São Benedito, nº 120"
                                className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Conta Google vinculada */}
                        <div className="bg-blue-50/70 p-4 rounded-2xl border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-extrabold text-slate-800">🔐 Conta Protegida pelo Google</p>
                            <p className="text-[11px] text-slate-600">
                              Acesso vinculado ao e-mail <strong>{currentUser?.email || myProfile?.email}</strong>.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* 2. OBJETIVO PROFISSIONAL, ÁREA E APRESENTAÇÃO */}
                      <div className="space-y-4">
                        <h4 className="text-sm font-black uppercase text-slate-900 flex items-center gap-2 border-b pb-2">
                          <span className="w-6 h-6 rounded-lg bg-[#0647F7] text-white text-xs flex items-center justify-center">2</span>
                          <span>Objetivo Profissional, Área, Turno & Apresentação</span>
                        </h4>

                        <div className="space-y-2">
                          <label className="block text-xs font-extrabold text-slate-700">
                            Escolha sua Área Principal (ou toque para mudar):
                          </label>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {EASY_AREAS.map((ar) => {
                              const active = editFormData.area === ar.id;
                              return (
                                <button
                                  key={ar.id}
                                  type="button"
                                  onClick={() =>
                                    setEditFormData({
                                      ...editFormData,
                                      area: ar.id,
                                      title: editFormData.title || ar.defaultRole,
                                    })
                                  }
                                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                    active
                                      ? "bg-[#0647F7] text-white border-slate-900"
                                      : "bg-slate-50 hover:bg-blue-50 text-slate-800 border-slate-200"
                                  }`}
                                >
                                  <span className="text-base block">{ar.emoji}</span>
                                  <span className="text-[11px] font-extrabold block leading-tight mt-0.5">{ar.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="block text-xs font-extrabold text-slate-700">
                            Cargo ou Função que Você Deseja Exercer:
                          </label>
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {JOB_TITLE_SUGGESTIONS.map((job) => (
                              <button
                                key={job}
                                type="button"
                                onClick={() => setEditFormData({ ...editFormData, title: job })}
                                className={`px-3 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer ${
                                  editFormData.title === job
                                    ? "bg-[#FFD21A] text-slate-900 border-slate-900"
                                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                                }`}
                              >
                                {job}
                              </button>
                            ))}
                          </div>
                          <input
                            type="text"
                            value={editFormData.title}
                            onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                            placeholder="Ex: Jovem Aprendiz, Atendente, Vendedor(a), Recepcionista..."
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-[#0647F7] focus:bg-white focus:border-[#0647F7] focus:outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-extrabold text-slate-700 mb-1">Nível de Experiência</label>
                            <select
                              value={editFormData.seniority}
                              onChange={(e) => setEditFormData({ ...editFormData, seniority: e.target.value })}
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                            >
                              <option value="">Selecione uma opção</option>
                              <option value="primeiro_emprego">Primeiro Emprego / Jovem Aprendiz</option>
                              <option value="junior">Iniciante / Júnior</option>
                              <option value="estagio">Estágio</option>
                              <option value="experiente">Com Experiência Prévia</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-extrabold text-slate-700 mb-1">Disponibilidade</label>
                            <select
                              value={editFormData.availability}
                              onChange={(e) => setEditFormData({ ...editFormData, availability: e.target.value })}
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
                            >
                              <option value="">Selecione uma opção</option>
                              <option value="disponivel">Disponível Imediato</option>
                              <option value="flexivel">Horário Flexível</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-extrabold text-slate-700 mb-1">Turno de Disponibilidade (1 Toque)</label>
                            <div className="flex flex-wrap gap-1.5">
                              {["Horário Comercial", "Manhã", "Tarde", "Noite", "Qualquer Turno"].map((sh) => {
                                const active = (editFormData.shift_preference || "") === sh;
                                return (
                                  <button
                                    key={sh}
                                    type="button"
                                    onClick={() => setEditFormData({ ...editFormData, shift_preference: sh })}
                                    className={`px-2.5 py-2 rounded-xl text-[11px] font-extrabold border cursor-pointer transition-all ${
                                      active
                                        ? "bg-[#0647F7] text-white border-slate-900"
                                        : "bg-slate-50 hover:bg-blue-50 text-slate-700 border-slate-300"
                                    }`}
                                  >
                                    {sh}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <label className="block text-xs font-extrabold text-slate-700">
                              Apresentação / Resumo Profissional (ou escolha um modelo pronto em 1 clique):
                            </label>
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditFormData({
                                    ...editFormData,
                                    bio: `Jovem dedicado(a), pontual e responsável, residente em Carutapera - MA, buscando oportunidade como ${
                                      editFormData.title || "Jovem Aprendiz"
                                    }. Possuo facilidade para aprender novas funções, excelente trato com o público e compromisso com o crescimento da empresa.`,
                                  })
                                }
                                className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-[#0647F7] border border-blue-200 rounded-lg text-[11px] font-extrabold cursor-pointer"
                              >
                                ✨ Modelo 1º Emprego / Aprendiz
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditFormData({
                                    ...editFormData,
                                    bio: `Profissional comunicativo(a), organizado(a) e proativo(a) em Carutapera - MA, com foco na área de ${
                                      editFormData.area || "Atendimento e Vendas"
                                    } (${editFormData.title || "Atendente"}). Focado(a) em bom atendimento ao cliente, agilidade e trabalho em equipe.`,
                                  })
                                }
                                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-slate-900 border border-amber-300 rounded-lg text-[11px] font-extrabold cursor-pointer"
                              >
                                ✨ Modelo Atendimento & Comércio
                              </button>
                            </div>
                          </div>
                          <textarea
                            rows={3}
                            value={editFormData.bio}
                            onChange={(e) => setEditFormData({ ...editFormData, bio: e.target.value })}
                            placeholder="Escreva um breve resumo sobre você..."
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:border-[#0647F7] focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* 3. ESCOLARIDADE E ESTUDOS */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b pb-2">
                          <h4 className="text-sm font-black uppercase text-slate-900 flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-[#0647F7] text-white text-xs flex items-center justify-center">3</span>
                            <span>Escolaridade & Formação Escolar</span>
                          </h4>
                          <button
                            type="button"
                            onClick={() =>
                              setEditFormData({
                                ...editFormData,
                                education: [
                                  ...(Array.isArray(editFormData.education) ? editFormData.education : []),
                                  { institution: "", degree: "Ensino Médio Completo", period: "Concluído" },
                                ],
                              })
                            }
                            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#0647F7] font-extrabold text-xs rounded-xl border border-blue-200 cursor-pointer"
                          >
                            + Adicionar Formação
                          </button>
                        </div>

                        {/* Atalhos Rápidos de Escolaridade e Escolas para o 1º item */}
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                          <p className="text-[11px] font-extrabold text-slate-700">
                            Toque rápido para definir seu nível de escolaridade principal:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {EASY_EDUCATION_LEVELS.map((lvl) => {
                              const currentDeg = editFormData.education?.[0]?.degree || "";
                              const active = currentDeg === lvl.degree;
                              return (
                                <button
                                  key={lvl.label}
                                  type="button"
                                  onClick={() => {
                                    const list = Array.isArray(editFormData.education) && editFormData.education.length > 0
                                      ? [...editFormData.education]
                                      : [{ institution: "Escola em Carutapera", degree: "", period: "" }];
                                    list[0] = { ...list[0], degree: lvl.degree, period: lvl.period };
                                    setEditFormData({ ...editFormData, education: list });
                                  }}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                                    active
                                      ? "bg-[#0647F7] text-white border-slate-900"
                                      : "bg-white hover:bg-blue-50 text-slate-700 border-slate-300"
                                  }`}
                                >
                                  {lvl.label}
                                </button>
                              );
                            })}
                          </div>

                          <p className="text-[11px] font-extrabold text-slate-700 pt-1">
                            Escolas de Carutapera em 1 toque:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {CARUTAPERA_SCHOOLS.map((sch) => {
                              const currentInst = editFormData.education?.[0]?.institution || "";
                              const active = currentInst === sch;
                              return (
                                <button
                                  key={sch}
                                  type="button"
                                  onClick={() => {
                                    const list = Array.isArray(editFormData.education) && editFormData.education.length > 0
                                      ? [...editFormData.education]
                                      : [{ institution: "", degree: "Ensino Médio", period: "" }];
                                    list[0] = { ...list[0], institution: sch };
                                    setEditFormData({ ...editFormData, education: list });
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                                    active
                                      ? "bg-[#FFD21A] text-slate-900 border-slate-900"
                                      : "bg-white hover:bg-slate-100 text-slate-700 border-slate-300"
                                  }`}
                                >
                                  🏫 {sch}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-3">
                          {(Array.isArray(editFormData.education) ? editFormData.education : []).map((edu: any, idx: number) => (
                            <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                              <div className="sm:col-span-5">
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">Escola / Instituição</label>
                                <input
                                  type="text"
                                  value={edu.institution || ""}
                                  onChange={(e) => {
                                    const next = [...editFormData.education];
                                    next[idx] = { ...next[idx], institution: e.target.value };
                                    setEditFormData({ ...editFormData, education: next });
                                  }}
                                  placeholder="Ex: C.E. Manoel Beckman, IEMA..."
                                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold"
                                />
                              </div>
                              <div className="sm:col-span-4">
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">Nível / Série / Curso</label>
                                <input
                                  type="text"
                                  value={edu.degree || ""}
                                  onChange={(e) => {
                                    const next = [...editFormData.education];
                                    next[idx] = { ...next[idx], degree: e.target.value };
                                    setEditFormData({ ...editFormData, education: next });
                                  }}
                                  placeholder="Ex: Ensino Médio Completo"
                                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                                />
                              </div>
                              <div className="sm:col-span-2">
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">Situação / Ano</label>
                                <input
                                  type="text"
                                  value={edu.period || ""}
                                  onChange={(e) => {
                                    const next = [...editFormData.education];
                                    next[idx] = { ...next[idx], period: e.target.value };
                                    setEditFormData({ ...editFormData, education: next });
                                  }}
                                  placeholder="Ex: Cursando / 2025"
                                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                                />
                              </div>
                              <div className="sm:col-span-1 flex justify-end">
                                {editFormData.education.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = editFormData.education.filter((_: any, i: number) => i !== idx);
                                      setEditFormData({ ...editFormData, education: next });
                                    }}
                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                    title="Remover formação"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* 4. HABILIDADES E QUALIDADES */}
                      <div className="space-y-4">
                        <h4 className="text-sm font-black uppercase text-slate-900 flex items-center gap-2 border-b pb-2">
                          <span className="w-6 h-6 rounded-lg bg-[#0647F7] text-white text-xs flex items-center justify-center">4</span>
                          <span>Minhas Qualidades & Habilidades</span>
                        </h4>

                        <p className="text-xs text-slate-600">
                          Toque nas qualidades abaixo para adicionar ou remover do seu currículo, ou digite uma nova habilidade:
                        </p>

                        <div className="flex flex-wrap gap-1.5">
                          {COMMON_SKILLS.map((sk: string) => {
                            const selected = Array.isArray(editFormData.skills) && editFormData.skills.includes(sk);
                            return (
                              <button
                                key={sk}
                                type="button"
                                onClick={() => {
                                  const current = Array.isArray(editFormData.skills) ? editFormData.skills : [];
                                  const next = selected ? current.filter((s: string) => s !== sk) : [...current, sk];
                                  setEditFormData({ ...editFormData, skills: next });
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                                  selected
                                    ? "bg-emerald-600 text-white border-slate-900"
                                    : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300"
                                }`}
                              >
                                {selected ? `✓ ${sk}` : `+ ${sk}`}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={editSkillInput}
                            onChange={(e) => setEditSkillInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                if (editSkillInput.trim()) {
                                  const current = Array.isArray(editFormData.skills) ? editFormData.skills : [];
                                  if (!current.includes(editSkillInput.trim())) {
                                    setEditFormData({ ...editFormData, skills: [...current, editSkillInput.trim()] });
                                  }
                                  setEditSkillInput("");
                                }
                              }
                            }}
                            placeholder="Digite outra habilidade (Ex: Pacote Office, Vendas, Caixa...)"
                            className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (editSkillInput.trim()) {
                                const current = Array.isArray(editFormData.skills) ? editFormData.skills : [];
                                if (!current.includes(editSkillInput.trim())) {
                                  setEditFormData({ ...editFormData, skills: [...current, editSkillInput.trim()] });
                                }
                                setEditSkillInput("");
                              }
                            }}
                            className="px-4 py-2 bg-[#0647F7] text-white font-extrabold text-xs rounded-xl cursor-pointer"
                          >
                            + Adicionar
                          </button>
                        </div>

                        {Array.isArray(editFormData.skills) && editFormData.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {editFormData.skills.map((sk: string, idx: number) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-900 border border-blue-200 rounded-lg text-xs font-bold"
                              >
                                <span>{sk}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditFormData({
                                      ...editFormData,
                                      skills: editFormData.skills.filter((_: string, i: number) => i !== idx),
                                    })
                                  }
                                  className="text-red-500 hover:text-red-700 font-black cursor-pointer"
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* 5. EXPERIÊNCIAS PROFISSIONAIS */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b pb-2">
                          <h4 className="text-sm font-black uppercase text-slate-900 flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-[#0647F7] text-white text-xs flex items-center justify-center">5</span>
                            <span>Experiências de Trabalho (Ou Bicos / Estágios)</span>
                          </h4>
                          <button
                            type="button"
                            onClick={() =>
                              setEditFormData({
                                ...editFormData,
                                experiences: [
                                  ...(Array.isArray(editFormData.experiences) ? editFormData.experiences : []),
                                  { company: "", role: "", period: "", description: "" },
                                ],
                              })
                            }
                            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#0647F7] font-extrabold text-xs rounded-xl border border-blue-200 cursor-pointer"
                          >
                            + Adicionar Experiência
                          </button>
                        </div>

                        <div className="space-y-3">
                          {(Array.isArray(editFormData.experiences) ? editFormData.experiences : []).map((exp: any, idx: number) => (
                            <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-extrabold text-slate-700">Experiência #{idx + 1}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = editFormData.experiences.filter((_: any, i: number) => i !== idx);
                                    setEditFormData({
                                      ...editFormData,
                                      experiences: next.length > 0 ? next : [{ company: "", role: "", period: "", description: "" }],
                                    });
                                  }}
                                  className="text-xs font-bold text-red-600 hover:underline flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Remover</span>
                                </button>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Empresa ou Local</label>
                                  <input
                                    type="text"
                                    value={exp.company || ""}
                                    onChange={(e) => {
                                      const next = [...editFormData.experiences];
                                      next[idx] = { ...next[idx], company: e.target.value };
                                      setEditFormData({ ...editFormData, experiences: next });
                                    }}
                                    placeholder="Ex: Mercadinho Central"
                                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Função / Cargo</label>
                                  <input
                                    type="text"
                                    value={exp.role || ""}
                                    onChange={(e) => {
                                      const next = [...editFormData.experiences];
                                      next[idx] = { ...next[idx], role: e.target.value };
                                      setEditFormData({ ...editFormData, experiences: next });
                                    }}
                                    placeholder="Ex: Atendente / Caixa"
                                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Tempo / Período</label>
                                  <input
                                    type="text"
                                    value={exp.period || ""}
                                    onChange={(e) => {
                                      const next = [...editFormData.experiences];
                                      next[idx] = { ...next[idx], period: e.target.value };
                                      setEditFormData({ ...editFormData, experiences: next });
                                    }}
                                    placeholder="Ex: 1 ano / 2024"
                                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                                  />
                                </div>
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">O que você fazia lá? (Opcional)</label>
                                <input
                                  type="text"
                                  value={exp.description || ""}
                                  onChange={(e) => {
                                    const next = [...editFormData.experiences];
                                    next[idx] = { ...next[idx], description: e.target.value };
                                    setEditFormData({ ...editFormData, experiences: next });
                                  }}
                                  placeholder="Ex: Atendimento ao público, organização de mercadorias..."
                                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* 6. CURSOS EXTRAS E IDIOMAS */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b pb-2">
                          <h4 className="text-sm font-black uppercase text-slate-900 flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-[#0647F7] text-white text-xs flex items-center justify-center">6</span>
                            <span>Cursos, Oficinas & Idiomas</span>
                          </h4>
                          <button
                            type="button"
                            onClick={() =>
                              setEditFormData({
                                ...editFormData,
                                courses: [
                                  ...(Array.isArray(editFormData.courses) ? editFormData.courses : []),
                                  { name: "", institution: "SEJUVIR / Certificadora", hours: "40h" },
                                ],
                              })
                            }
                            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#0647F7] font-extrabold text-xs rounded-xl border border-blue-200 cursor-pointer"
                          >
                            + Adicionar Curso
                          </button>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                          <p className="text-[11px] font-extrabold text-slate-700">
                            Toque rápido para adicionar cursos populares ao seu currículo:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {POPULAR_COURSES.map((crs, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  const current = Array.isArray(editFormData.courses) ? editFormData.courses : [];
                                  if (!current.some((c: any) => c.name?.toLowerCase() === crs.name.toLowerCase())) {
                                    setEditFormData({ ...editFormData, courses: [...current, crs] });
                                    showToast(`Curso "${crs.name}" adicionado!`);
                                  }
                                }}
                                className="px-3 py-1.5 bg-white hover:bg-blue-50 text-slate-800 border border-slate-300 rounded-xl text-[11px] font-bold cursor-pointer"
                              >
                                + {crs.name} ({crs.hours})
                              </button>
                            ))}
                          </div>
                        </div>

                        {Array.isArray(editFormData.courses) && editFormData.courses.length > 0 && (
                          <div className="space-y-2.5">
                            {editFormData.courses.map((crs: any, idx: number) => (
                              <div key={idx} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                                <div className="sm:col-span-5">
                                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Nome do Curso</label>
                                  <input
                                    type="text"
                                    value={crs.name || ""}
                                    onChange={(e) => {
                                      const next = [...editFormData.courses];
                                      next[idx] = { ...next[idx], name: e.target.value };
                                      setEditFormData({ ...editFormData, courses: next });
                                    }}
                                    placeholder="Ex: Informática Básica"
                                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold"
                                  />
                                </div>
                                <div className="sm:col-span-4">
                                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Instituição</label>
                                  <input
                                    type="text"
                                    value={crs.institution || ""}
                                    onChange={(e) => {
                                      const next = [...editFormData.courses];
                                      next[idx] = { ...next[idx], institution: e.target.value };
                                      setEditFormData({ ...editFormData, courses: next });
                                    }}
                                    placeholder="Ex: SEJUVIR / SENAI / IFMA"
                                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                                  />
                                </div>
                                <div className="sm:col-span-2">
                                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Carga Horária</label>
                                  <input
                                    type="text"
                                    value={crs.hours || ""}
                                    onChange={(e) => {
                                      const next = [...editFormData.courses];
                                      next[idx] = { ...next[idx], hours: e.target.value };
                                      setEditFormData({ ...editFormData, courses: next });
                                    }}
                                    placeholder="Ex: 40h"
                                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                                  />
                                </div>
                                <div className="sm:col-span-1 flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = editFormData.courses.filter((_: any, i: number) => i !== idx);
                                      setEditFormData({ ...editFormData, courses: next });
                                    }}
                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Subseção de Idiomas */}
                        <div className="pt-3 border-t border-slate-200 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-slate-800">🌎 Idiomas no Currículo:</span>
                            <div className="flex flex-wrap gap-1.5">
                              {[
                                { name: "Português", level: "Nativo" },
                                { name: "Inglês", level: "Básico" },
                                { name: "Espanhol", level: "Básico" },
                              ].map((lg, i) => (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() => {
                                    const current = Array.isArray(editFormData.languages) ? editFormData.languages : [];
                                    if (!current.some((l: any) => l.name?.toLowerCase() === lg.name.toLowerCase())) {
                                      setEditFormData({ ...editFormData, languages: [...current, lg] });
                                    }
                                  }}
                                  className="px-2.5 py-1 bg-slate-100 hover:bg-blue-50 text-slate-700 border border-slate-300 rounded-lg text-[11px] font-bold cursor-pointer"
                                >
                                  + {lg.name} ({lg.level})
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  setEditFormData({
                                    ...editFormData,
                                    languages: [
                                      ...(Array.isArray(editFormData.languages) ? editFormData.languages : []),
                                      { name: "", level: "Básico" },
                                    ],
                                  })
                                }
                                className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-[#0647F7] border border-blue-200 rounded-lg text-[11px] font-extrabold cursor-pointer"
                              >
                                + Outro Idioma
                              </button>
                            </div>
                          </div>

                          {Array.isArray(editFormData.languages) && editFormData.languages.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {editFormData.languages.map((lang: any, idx: number) => (
                                <div key={idx} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={lang.name || ""}
                                    onChange={(e) => {
                                      const next = [...editFormData.languages];
                                      next[idx] = { ...next[idx], name: e.target.value };
                                      setEditFormData({ ...editFormData, languages: next });
                                    }}
                                    placeholder="Idioma (Ex: Inglês)"
                                    className="flex-1 px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold"
                                  />
                                  <select
                                    value={lang.level || "Básico"}
                                    onChange={(e) => {
                                      const next = [...editFormData.languages];
                                      next[idx] = { ...next[idx], level: e.target.value };
                                      setEditFormData({ ...editFormData, languages: next });
                                    }}
                                    className="px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold"
                                  >
                                    <option value="Nativo">Nativo</option>
                                    <option value="Básico">Básico</option>
                                    <option value="Intermediário">Intermediário</option>
                                    <option value="Avançado">Avançado</option>
                                  </select>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = editFormData.languages.filter((_: any, i: number) => i !== idx);
                                      setEditFormData({ ...editFormData, languages: next });
                                    }}
                                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* BARRA DE SALVAMENTO E DOWNLOAD */}
                      <div className="pt-4 border-t-2 border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
                          <button
                            type="submit"
                            disabled={savingEditProfile}
                            className="flex-1 py-4 px-5 bg-[#0647F7] hover:bg-blue-700 text-white font-black text-sm rounded-2xl border-2 border-slate-900 shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                          >
                            <Save className="w-4 h-4 text-[#FFD21A]" />
                            <span>{savingEditProfile ? "Salvando Alterações..." : "💾 Salvar Alterações no Meu Currículo"}</span>
                          </button>

                          <button
                            type="button"
                            disabled={savingEditProfile}
                            onClick={(e) => handleSaveEditedProfile(e as any, true)}
                            className="py-4 px-5 bg-[#166534] hover:bg-green-800 text-white font-black text-xs rounded-2xl border-2 border-slate-900 shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                          >
                            <Download className="w-4 h-4 text-[#FFD21A]" />
                            <span>Salvar & Baixar Novo PDF</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={handleOpenDeleteMyOwnProfile}
                          className="py-3.5 px-4 bg-red-50 hover:bg-red-600 text-red-700 hover:text-white font-extrabold text-xs rounded-2xl border border-red-300 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Excluir Meu Cadastro</span>
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  /* ==============================================================
                     MODO VISUALIZAÇÃO COMPLETA DO CURRÍCULO DO JOVEM
                     ============================================================== */
                  <div className="bg-white p-6 sm:p-8 rounded-3xl border-2 border-slate-900 sticker-shadow-sm space-y-6 text-left">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                      <div>
                        <h3 className="text-base font-black text-slate-900">Visão Completa do Seu Currículo</h3>
                        <p className="text-xs text-slate-500">
                          Confira todas as informações que aparecem na sua folha A4 e no Banco de Talentos.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsEditingMyProfile(true)}
                        className="px-4 py-2 bg-[#0647F7] hover:bg-blue-700 text-white text-xs font-extrabold rounded-xl flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#FFD21A]" />
                        <span>Editar ou Adicionar Informações</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
                      <div>
                        <span className="text-slate-400 font-bold block uppercase text-[10px]">E-mail de Login</span>
                        <span className="font-bold text-slate-900 break-all">{myProfile.email}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold block uppercase text-[10px]">WhatsApp</span>
                        <span className="font-bold text-slate-900">{myProfile.phone || "Não informado"}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold block uppercase text-[10px]">Bairro / Endereço</span>
                        <span className="font-bold text-slate-900">
                          {myProfile.street ? `${myProfile.street} - ` : ""}
                          {myProfile.neighborhood || "Centro"}, Carutapera - MA
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold block uppercase text-[10px]">Área de Atuação</span>
                        <span className="font-bold text-[#0647F7]">{myProfile.area}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold block uppercase text-[10px]">Turno / Disponibilidade</span>
                        <span className="font-bold text-emerald-700">
                          {myProfile.shift_preference || "Horário Comercial"} ({myProfile.availability || "Disponível"})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold block uppercase text-[10px]">Estado Civil / CNH</span>
                        <span className="font-bold text-slate-900">
                          {myProfile.marital_status || "Solteiro(a)"} • CNH: {myProfile.cnh || "Não possui"}
                        </span>
                      </div>
                    </div>

                    {myProfile.bio && (
                      <div>
                        <span className="text-slate-400 font-bold block uppercase text-[10px] mb-1">Apresentação Profissional</span>
                        <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                          {myProfile.bio}
                        </p>
                      </div>
                    )}

                    {/* Escolaridade */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 font-bold uppercase text-[10px]">Escolaridade & Formação</span>
                        <button
                          type="button"
                          onClick={() => setIsEditingMyProfile(true)}
                          className="text-[11px] font-bold text-[#0647F7] hover:underline cursor-pointer"
                        >
                          + Editar Escolaridade
                        </button>
                      </div>
                      {Array.isArray(myProfile.education) && myProfile.education.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {myProfile.education.map((ed: any, idx: number) => (
                            <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                              <p className="font-extrabold text-slate-900">{ed.degree || "Ensino Médio"}</p>
                              <p className="text-slate-600">{ed.institution || "Escola em Carutapera"}</p>
                              {ed.period && <p className="text-[11px] font-bold text-[#0647F7] mt-0.5">{ed.period}</p>}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 italic">Nenhuma escolaridade informada.</p>
                      )}
                    </div>

                    {/* Habilidades */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 font-bold uppercase text-[10px]">Qualidades & Habilidades</span>
                        <button
                          type="button"
                          onClick={() => setIsEditingMyProfile(true)}
                          className="text-[11px] font-bold text-[#0647F7] hover:underline cursor-pointer"
                        >
                          + Adicionar Qualidades
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {Array.isArray(myProfile.skills) &&
                          myProfile.skills
                            .filter((s: any) => typeof s === "string" && s.trim())
                            .map((sk: string, idx: number) => (
                              <span
                                key={idx}
                                className="px-3 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-lg text-xs font-bold"
                              >
                                ✓ {sk}
                              </span>
                            ))}
                      </div>
                    </div>

                    {/* Experiências e Cursos */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-bold uppercase text-[10px]">Experiências de Trabalho</span>
                          <button
                            type="button"
                            onClick={() => setIsEditingMyProfile(true)}
                            className="text-[11px] font-bold text-[#0647F7] hover:underline cursor-pointer"
                          >
                            + Adicionar Experiência
                          </button>
                        </div>
                        {Array.isArray(myProfile.experiences) &&
                        myProfile.experiences.filter((x: any) => x.company || x.role).length > 0 ? (
                          <div className="space-y-2">
                            {myProfile.experiences
                              .filter((x: any) => x.company || x.role)
                              .map((exp: any, idx: number) => (
                                <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                                  <p className="font-extrabold text-slate-900">{exp.role}</p>
                                  <p className="text-[#0647F7] font-bold">{exp.company}</p>
                                  {exp.period && <p className="text-[11px] text-slate-500">{exp.period}</p>}
                                  {exp.description && <p className="text-slate-600 mt-1">{exp.description}</p>}
                                </div>
                              ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200">
                            🌟 Em busca do Primeiro Emprego / Jovem Aprendiz
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 font-bold uppercase text-[10px]">Cursos & Qualificações</span>
                          <button
                            type="button"
                            onClick={() => setIsEditingMyProfile(true)}
                            className="text-[11px] font-bold text-[#0647F7] hover:underline cursor-pointer"
                          >
                            + Adicionar Cursos
                          </button>
                        </div>
                        {Array.isArray(myProfile.courses) && myProfile.courses.filter((c: any) => c.name).length > 0 ? (
                          <div className="space-y-2">
                            {myProfile.courses
                              .filter((c: any) => c.name)
                              .map((crs: any, idx: number) => (
                                <div key={idx} className="p-3 bg-amber-50/60 rounded-xl border border-amber-200 text-xs">
                                  <p className="font-extrabold text-slate-900">{crs.name}</p>
                                  <p className="text-[11px] text-slate-600">
                                    {crs.institution || "Certificado"} {crs.hours ? `• ${crs.hours}` : ""}
                                  </p>
                                </div>
                              ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200">
                            Nenhum curso extra adicionado ainda. Clique em "Editar" para incluir!
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Rodapé de Controle de Privacidade e Exclusão do Próprio Cadastro */}
                    <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <p className="text-[11px] text-slate-500">
                        🔒 <strong>Controle de Dados:</strong> Você tem total autonomia para atualizar ou remover definitivamente seu currículo do portal a qualquer momento.
                      </p>
                      <button
                        type="button"
                        onClick={handleOpenDeleteMyOwnProfile}
                        className="px-4 py-2.5 bg-red-50 hover:bg-red-600 text-red-700 hover:text-white font-extrabold text-xs rounded-xl border border-red-300 transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Excluir Meu Cadastro do Sistema</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 6: PAINEL SEJUVIR (ADMIN) */}
        {tab === "sejuvir" && isSejuvirAdmin && (
          <div className="py-10 max-w-7xl mx-auto px-4 space-y-8">
            <div className="bg-white p-6 sm:p-8 rounded-3xl border-2 border-slate-900 sticker-shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-black uppercase text-amber-900 bg-[#FFD21A] border border-slate-900 px-3 py-1 rounded-full">
                  Painel de Gestão Municipal • SEJUVIR
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
                  SEJUVIR • GESTÃO DO BANCO DE TALENTOS
                </h2>
                <p className="text-xs text-slate-600">
                  Prefeitura Municipal de Carutapera - MA • Sincronizado com Firebase Firestore
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setTab("talentos")}
                  className="px-4 py-2.5 bg-[#0647F7] hover:bg-blue-700 text-white font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <Search className="w-3.5 h-3.5 text-[#FFD21A]" />
                  <span>Ver Grade de Talentos</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenCreateCompanyModal}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5 text-[#FFD21A]" />
                  <span>Cadastrar Empresa</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    loadCandidates();
                    loadAdminCompanies();
                    showToast("Banco de Talentos e Empresas sincronizados!");
                  }}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl cursor-pointer"
                >
                  {loadingCandidates || loadingAdminCompanies ? "Sincronizando..." : "Sincronizar Agora"}
                </button>
                <button
                  type="button"
                  onClick={handleClearAllCandidates}
                  className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs rounded-xl cursor-pointer flex items-center gap-1.5 transition-colors"
                  title="Remove todos os cadastros de testes e deixa o sistema 100% limpo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Zerar Banco de Testes</span>
                </button>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                <span className="text-xs font-black uppercase text-slate-400">Total de Currículos</span>
                <p className="text-3xl font-black text-slate-900 mt-2">{candidates.length}</p>
                <span className="text-[11px] text-emerald-600 font-bold">
                  Visíveis para Empresas e SEJUVIR {lastTalentSyncTime ? `• ${lastTalentSyncTime}` : ""}
                </span>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                <span className="text-xs font-black uppercase text-slate-400">Empresas Credenciadas</span>
                <p className="text-3xl font-black text-[#0647F7] mt-2">{adminCompanies.length}</p>
                <span className="text-[11px] text-slate-500 font-bold">Contas empresariais ativas</span>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                <span className="text-xs font-black uppercase text-slate-400">Geração de PDF & Cadastro</span>
                <p className="text-3xl font-black text-[#0647F7] mt-2">&lt; 25ms</p>
                <span className="text-[11px] text-slate-500 font-bold">Processamento Assíncrono Instantâneo</span>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                <span className="text-xs font-black uppercase text-slate-400">Nuvem Alta Disponibilidade</span>
                <p className="text-3xl font-black text-emerald-600 mt-2">Ativo 24/7</p>
                <span className="text-[11px] text-emerald-600 font-bold">Firebase Cloud Firestore</span>
              </div>
            </div>

            {/* Candidates Management Table with Live Filter */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">Gerenciamento de Currículos Cadastrados</h3>
                  <span className="text-xs text-slate-500">
                    Exibindo {filteredCandidates.length} de {candidates.length} currículos no sistema
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Filtrar jovem por nome, cargo, bairro..."
                      value={candidateSearch}
                      onChange={(e) => setCandidateSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:border-[#0647F7] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <select
                    value={candidateAreaFilter}
                    onChange={(e) => setCandidateAreaFilter(e.target.value)}
                    className="py-2 px-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
                  >
                    <option value="todos">Todas as Áreas</option>
                    <option value="Comércio e Vendas">Comércio e Vendas</option>
                    <option value="Administração e Escritório">Administração</option>
                    <option value="Saúde e Farmácia">Saúde e Farmácia</option>
                    <option value="Alimentação e Gastronomia">Alimentação</option>
                    <option value="Logística e Estoque">Logística</option>
                    <option value="Tecnologia e Informática">Tecnologia</option>
                    <option value="Serviços Gerais e Apoio">Serviços Gerais</option>
                  </select>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-black uppercase text-[10px] border-b">
                    <tr>
                      <th className="py-3 px-4">Foto & Jovem</th>
                      <th className="py-3 px-4">Cargo / Área</th>
                      <th className="py-3 px-4">Contato / WhatsApp</th>
                      <th className="py-3 px-4">Bairro / Turno</th>
                      <th className="py-3 px-4 text-right">Ações SEJUVIR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCandidates.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400 font-semibold">
                          Nenhum currículo encontrado.
                        </td>
                      </tr>
                    ) : (
                      filteredCandidates.map((cand) => (
                        <tr key={cand.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-9 h-11 rounded-lg bg-blue-50 overflow-hidden flex-shrink-0 flex items-center justify-center border border-slate-200">
                                {cand.photo_url ? (
                                  <img src={cand.photo_url} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <User className="w-4 h-4 text-[#0647F7]" />
                                )}
                              </div>
                              <div>
                                <button
                                  type="button"
                                  onClick={() => setSelectedCandidate(cand)}
                                  className="font-black text-slate-900 hover:text-[#0647F7] text-left cursor-pointer block"
                                >
                                  {cand.full_name}
                                </button>
                                <span className="text-[10px] text-slate-400">{cand.email}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            <span className="font-bold text-slate-800 block">{cand.title}</span>
                            <span className="text-[10px] font-bold text-[#0647F7]">{cand.area}</span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-700">
                            {cand.phone ? (
                              <a
                                href={`https://wa.me/55${String(cand.phone).replace(/\D/g, "")}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-emerald-700 hover:underline font-bold"
                              >
                                {cand.phone}
                              </a>
                            ) : (
                              cand.email
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            <span className="font-semibold block">{cand.neighborhood || "Centro"}</span>
                            <span className="text-[10px] text-slate-400">{cand.shift_preference || "Comercial"}</span>
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedCandidate(cand)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Ver</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenCredentialsModal(cand)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold rounded-lg cursor-pointer transition-colors"
                              title="Configurar e-mail Google e contato deste jovem"
                            >
                              <Key className="w-3.5 h-3.5 text-amber-700" />
                              <span>Acesso</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadPdfClient(cand)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold rounded-lg cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCandidate(cand.id, cand.full_name)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 font-bold rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Excluir</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Companies Management Table (Admin Principal SEJUVIR) */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#0647F7]" />
                    <span>Gerenciamento de Empresas Credenciadas</span>
                  </h3>
                  <span className="text-xs text-slate-500">
                    Exibindo {filteredAdminCompanies.length} de {adminCompanies.length} empresas cadastradas • Cadastre, edite dados, e-mail Google ou exclua
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Buscar empresa por nome, e-mail, CNPJ..."
                      value={companySearch}
                      onChange={(e) => setCompanySearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:border-[#0647F7] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenCreateCompanyModal}
                    className="px-4 py-2 bg-[#0647F7] hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#FFD21A]" />
                    <span>Nova Empresa</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-black uppercase text-[10px] border-b">
                    <tr>
                      <th className="py-3 px-4">Empresa & E-mail de Login</th>
                      <th className="py-3 px-4">Segmento / CNPJ</th>
                      <th className="py-3 px-4">Responsável & WhatsApp</th>
                      <th className="py-3 px-4 text-right">Ações SEJUVIR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loadingAdminCompanies && adminCompanies.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400 font-semibold">
                          Carregando empresas cadastradas...
                        </td>
                      </tr>
                    ) : filteredAdminCompanies.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400 font-semibold">
                          Nenhuma empresa cadastrada encontrada. Clique em &quot;Nova Empresa&quot; para adicionar.
                        </td>
                      </tr>
                    ) : (
                      filteredAdminCompanies.map((comp) => (
                        <tr key={comp.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0647F7] flex items-center justify-center border border-blue-200 shrink-0">
                                <Building2 className="w-4 h-4" />
                              </div>
                              <div>
                                <span className="font-black text-slate-900 block">{comp.company_name}</span>
                                <span className="text-[11px] font-semibold text-[#0647F7] break-all">{comp.email}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            <span className="font-bold text-slate-800 block">{comp.segment || "Comércio Varejista"}</span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {comp.cnpj ? `CNPJ: ${comp.cnpj}` : "CNPJ não informado"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">
                            <span className="font-bold block">{comp.representative_name || "Responsável não informado"}</span>
                            {comp.phone ? (
                              <a
                                href={`https://wa.me/55${String(comp.phone).replace(/\D/g, "")}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[11px] font-mono text-emerald-700 hover:underline font-bold"
                              >
                                {comp.phone}
                              </a>
                            ) : (
                              <span className="text-[10px] text-slate-400">WhatsApp não informado</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleOpenAdminCompanyResetModal(comp)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#0647F7] border border-blue-200 font-bold rounded-lg cursor-pointer transition-colors"
                              title="Redefinir senha ou gerar senha temporária para esta empresa"
                            >
                              <Key className="w-3.5 h-3.5" />
                              <span>Redefinir senha</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEditCompanyModal(comp)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold rounded-lg cursor-pointer transition-colors"
                              title="Editar dados e e-mail Google desta empresa"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-amber-700" />
                              <span>Editar</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteCompanyTarget(comp)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 font-bold rounded-lg cursor-pointer"
                              title="Excluir esta empresa"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Excluir</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Gerenciamento Geral de Vagas (Admin SEJUVIR) */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-[#0647F7]" />
                    <span>Gerenciamento de Vagas Publicadas (SEJUVIR)</span>
                  </h3>
                  <span className="text-xs text-slate-500">
                    {companyJobs.length} vagas registradas • Pause com registro de motivo, libere restrições ou gerencie todas as vagas
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openNewJobModal}
                    className="px-4 py-2 bg-[#0647F7] hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl cursor-pointer flex items-center gap-1.5 whitespace-nowrap juv-interactive"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#FFD21A]" />
                    <span>Publicar Nova Vaga</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-black uppercase text-[10px] border-b">
                    <tr>
                      <th className="py-3 px-4">Vaga & Empresa</th>
                      <th className="py-3 px-4">Local & Modalidade</th>
                      <th className="py-3 px-4">Status & Candidaturas</th>
                      <th className="py-3 px-4 text-right">Ações SEJUVIR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loadingCompanyJobs && companyJobs.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400 font-semibold">
                          Carregando vagas...
                        </td>
                      </tr>
                    ) : companyJobs.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-slate-400 font-semibold">
                          Nenhuma vaga cadastrada até o momento.
                        </td>
                      </tr>
                    ) : (
                      companyJobs.map((job: any) => (
                        <tr key={job.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3.5 px-4">
                            <span className="font-black text-slate-900 block">{job.title}</span>
                            <span className="text-[11px] font-semibold text-[#0647F7] block">{job.company_name}</span>
                            {job.paused_by_admin && job.status === "pausada" && (
                              <span className="inline-block mt-1 px-2 py-0.5 bg-red-50 border border-red-200 text-red-800 rounded text-[10px] font-bold">
                                Intervenção SEJUVIR{job.pause_reason ? `: ${job.pause_reason}` : ""}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            <span className="font-bold block">{formatJobLocationLabel(job)}</span>
                            <span className="text-[10px] text-slate-400">
                              {formatModalityLabel(job.modality)} • {job.opportunity_type || "Emprego"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase inline-block ${
                                job.status === "publicada"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : job.status === "pausada"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-200 text-slate-700"
                              }`}
                            >
                              {job.status}
                            </span>
                            <span className="block text-[11px] text-slate-500 font-semibold mt-1">
                              {job.applications_count || 0} candidatura(s)
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => loadJobApplicants(job)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#0647F7] font-bold rounded-lg cursor-pointer"
                            >
                              <Users className="w-3.5 h-3.5" />
                              <span>Candidatos ({job.applications_count || 0})</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditJobModal(job)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Editar</span>
                            </button>
                            {job.status === "publicada" ? (
                              <button
                                type="button"
                                onClick={() => handleChangeJobStatus(job.id, "pausada")}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold rounded-lg cursor-pointer"
                              >
                                <PauseCircle className="w-3.5 h-3.5" />
                                <span>Pausar</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleChangeJobStatus(job.id, "publicada")}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold rounded-lg cursor-pointer"
                              >
                                <PlayCircle className="w-3.5 h-3.5" />
                                <span>{job.paused_by_admin ? "Liberar / Reativar" : "Reativar"}</span>
                              </button>
                            )}
                            {job.status !== "encerrada" && (
                              <button
                                type="button"
                                onClick={() => handleChangeJobStatus(job.id, "encerrada")}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg cursor-pointer"
                              >
                                <span>Encerrar</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setDeleteJobTarget(job)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 font-bold rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Excluir</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ROYAL BLUE WAVY FOOTER (Directly inspired by reference image footer + sticky note) */}
      <footer className="bg-[#0647F7] text-white mt-16 border-t-3 border-slate-900 pb-20 md:pb-12 pt-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-start text-left">
          {/* Col 1: Official Juvrrículo Brand Identity Lockup + Tagline */}
          <div className="md:col-span-4 space-y-3">
            <div className="flex items-center gap-3">
              <JuvrriculoWordmark layout="horizontal" theme="dark" size="md" showSublabel={true} />
            </div>
            <p className="text-xs text-blue-100 leading-relaxed max-w-xs">
              Plataforma oficial da Secretaria Municipal de Juventude e Igualdade Racial (SEJUVIR) para empregabilidade e inclusão da juventude de Carutapera - MA.
            </p>
            <div className="pt-1 flex items-center gap-3">
              <JuvrriculoWordmark layout="red-stamp" />
            </div>
            <p className="text-[11px] text-blue-200 pt-1">
              © {new Date().getFullYear()} Juvrrículo · SEJUVIR Carutapera. Todos os direitos reservados.
            </p>
          </div>

          {/* Col 2: Navigation Links */}
          <div className="md:col-span-3 space-y-2.5 text-xs">
            <h4 className="font-display font-extrabold uppercase tracking-wider text-[#FFD21A]">
              NAVEGAR
            </h4>
            <ul className="space-y-1.5 font-semibold text-blue-100">
              <li>
                <button type="button" onClick={() => setTab("inicio")} className="hover:text-white cursor-pointer">
                  Início
                </button>
              </li>
              {!currentUser && (
                <li>
                  <button type="button" onClick={() => setTab("cadastro")} className="hover:text-white cursor-pointer">
                    Cadastrar Currículo
                  </button>
                </li>
              )}
              <li>
                <button type="button" onClick={() => setTab("empresas")} className="hover:text-white cursor-pointer">
                  Área da Empresa
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setLoginModalOpen(true)} className="hover:text-white cursor-pointer">
                  Entrar na Conta
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Institutional Info */}
          <div className="md:col-span-2 space-y-2.5 text-xs">
            <h4 className="font-display font-extrabold uppercase tracking-wider text-[#FFD21A]">
              INSTITUCIONAL
            </h4>
            <ul className="space-y-1.5 text-blue-100 font-medium">
              <li className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#FFD21A] shrink-0" />
                <span>Carutapera - MA</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#FFD21A] shrink-0" />
                <span>SEJUVIR Oficial</span>
              </li>
              <li className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#FFD21A] shrink-0" />
                <span>PDF Padrão A4</span>
              </li>
            </ul>
          </div>

          {/* Col 4: Tilted White Sticky Note ("THANKS FOR STOPPING BY! ♡") */}
          <div className="md:col-span-3 flex justify-start md:justify-end">
            <div className="bg-white text-slate-900 p-4 rounded-xl border-2 border-slate-900 sticker-shadow rotate-2 max-w-[220px] w-full relative">
              <div className="w-10 h-3.5 bg-[#FF3B1D] border border-slate-900 mx-auto -mt-6 mb-2 -rotate-3" />
              <p className="font-display font-extrabold text-sm uppercase leading-tight text-slate-900">
                QUEM AMA CUIDA! ♡
                <span className="block text-xs text-[#0647F7] mt-0.5">CARUTAPERA - MA</span>
              </p>
            </div>
          </div>
        </div>
      </footer>

      {/* MODAL 1: CONFIRMAÇÃO DE CADASTRO DO JOVEM COM CREDENCIAIS E DOWNLOAD DIRETO */}
      {confirmationModal && confirmationModal.open && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmationModal(null);
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div className="relative bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-8 max-w-lg w-full text-center space-y-6">
            {/* Top Right Close Button */}
            <button
              type="button"
              onClick={() => setConfirmationModal(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 font-black text-base flex items-center justify-center transition-all cursor-pointer shadow-xs border border-slate-300"
              title="Fechar Janela"
            >
              <X className="w-5 h-5" />
            </button>

            {confirmationModal.photoUrl ? (
              <div className="w-20 h-24 rounded-2xl overflow-hidden border-2 border-[#0647F7] shadow-sm mx-auto">
                <img src={confirmationModal.photoUrl} alt="Foto" className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className="mx-auto flex items-center justify-center">
                <JuvrriculoMarkSvg className="w-20 h-20" variant="blue-circle" />
              </div>
            )}

            <div className="space-y-2">
              <span className="text-xs font-black uppercase tracking-wider bg-green-100 text-green-800 px-3 py-1 rounded-full border border-green-600">
                🎉 Cadastro Concluído com Sucesso!
              </span>
              <h2 className="text-2xl font-black text-slate-900">Parabéns, {confirmationModal.name}!</h2>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">
                Seu currículo oficial já está disponível no Banco de Talentos. Sempre que quiser editar ou baixar novas versões em PDF, basta entrar com seu e-mail e senha (ou conta Google)!
              </p>
            </div>

            <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 p-3 rounded-2xl text-xs flex items-center gap-2.5">
              <span className="text-lg flex-shrink-0">📥</span>
              <span className="text-left font-bold leading-tight">
                Uma cópia oficial em PDF com foto e todas as informações foi <strong>baixada automaticamente</strong> no seu aparelho! Caso o download não tenha começado, clique no botão verde abaixo.
              </span>
            </div>

            {/* Account Summary Card */}
            <div className="bg-blue-50/70 p-5 rounded-2xl border-2 border-blue-200 text-left space-y-2 relative">
              <div className="flex items-center justify-between border-b border-blue-200 pb-2">
                <span className="text-xs font-black uppercase text-[#0647F7] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Conta de Acesso</span>
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(
                      `Portal: Juvrrículo SEJUVIR Carutapera\nE-mail de acesso: ${confirmationModal.email}`
                    );
                    setCopiedCredentials(true);
                    setTimeout(() => setCopiedCredentials(false), 3000);
                  }}
                  className="px-3 py-1.5 bg-white text-xs font-black rounded-lg border border-blue-300 hover:border-blue-600 text-blue-700 flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  {copiedCredentials ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCredentials ? "Copiado!" : "Copiar E-mail"}</span>
                </button>
              </div>

              <div>
                <p className="text-[10px] font-black uppercase text-slate-500">E-mail de Acesso:</p>
                <p className="text-sm font-black text-slate-900 break-all">{confirmationModal.email}</p>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-1">
              {confirmationModal.pendingJobId && (
                <button
                  type="button"
                  onClick={() => {
                    const targetId = confirmationModal.pendingJobId!;
                    setConfirmationModal(null);
                    setTab("vagas");
                    setCompanyTabSub("mural");
                    openJobDetailLive(targetId);
                  }}
                  className="w-full py-3.5 bg-[#FFD21A] hover:bg-amber-300 text-slate-900 font-black text-sm rounded-2xl border-2 border-slate-900 sticker-shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer juv-interactive"
                >
                  <Briefcase className="w-5 h-5" />
                  <span>Voltar para a vaga escolhida</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleDownloadPdfClient(confirmationModal.profileData || { full_name: confirmationModal.name, email: confirmationModal.email, photo_url: confirmationModal.photoUrl })}
                className="w-full py-3.5 bg-[#166534] hover:bg-green-800 text-white font-black text-sm rounded-2xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-5 h-5 text-[#FFD21A]" />
                <span>📥 Baixar Novamente Cópia em PDF</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setConfirmationModal(null);
                  setTab("meu_curriculo");
                  setIsEditingMyProfile(false);
                }}
                className="w-full py-3 bg-[#0647F7] hover:bg-blue-700 text-white font-black text-sm rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>👉 Ver e Editar Meu Currículo</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmationModal(null)}
                className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-sm rounded-2xl border border-slate-300 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>✕ Fechar Janela de Confirmação</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: DETALHES COMPLETOS DO CANDIDATO */}
      {selectedCandidate && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedCandidate(null);
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div className="relative bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-6">
            <button
              onClick={() => setSelectedCandidate(null)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-start gap-4 border-b pb-4">
              <div className="w-20 h-24 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                {selectedCandidate.photo_url ? (
                  <img src={selectedCandidate.photo_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-10 h-10 text-slate-300" />
                )}
              </div>
              <div className="flex-1">
                <span className="text-[10px] font-black uppercase text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md">
                  {selectedCandidate.area || "Geral"}
                </span>
                <h2 className="text-2xl font-black text-slate-900 mt-1">{selectedCandidate.full_name}</h2>
                <p className="text-sm font-bold text-[#0647F7]">{selectedCandidate.title}</p>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{selectedCandidate.neighborhood ? `${selectedCandidate.neighborhood}, Carutapera - MA` : "Carutapera - MA"}</span>
                </p>
              </div>
            </div>

            {/* Dados Pessoais & Disponibilidade */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block">WhatsApp</span>
                <span className="font-bold text-slate-900">{selectedCandidate.phone || "Não informado"}</span>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block">E-mail</span>
                <span className="font-bold text-slate-900 break-all">{selectedCandidate.email || "Não informado"}</span>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block">Turno / Disponibilidade</span>
                <span className="font-bold text-emerald-700">
                  {selectedCandidate.shift_preference || "Horário Comercial"} ({selectedCandidate.availability || "Disponível"})
                </span>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block">Estado Civil / Idade</span>
                <span className="font-bold text-slate-800">
                  {selectedCandidate.marital_status || "Solteiro(a)"}
                  {selectedCandidate.birth_date && calculateAge(selectedCandidate.birth_date) !== null
                    ? ` • ${calculateAge(selectedCandidate.birth_date)} anos`
                    : ""}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block">CNH</span>
                <span className="font-bold text-slate-800">{selectedCandidate.cnh || "Não possui"}</span>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block">Endereço / Bairro</span>
                <span className="font-bold text-slate-800">
                  {selectedCandidate.street ? `${selectedCandidate.street} - ` : ""}
                  {selectedCandidate.neighborhood || "Centro"}
                </span>
              </div>
            </div>

            {/* Bio */}
            {selectedCandidate.bio && (
              <div className="space-y-1">
                <h4 className="text-xs font-black uppercase text-slate-500">Objetivo & Apresentação Profissional</h4>
                <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  {selectedCandidate.bio}
                </p>
              </div>
            )}

            {/* Formação Escolar */}
            {selectedCandidate.education && Array.isArray(selectedCandidate.education) && selectedCandidate.education.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-black uppercase text-slate-500 flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-[#0647F7]" />
                  <span>Formação Escolar & Acadêmica</span>
                </h4>
                <div className="space-y-1.5">
                  {selectedCandidate.education.map((edu: any, idx: number) => (
                    <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex justify-between">
                      <div>
                        <p className="font-bold text-slate-900">{edu.degree || "Ensino Médio"}</p>
                        <p className="text-slate-600">{edu.institution || "Instituição de Ensino"}</p>
                      </div>
                      {edu.period && <span className="text-[11px] font-bold text-[#0647F7]">{edu.period}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Cursos Complementares */}
            {selectedCandidate.courses && Array.isArray(selectedCandidate.courses) && selectedCandidate.courses.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-black uppercase text-slate-500 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-[#0647F7]" />
                  <span>Cursos e Qualificações</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedCandidate.courses.map((crs: any, idx: number) => (
                    <div key={idx} className="p-2.5 bg-amber-50/70 rounded-xl border border-amber-200 text-xs">
                      <p className="font-bold text-slate-900">{crs.name}</p>
                      <p className="text-[11px] text-slate-600">
                        {crs.institution || "Certificado"} {crs.hours ? `• ${crs.hours}` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Experiência Profissional */}
            {selectedCandidate.experiences && Array.isArray(selectedCandidate.experiences) && selectedCandidate.experiences.filter((x: any) => x.company || x.role).length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-black uppercase text-slate-500 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-[#0647F7]" />
                  <span>Histórico Profissional</span>
                </h4>
                <div className="space-y-2">
                  {selectedCandidate.experiences
                    .filter((x: any) => x.company || x.role)
                    .map((exp: any, idx: number) => (
                      <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                        <div className="flex justify-between">
                          <span className="font-bold text-slate-900">{exp.role}</span>
                          {exp.period && <span className="text-[11px] text-slate-500 font-semibold">{exp.period}</span>}
                        </div>
                        <p className="font-semibold text-[#0647F7]">{exp.company}</p>
                        {exp.description && <p className="text-slate-600">{exp.description}</p>}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Skills */}
            {selectedCandidate.skills && Array.isArray(selectedCandidate.skills) && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-black uppercase text-slate-500">Habilidades & Competências</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCandidate.skills
                    .filter((s: any) => typeof s === "string" && s.trim())
                    .map((s: string, idx: number) => (
                      <span key={idx} className="text-xs font-bold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-lg border border-blue-200">
                        {s}
                      </span>
                    ))}
                </div>
              </div>
            )}

            {/* Actions for Company & SEJUVIR */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {selectedCandidate.phone && (
                  <a
                    href={`https://wa.me/55${String(selectedCandidate.phone || "").replace(/\D/g, "")}?text=${encodeURIComponent(
                      `Olá ${selectedCandidate.full_name}, sou da empresa ${currentUser?.name || "credenciada"} no Juvrrículo (SEJUVIR Carutapera). Vimos seu perfil e temos interesse!`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="py-3 px-3 bg-[#166534] hover:bg-green-800 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <Phone className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                )}

                {selectedCandidate.email && (
                  <a
                    href={`mailto:${selectedCandidate.email}?subject=${encodeURIComponent("Oportunidade de Trabalho - Juvrrículo SEJUVIR")}`}
                    className="py-3 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <Mail className="w-4 h-4 text-[#0647F7]" />
                    <span>Enviar E-mail</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => handleDownloadPdfClient(selectedCandidate)}
                  className="py-3 px-3 bg-[#0647F7] hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#FFD21A]" />
                  <span>Baixar PDF</span>
                </button>
              </div>

              {/* SEJUVIR DELETE BUTTON IN MODAL (EMPRESAS NÃO VEEM) */}
              {isSejuvirAdmin && (
                <button
                  type="button"
                  onClick={() => handleDeleteCandidate(selectedCandidate.id, selectedCandidate.full_name)}
                  className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white text-xs font-black rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>🗑️ Excluir este Currículo do Painel do SEJUVIR</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: LOGIN COM E-MAIL E SENHA OU GOOGLE */}
      {loginModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setLoginModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-8 max-w-md w-full space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-4">
              <div className="flex items-center gap-3">
                <JuvrriculoMarkSvg className="w-11 h-11 shrink-0" variant="blue-circle" />
                <div>
                  <h3 className="font-black text-xl text-slate-900">Entrar no Juvrrículo</h3>
                  <p className="text-xs text-slate-500">Jovens Candidatos, Empresas e Secretaria SEJUVIR</p>
                </div>
              </div>
              <button
                onClick={() => setLoginModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loginError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            {resetSentMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-start gap-2">
                <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{resetSentMsg}</span>
              </div>
            )}

            <form onSubmit={handleEmailPasswordSignIn} className="space-y-3.5 text-left">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  E-mail Cadastrado ou Login SEJUVIR
                </label>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="seuemail@gmail.com ou SEJUVIR"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:border-[#0647F7] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-extrabold text-slate-700">
                    Senha
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={sendingReset}
                    className="text-[11px] font-bold text-[#0647F7] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {sendingReset ? "Enviando..." : "Esqueci minha senha"}
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    placeholder="Digite sua senha"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 pr-10 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:border-[#0647F7] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    title={showLoginPassword ? "Ocultar senha" : "Mostrar senha"}
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={signingIn}
                className="w-full py-3.5 px-4 bg-[#0647F7] hover:bg-blue-700 text-white font-black text-sm rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Key className="w-4 h-4 text-[#FFD21A]" />
                <span>{signingIn ? "Entrando..." : "Entrar com E-mail e Senha"}</span>
              </button>
            </form>

            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-slate-200" />
              <span className="flex-shrink mx-3 text-[11px] font-bold uppercase text-slate-400">ou</span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={signingIn}
              className="w-full py-3 px-4 bg-white hover:bg-slate-50 text-slate-900 font-extrabold text-xs rounded-xl border-2 border-slate-300 hover:border-slate-900 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Lock className="w-4 h-4 text-[#0647F7]" />
              <span>{signingIn ? "Conectando..." : "Entrar com Conta Google"}</span>
            </button>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setLoginModalOpen(false);
                  setTab("cadastro");
                }}
                className="text-[#0647F7] hover:underline cursor-pointer"
              >
                Novo Jovem? Cadastrar Currículo →
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginModalOpen(false);
                  setTab("empresas");
                }}
                className="text-slate-600 hover:text-slate-900 hover:underline cursor-pointer"
              >
                Credenciar Empresa →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: CONFIGURAÇÃO DE E-MAIL E CONTATO DO JOVEM (ADMIN SEJUVIR) */}
      {editingCredentialsCand && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingCredentialsCand(null);
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div className="relative bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-8 max-w-lg w-full space-y-6">
            <button
              type="button"
              onClick={() => setEditingCredentialsCand(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 font-black text-base flex items-center justify-center transition-all cursor-pointer border border-slate-300"
              title="Fechar Janela"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center flex-shrink-0">
                <Key className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded-md">
                  Painel SEJUVIR • Gestão de Acesso
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1">Configurar E-mail e Acesso do Jovem</h3>
                <p className="text-xs text-slate-500">Candidato(a): <strong>{editingCredentialsCand.full_name}</strong></p>
              </div>
            </div>

            <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-3.5 text-xs text-blue-900 leading-relaxed">
              💡 <strong>Suporte ao Jovem:</strong> Atualize o e-mail e o WhatsApp do candidato abaixo. O jovem entra com esse e-mail e senha (ou Google) e pode receber um link para redefinir a senha diretamente por e-mail.
            </div>

            <form onSubmit={handleSaveCandidateCredentials} className="space-y-4 text-left">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nome Completo</label>
                <input
                  type="text"
                  required
                  value={credForm.name}
                  onChange={(e) => setCredForm({ ...credForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">E-mail de Acesso do Jovem *</label>
                <input
                  type="email"
                  required
                  value={credForm.email}
                  onChange={(e) => setCredForm({ ...credForm, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-blue-700 focus:bg-white focus:border-blue-600 focus:outline-none"
                  placeholder="jovem@gmail.com"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp / Telefone para Contato</label>
                <input
                  type="text"
                  value={credForm.phone}
                  onChange={(e) => setCredForm({ ...credForm, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  placeholder="(98) 98765-4321"
                />
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="submit"
                  disabled={savingCredentials}
                  className="w-full py-3 bg-[#0647F7] hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4 text-amber-300" />
                  <span>{savingCredentials ? "Salvando Alterações..." : "Salvar Dados no Firestore"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAdminSendResetLink(credForm.email, credForm.name)}
                  className="w-full py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Key className="w-3.5 h-3.5" />
                  <span>Enviar E-mail de Redefinição de Senha</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCandidateCredentials}
                    className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedCreds ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCreds ? "Copiado!" : "Copiar Instruções"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSendCredentialsViaWhatsApp}
                    className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Enviar no WhatsApp</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: BRAND IDENTITY OFICIAL DO JUVRRÍCULO */}
      {brandModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setBrandModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div className="relative bg-white rounded-3xl border-2 border-slate-900 sticker-shadow-lg p-5 sm:p-7 max-w-2xl w-full max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-3">
                <JuvrriculoMarkSvg className="w-10 h-10 shrink-0" variant="blue-circle" />
                <div className="text-left">
                  <h3 className="font-display font-extrabold text-lg text-slate-900 uppercase">
                    Brand Identity Oficial · Juvrrículo
                  </h3>
                  <p className="text-xs text-slate-500">
                    Identidade Visual Oficial do Portal da Juventude · SEJUVIR Carutapera - MA
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBrandModalOpen(false)}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer border border-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl border-2 border-slate-900 bg-white p-6 flex flex-col items-center justify-center space-y-3">
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400">
                Logo Principal Oficial
              </span>
              <img
                src={MAIN_LOGO_IMAGE_URL}
                alt="Logo Principal Oficial do Juvrrículo"
                className="max-h-44 w-auto object-contain block"
              />
            </div>

            <div className="rounded-2xl overflow-hidden border-2 border-slate-900 bg-[#FAF9F5]">
              <img
                src={BRAND_IDENTITY_IMAGE_URL}
                alt="Folha Completa de Brand Identity do Juvrrículo"
                className="w-full h-auto object-contain block"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <JuvrriculoWordmark layout="red-stamp" />
              <button
                type="button"
                onClick={() => setBrandModalOpen(false)}
                className="px-5 py-2.5 bg-[#0647F7] hover:bg-blue-700 text-white font-display font-extrabold text-xs uppercase rounded-xl border-2 border-slate-900 cursor-pointer"
              >
                Fechar Visualização
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: CONFIRMAÇÃO SEGURA DE EXCLUSÃO DE CADASTRO (PRÓPRIO JOVEM OU ADMIN SEJUVIR) */}
      {deleteModalTarget && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingProfile) setDeleteModalTarget(null);
          }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div className="bg-white rounded-3xl border-2 border-slate-900 sticker-shadow-lg p-6 sm:p-8 max-w-md w-full text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-red-100 text-red-600 border-2 border-red-300 flex items-center justify-center mx-auto">
              <Trash2 className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-black uppercase bg-red-100 text-red-800 px-3 py-1 rounded-full">
                {deleteModalTarget.isSelf ? "Exclusão do Seu Próprio Cadastro" : "Exclusão Administrativa • SEJUVIR"}
              </span>
              <h3 className="text-xl font-black text-slate-900">
                {deleteModalTarget.isSelf
                  ? "Deseja realmente excluir seu cadastro?"
                  : `Excluir currículo de "${deleteModalTarget.name}"?`}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {deleteModalTarget.isSelf ? (
                  <>
                    Esta ação removerá <strong>apenas o seu currículo ({deleteModalTarget.name})</strong> do Banco de Talentos e encerrará sua conta atual. Se quiser, você poderá se cadastrar novamente no futuro.
                  </>
                ) : (
                  <>
                    O currículo de <strong>{deleteModalTarget.name}</strong> será removido permanentemente do Banco de Talentos e do painel SEJUVIR.
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingProfile}
                onClick={() => setDeleteModalTarget(null)}
                className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs rounded-xl border border-slate-300 cursor-pointer"
              >
                Cancelar e Manter Currículo
              </button>
              <button
                type="button"
                disabled={deletingProfile}
                onClick={handleConfirmDeleteProfile}
                className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-black text-xs rounded-xl border-2 border-slate-900 cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                <span>{deletingProfile ? "Excluindo..." : "Sim, Excluir Agora"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7: CADASTRAR / EDITAR EMPRESA PELO ADMIN PRINCIPAL (SEJUVIR) */}
      {companyModalOpen && isSejuvirAdmin && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingAdminCompany) setCompanyModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div className="relative bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 sm:p-8 max-w-lg w-full max-h-[92vh] overflow-y-auto space-y-5">
            <button
              type="button"
              onClick={() => setCompanyModalOpen(false)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 font-black text-base flex items-center justify-center transition-all cursor-pointer border border-slate-300"
              title="Fechar Janela"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0647F7] flex items-center justify-center flex-shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
              <div className="text-left">
                <span className="text-[10px] font-black uppercase text-blue-900 bg-blue-100 px-2.5 py-0.5 rounded-md">
                  Painel SEJUVIR • Gestão Empresarial
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1">
                  {editingCompany ? "Editar Empresa e Credenciais" : "Cadastrar Nova Empresa"}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingCompany
                    ? `Alterando dados e e-mail Google de ${editingCompany.company_name}`
                    : "Crie uma conta empresarial com acesso imediato ao Banco de Talentos"}
                </p>
              </div>
            </div>

            {adminCompanyError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold flex items-center gap-2 text-left">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{adminCompanyError}</span>
              </div>
            )}

            <form onSubmit={handleSaveAdminCompany} className="space-y-4 text-left">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nome Fantasia / Razão Social *</label>
                <input
                  type="text"
                  required
                  value={adminCompanyForm.company_name}
                  onChange={(e) => setAdminCompanyForm({ ...adminCompanyForm, company_name: e.target.value })}
                  placeholder="Ex: Comercial Carutapera, Farmácia Central"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Segmento / Ramo</label>
                  <select
                    value={adminCompanyForm.segment}
                    onChange={(e) => setAdminCompanyForm({ ...adminCompanyForm, segment: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  >
                    <option value="">Selecione uma opção</option>
                    <option value="Comércio Varejista">Comércio Varejista</option>
                    <option value="Supermercados & Mercearias">Supermercados & Mercearias</option>
                    <option value="Farmácias & Saúde">Farmácias & Saúde</option>
                    <option value="Restaurantes & Gastronomia">Restaurantes & Gastronomia</option>
                    <option value="Escritórios & Serviços">Escritórios & Serviços</option>
                    <option value="Tecnologia & TI">Tecnologia & TI</option>
                    <option value="Logística & Distribuição">Logística & Distribuição</option>
                    <option value="Construção & Reformas">Construção & Reformas</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">CNPJ (Opcional)</label>
                  <input
                    type="text"
                    value={adminCompanyForm.cnpj}
                    onChange={(e) => setAdminCompanyForm({ ...adminCompanyForm, cnpj: e.target.value })}
                    placeholder="00.000.000/0001-00"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Responsável / Contato do RH</label>
                  <input
                    type="text"
                    value={adminCompanyForm.representative_name}
                    onChange={(e) => setAdminCompanyForm({ ...adminCompanyForm, representative_name: e.target.value })}
                    placeholder="Ex: Carlos (Gerente)"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Comercial</label>
                  <input
                    type="text"
                    value={adminCompanyForm.phone}
                    onChange={(e) => setAdminCompanyForm({ ...adminCompanyForm, phone: formatPhoneBr(e.target.value) })}
                    placeholder="(98) 98765-1122"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">E-mail de Acesso da Empresa *</label>
                <input
                  type="email"
                  required
                  value={adminCompanyForm.email}
                  onChange={(e) => setAdminCompanyForm({ ...adminCompanyForm, email: e.target.value })}
                  placeholder="rh@empresa.com.br"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-[#0647F7] focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="submit"
                  disabled={savingAdminCompany}
                  className="w-full py-3 bg-[#0647F7] hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4 text-amber-300" />
                  <span>
                    {savingAdminCompany
                      ? "Salvando..."
                      : editingCompany
                      ? "Salvar Alterações da Empresa"
                      : "Cadastrar Empresa Agora"}
                  </span>
                </button>

                {editingCompany ? (
                  <button
                    type="button"
                    onClick={() => {
                      const target = editingCompany;
                      setCompanyModalOpen(false);
                      handleOpenAdminCompanyResetModal(target);
                    }}
                    className="w-full py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Key className="w-3.5 h-3.5" />
                    <span>Redefinir Senha ou Gerar Senha Temporária</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleAdminSendResetLink(adminCompanyForm.email, adminCompanyForm.company_name || "Empresa")}
                    className="w-full py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Key className="w-3.5 h-3.5" />
                    <span>Enviar E-mail de Redefinição de Senha</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCompanyCredentials}
                    className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedCompanyCreds ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCompanyCreds ? "Copiado!" : "Copiar Acesso"}</span>
                  </button>

                  <a
                    href={(() => {
                      const cleanPhone = (adminCompanyForm.phone || "").replace(/\D/g, "");
                      const text = encodeURIComponent(
                        `*Portal Juvrrículo • SEJUVIR Carutapera*\nAcesso Empresarial configurado pela SEJUVIR:\n🏢 *Empresa:* ${adminCompanyForm.company_name}\n📧 *E-mail de acesso:* ${adminCompanyForm.email}\n\nAcesse com seu e-mail e senha (ou conta Google) em: ${window.location.origin}`
                      );
                      return cleanPhone ? `https://wa.me/55${cleanPhone}?text=${text}` : `https://wa.me/?text=${text}`;
                    })()}
                    target="_blank"
                    rel="noreferrer"
                    className="py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Enviar no WhatsApp</span>
                  </a>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 8: CONFIRMAÇÃO SEGURA DE EXCLUSÃO DE EMPRESA (ADMIN PRINCIPAL SEJUVIR) */}
      {deleteCompanyTarget && isSejuvirAdmin && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingCompany) setDeleteCompanyTarget(null);
          }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div className="bg-white rounded-3xl border-2 border-slate-900 sticker-shadow-lg p-6 sm:p-8 max-w-md w-full text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-red-100 text-red-600 border-2 border-red-300 flex items-center justify-center mx-auto">
              <Trash2 className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-black uppercase bg-red-100 text-red-800 px-3 py-1 rounded-full">
                Exclusão de Empresa • SEJUVIR
              </span>
              <h3 className="text-xl font-black text-slate-900">
                Excluir a empresa &quot;{deleteCompanyTarget.company_name}&quot;?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                A conta empresarial <strong>{deleteCompanyTarget.email}</strong> perderá o acesso ao Banco de Talentos e será removida permanentemente do sistema.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingCompany}
                onClick={() => setDeleteCompanyTarget(null)}
                className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs rounded-xl border border-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deletingCompany}
                onClick={handleConfirmDeleteCompany}
                className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-black text-xs rounded-xl border-2 border-slate-900 cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                <span>{deletingCompany ? "Excluindo..." : "Sim, Excluir Empresa"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* JOB DETAIL MODAL */}
      {showJobDetailModal && selectedJob && (() => {
        const isPaused = selectedJob.status === "pausada";
        const isClosed = selectedJob.status === "encerrada" || selectedJob.status === "excluida";
        const isExpired = isJobExpired(selectedJob);
        const jobUnavailable = isPaused || isClosed || isExpired;
        const salaryAuthorized =
          selectedJob.show_salary === true &&
          Boolean(selectedJob.salary_range && String(selectedJob.salary_range).trim());

        return (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowJobDetailModal(false);
            }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn overflow-y-auto"
          >
            <div className="bg-white rounded-3xl border-2 border-slate-900 shadow-2xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 bg-blue-50 text-[#0647F7] font-black text-xs uppercase rounded-full">
                      {[selectedJob.opportunity_type, selectedJob.modality ? formatModalityLabel(selectedJob.modality) : ""]
                        .filter(Boolean)
                        .join(" · ") || "Oportunidade"}
                    </span>
                    {isPaused && (
                      <span className="px-3 py-1 bg-amber-100 text-amber-900 font-black text-xs uppercase rounded-full border border-amber-300">
                        Pausada
                      </span>
                    )}
                    {(isClosed || isExpired) && !isPaused && (
                      <span className="px-3 py-1 bg-slate-200 text-slate-800 font-black text-xs uppercase rounded-full">
                        {isClosed ? "Encerrada" : "Prazo encerrado"}
                      </span>
                    )}
                  </div>
                  <h2 className="text-2xl font-black text-slate-900">{selectedJob.title}</h2>
                  <p className="text-sm font-bold text-slate-600">
                    {[selectedJob.company_name, formatJobLocationLabel(selectedJob)].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowJobDetailModal(false)}
                  aria-label="Fechar detalhes da vaga"
                  className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {selectedJob.image_url ? (
                <div className="w-full max-h-80 rounded-2xl overflow-hidden bg-slate-100 border-2 border-slate-200">
                  <img
                    src={selectedJob.image_url}
                    alt={selectedJob.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain max-h-80 mx-auto"
                  />
                </div>
              ) : (
                <JobCardArtwork title={selectedJob.title} companyName={selectedJob.company_name} />
              )}

              <div className="space-y-4 text-sm text-slate-700">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase block">Remuneração</span>
                    <span className="font-black text-slate-900">
                      {salaryAuthorized ? `R$ ${selectedJob.salary_range}` : "Não divulgada"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase block">Área</span>
                    <span className="font-black text-slate-900">{selectedJob.professional_area || "Não informada"}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase block">Experiência</span>
                    <span className="font-black text-slate-900">{selectedJob.experience_required || "Não informada"}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase block">Jornada</span>
                    <span className="font-black text-slate-900">{selectedJob.work_days || "Não informada"}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase block">Horário</span>
                    <span className="font-black text-slate-900">{selectedJob.schedule_info || "Não informado"}</span>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase block">Postos</span>
                    <span className="font-black text-slate-900">{selectedJob.vacancy_count || "Não informado"}</span>
                  </div>
                </div>

                {(() => {
                  const fullAddress = formatJobFullAddress(selectedJob);
                  if (!fullAddress) return null;
                  return (
                    <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-[#0647F7] shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <span className="text-[11px] font-bold text-slate-500 uppercase block">
                          Endereço / Local da Vaga
                        </span>
                        <p className="font-bold text-slate-900 text-sm">{fullAddress.primary}</p>
                        {fullAddress.secondary && (
                          <p className="text-xs text-slate-600">{fullAddress.secondary}</p>
                        )}
                      </div>
                    </div>
                  );
                })()}

                <div className="space-y-2">
                  <h4 className="font-black text-slate-900 text-xs uppercase tracking-wider">Descrição das Atividades</h4>
                  <p className="whitespace-pre-wrap leading-relaxed text-slate-600 bg-white p-4 rounded-2xl border border-slate-200">
                    {selectedJob.description}
                  </p>
                </div>

                {selectedJob.requirements && selectedJob.requirements.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-black text-slate-900 text-xs uppercase tracking-wider">Requisitos Exigidos</h4>
                    <ul className="list-disc list-inside space-y-1 bg-white p-4 rounded-2xl border border-slate-200 text-slate-600">
                      {selectedJob.requirements.map((req: string, idx: number) => (
                        <li key={idx}>{req}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedJob.benefits && (
                  <div className="space-y-2">
                    <h4 className="font-black text-slate-900 text-xs uppercase tracking-wider">Benefícios Oferecidos</h4>
                    <p className="text-slate-600 bg-white p-4 rounded-2xl border border-slate-200">
                      {selectedJob.benefits}
                    </p>
                  </div>
                )}

                {/* Application & Contact CTA */}
                <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-5 space-y-4">
                  {isPaused ? (
                    <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 text-amber-950 space-y-1.5">
                      <p className="font-black text-sm flex items-center gap-2">
                        <PauseCircle className="w-5 h-5 text-amber-700 shrink-0" />
                        <span>Esta vaga está pausada no momento</span>
                      </p>
                      <p className="text-xs text-amber-900">
                        {selectedJob.paused_by_admin && selectedJob.pause_reason
                          ? `Intervenção SEJUVIR: ${selectedJob.pause_reason}`
                          : "Novas candidaturas estão temporariamente suspensas."}
                      </p>
                    </div>
                  ) : isClosed || isExpired ? (
                    <div className="bg-slate-200/80 border border-slate-300 rounded-2xl p-4 text-slate-800">
                      <p className="font-black text-sm">
                        {isClosed ? "Esta vaga foi encerrada" : "Prazo de inscrição encerrado"}
                      </p>
                      <p className="text-xs mt-1">
                        Não é possível enviar novas candidaturas para esta oportunidade.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1">
                        <h4 className="font-black text-slate-900 text-xs uppercase tracking-wider">Candidatura e Contato com a Empresa</h4>
                        <p className="text-xs text-slate-600">
                          Envie seu currículo do JUVrriculo com 1 clique ou utilize os canais de contato informados pela empresa.
                        </p>
                      </div>

                      {(selectedJob.whatsapp_contact || selectedJob.email_contact) && (
                        <div className="flex flex-wrap gap-2.5">
                          {selectedJob.whatsapp_contact && (
                            <a
                              href={`https://wa.me/55${String(selectedJob.whatsapp_contact).replace(/\D/g, "")}?text=${encodeURIComponent(`Olá, vi a vaga "${selectedJob.title}" no JUVrriculo de Carutapera e tenho interesse!`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow transition-colors flex items-center justify-center gap-2"
                            >
                              <span>💬 Contato WhatsApp</span>
                            </a>
                          )}
                          {selectedJob.email_contact && (
                            <a
                              href={`mailto:${selectedJob.email_contact}?subject=${encodeURIComponent(`Candidatura / Interesse na vaga: ${selectedJob.title}`)}`}
                              className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow transition-colors flex items-center justify-center gap-2"
                            >
                              <span>✉️ Enviar E-mail</span>
                            </a>
                          )}
                        </div>
                      )}

                      {/* System 1-Click Apply for Candidates */}
                      <div className="pt-3 border-t border-slate-200 space-y-2.5">
                        <p className="text-[11px] text-slate-500 italic">
                          &ldquo;Ao se candidatar pelo sistema, você compartilha seu currículo do JUVrriculo diretamente com a empresa responsável.&rdquo;
                        </p>
                        {isCandidate ? (
                          myApplications.some(a => Number(a.job_id) === Number(selectedJob.id) && !a.withdrawn_at) ? (
                            <div className="w-full py-3 bg-emerald-100 text-emerald-800 font-black text-xs uppercase tracking-wider rounded-xl text-center">
                              ✓ Você já se candidatou para esta vaga pelo sistema
                            </div>
                          ) : !myProfile ? (
                            <button
                              type="button"
                              onClick={() => {
                                sessionStorage.setItem("juvrriculo_pending_job_id", String(selectedJob.id));
                                setShowJobDetailModal(false);
                                setTab("cadastro");
                              }}
                              className="w-full py-3.5 bg-[#FFD21A] text-slate-900 font-black text-xs uppercase tracking-wider rounded-xl shadow hover:bg-yellow-400 transition-all cursor-pointer border-2 border-slate-900 text-center juv-interactive"
                            >
                              Completar meu currículo para me candidatar
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={jobUnavailable || applyingJobId === selectedJob.id}
                              onClick={() => handleApplyJob(selectedJob.id)}
                              className="w-full py-4 bg-[#0647F7] hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 juv-interactive"
                            >
                              <Send className="w-4 h-4" />
                              <span>
                                {applyingJobId === selectedJob.id
                                  ? "Enviando candidatura..."
                                  : "Enviar Currículo do JUVrriculo (1 Clique)"}
                              </span>
                            </button>
                          )
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                sessionStorage.setItem("juvrriculo_pending_job_id", String(selectedJob.id));
                                setShowJobDetailModal(false);
                                setLoginModalOpen(true);
                              }}
                              className="w-full py-3.5 bg-[#FFD21A] text-slate-900 font-black text-xs uppercase tracking-wider rounded-xl shadow hover:bg-yellow-400 transition-all cursor-pointer border-2 border-slate-900 text-center juv-interactive"
                            >
                              Entrar na conta (1 Clique)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                sessionStorage.setItem("juvrriculo_pending_job_id", String(selectedJob.id));
                                setShowJobDetailModal(false);
                                setTab("cadastro");
                              }}
                              className="w-full py-3.5 bg-[#0647F7] hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow transition-all cursor-pointer text-center juv-interactive"
                            >
                              Criar Currículo e Candidatar
                            </button>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* JOB PUBLISH / EDIT MODAL */}
      {jobModalOpen && (isRecruiter || isSejuvirAdmin) && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingJob && !uploadingJobImage) setJobModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn overflow-y-auto"
        >
          <div className="bg-white rounded-3xl border-2 border-slate-900 shadow-2xl p-6 sm:p-8 max-w-3xl w-full max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase bg-blue-100 text-[#0647F7] px-3 py-1 rounded-full">
                  {editingJob ? "Editar Vaga" : "Publicar Nova Oportunidade"}
                </span>
                <h2 className="text-xl font-black text-slate-900 mt-1">{editingJob ? "Atualizar Dados da Vaga" : "Cadastrar Vaga no Mural"}</h2>
              </div>
              <button
                type="button"
                disabled={savingJob}
                onClick={() => setJobModalOpen(false)}
                className="p-2 bg-slate-100 hover:bg-slate-200 rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {jobFormError && (
              <div className="bg-red-50 border-2 border-red-300 text-red-800 rounded-2xl p-3.5 text-xs font-bold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{jobFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveJob} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Título da Vaga *</label>
                  <input
                    type="text"
                    required
                    value={jobForm.title}
                    onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                    placeholder="Ex: Jovem Aprendiz Administrativo"
                    className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nome da empresa *</label>
                  {isSejuvirAdmin ? (
                    <div className="space-y-2">
                      <select
                        value={jobForm.selected_company_doc_id || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "__custom__") {
                            setJobForm({
                              ...jobForm,
                              selected_company_doc_id: "__custom__",
                              target_owner_uid: "",
                              target_recruiter_id: "",
                              company_name: "",
                            });
                            return;
                          }
                          if (!val) {
                            setJobForm({
                              ...jobForm,
                              selected_company_doc_id: "",
                              target_owner_uid: "",
                              target_recruiter_id: "",
                              company_name: "",
                            });
                            return;
                          }
                          const picked = adminCompanies.find((c) => c._docId === val);
                          if (picked) {
                            setJobForm({
                              ...jobForm,
                              selected_company_doc_id: picked._docId,
                              target_owner_uid: picked.uid || picked._docId,
                              target_recruiter_id: picked.id,
                              company_name: picked.company_name,
                            });
                          }
                        }}
                        className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                      >
                        <option value="">Selecione uma opção</option>
                        {adminCompanies.map((comp) => (
                          <option key={comp._docId} value={comp._docId}>
                            {comp.company_name}{comp.email ? ` (${comp.email})` : ""}
                          </option>
                        ))}
                        <option value="__custom__">Outra empresa contratante / SEJUVIR</option>
                      </select>
                      <input
                        type="text"
                        required
                        value={jobForm.company_name}
                        onChange={(e) =>
                          setJobForm({
                            ...jobForm,
                            company_name: e.target.value,
                          })
                        }
                        placeholder="Digite o nome da empresa que aparecerá nesta vaga"
                        className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                      />
                      <p className="text-[10px] font-semibold text-slate-500">
                        Selecione uma empresa cadastrada para manter o vínculo com o painel dela e, se desejar, ajuste o nome exibido nesta vaga.
                      </p>
                    </div>
                  ) : (
                    <>
                      <input
                        type="text"
                        required
                        value={jobForm.company_name}
                        onChange={(e) => setJobForm({ ...jobForm, company_name: e.target.value })}
                        placeholder="Nome da empresa exibido nesta vaga"
                        className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                      />
                      <p className="text-[10px] font-semibold text-slate-500 mt-1">
                        Preenchido com o nome da sua empresa. Você pode editar apenas o nome exibido nesta vaga sem alterar seu cadastro.
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Área da Profissão *</label>
                  <input
                    type="text"
                    required
                    value={jobForm.professional_area}
                    onChange={(e) => setJobForm({ ...jobForm, professional_area: e.target.value })}
                    placeholder="Ex: Comercial, Vendas, Administrativo"
                    className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Oportunidade *</label>
                  <select
                    required
                    value={jobForm.opportunity_type}
                    onChange={(e) => setJobForm({ ...jobForm, opportunity_type: e.target.value })}
                    className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                  >
                    <option value="">Selecione uma opção</option>
                    <option value="Emprego">Emprego Efetivo</option>
                    <option value="Estágio">Estágio</option>
                    <option value="Jovem Aprendiz">Jovem Aprendiz</option>
                    <option value="Temporário">Temporário</option>
                    <option value="Freelancer">Freelancer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Modalidade *</label>
                  <select
                    required
                    value={jobForm.modality}
                    onChange={(e) => setJobForm({ ...jobForm, modality: e.target.value })}
                    className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                  >
                    <option value="">Selecione uma opção</option>
                    <option value="presencial">Presencial</option>
                    <option value="hibrido">Híbrida</option>
                    <option value="remoto">Remota</option>
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-6">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Rua / Logradouro {jobForm.modality === "remoto" ? "(Opcional)" : ""}
                    </label>
                    <input
                      type="text"
                      value={jobForm.address}
                      onChange={(e) => setJobForm({ ...jobForm, address: e.target.value })}
                      placeholder="Ex: Rua do Comércio ou Av. Principal"
                      className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Número</label>
                    <input
                      type="text"
                      value={jobForm.address_number}
                      onChange={(e) => setJobForm({ ...jobForm, address_number: e.target.value })}
                      placeholder="Ex: 120"
                      className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Complemento</label>
                    <input
                      type="text"
                      value={jobForm.address_complement}
                      onChange={(e) => setJobForm({ ...jobForm, address_complement: e.target.value })}
                      placeholder="Ex: Sala 2, Próximo à praça"
                      className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Bairro / Local</label>
                    <input
                      type="text"
                      value={jobForm.neighborhood}
                      onChange={(e) => setJobForm({ ...jobForm, neighborhood: e.target.value })}
                      placeholder="Ex: Centro"
                      className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Cidade {jobForm.modality !== "remoto" ? "*" : "(Opcional)"}
                    </label>
                    <input
                      type="text"
                      required={jobForm.modality === "presencial" || jobForm.modality === "hibrido"}
                      value={jobForm.city}
                      onChange={(e) => setJobForm({ ...jobForm, city: e.target.value })}
                      placeholder="Ex: Carutapera"
                      className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Estado (UF) {jobForm.modality !== "remoto" ? "*" : "(Opcional)"}
                    </label>
                    <input
                      type="text"
                      required={jobForm.modality === "presencial" || jobForm.modality === "hibrido"}
                      maxLength={2}
                      value={jobForm.state}
                      onChange={(e) => setJobForm({ ...jobForm, state: e.target.value.toUpperCase() })}
                      placeholder="Ex: MA"
                      className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                    />
                  </div>
                </div>
                {jobForm.modality === "remoto" && (
                  <p className="text-[11px] font-semibold text-slate-500">
                    Para vagas totalmente remotas, o preenchimento de endereço físico é opcional.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Qtd. de Vagas *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={jobForm.vacancy_count}
                    onChange={(e) => setJobForm({ ...jobForm, vacancy_count: e.target.value.replace(/\D/g, "") })}
                    placeholder="Ex: 2"
                    className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                  />
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Apenas informativo; não limita o total de candidaturas.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Experiência Exigida</label>
                  <select
                    value={jobForm.experience_required}
                    onChange={(e) => setJobForm({ ...jobForm, experience_required: e.target.value })}
                    className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                  >
                    <option value="">Selecione uma opção</option>
                    <option value="Não exige experiência">Não exige experiência (Ideal para 1º Emprego)</option>
                    <option value="Desejável">Desejável (Diferencial)</option>
                    <option value="Obrigatória">Obrigatória</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status da Publicação</label>
                  <select
                    value={jobForm.status || "publicada"}
                    onChange={(e) => setJobForm({ ...jobForm, status: e.target.value })}
                    className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                  >
                    <option value="publicada">Publicada (Visível no Mural)</option>
                    <option value="rascunho">Rascunho (Oculta)</option>
                    {editingJob && <option value="pausada">Pausada</option>}
                    {editingJob && <option value="encerrada">Encerrada</option>}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Dias de Trabalho</label>
                  <input
                    type="text"
                    value={jobForm.work_days}
                    onChange={(e) => setJobForm({ ...jobForm, work_days: e.target.value })}
                    placeholder="Ex: Segunda a Sábado"
                    className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Horário / Carga Horária</label>
                  <input
                    type="text"
                    value={jobForm.schedule_info}
                    onChange={(e) => setJobForm({ ...jobForm, schedule_info: e.target.value })}
                    placeholder="Ex: Horário Comercial (08h às 17h)"
                    className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Descrição Detalhada das Atividades *</label>
                <textarea
                  required
                  rows={4}
                  value={jobForm.description}
                  onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                  placeholder="Descreva as principais funções, rotinas e responsabilidades do cargo..."
                  className="w-full p-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Benefícios Oferecidos (Opcional)</label>
                <input
                  type="text"
                  value={jobForm.benefits}
                  onChange={(e) => setJobForm({ ...jobForm, benefits: e.target.value })}
                  placeholder="Ex: Vale Transporte, Vale Alimentação, Comissão (ou deixe em branco)"
                  className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Prazo de Inscrição</label>
                  <select
                    value={jobForm.deadline_type || ""}
                    onChange={(e) => setJobForm({ ...jobForm, deadline_type: e.target.value })}
                    className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                  >
                    <option value="">Selecione uma opção</option>
                    <option value="data">Definir data limite</option>
                    <option value="preenchimento">Até o preenchimento da vaga</option>
                  </select>
                </div>
                {jobForm.deadline_type === "data" && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Data Limite</label>
                    <input
                      type="date"
                      value={jobForm.deadline || ""}
                      onChange={(e) => setJobForm({ ...jobForm, deadline: e.target.value })}
                      className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp para Contato (Opcional)</label>
                  <input
                    type="text"
                    value={jobForm.whatsapp_contact}
                    onChange={(e) => setJobForm({ ...jobForm, whatsapp_contact: formatPhoneBr(e.target.value) })}
                    placeholder="Ex: (98) 98888-8888"
                    className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">E-mail para Contato (Opcional)</label>
                  <input
                    type="email"
                    value={jobForm.email_contact}
                    onChange={(e) => setJobForm({ ...jobForm, email_contact: e.target.value })}
                    placeholder="Ex: rh@empresa.com.br"
                    className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                  />
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <label className="block text-xs font-bold text-slate-700">Remuneração / Salário</label>
                <input
                  type="text"
                  value={jobForm.salary_range}
                  onChange={(e) => setJobForm({ ...jobForm, salary_range: e.target.value })}
                  placeholder="Ex: R$ 1.500,00 ou A combinar"
                  className="w-full py-2.5 px-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-[#0647F7] focus:outline-none"
                />
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={jobForm.show_salary !== false}
                    onChange={(e) => setJobForm({ ...jobForm, show_salary: e.target.checked })}
                    className="w-4 h-4 text-[#0647F7] rounded border-slate-300"
                  />
                  <span>Mostrar remuneração publicamente no mural de vagas</span>
                </label>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <label className="block text-xs font-bold text-slate-700">Flyer de Divulgação ou Logo da Empresa (Opcional)</label>
                <div className="flex items-center gap-4">
                  {jobForm.image_url ? (
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden border-2 border-slate-300 shrink-0 bg-white">
                      <img src={jobForm.image_url} alt="Flyer da Vaga" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        disabled={uploadingJobImage}
                        onClick={handleRemoveJobImage}
                        className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full text-[10px] cursor-pointer"
                        title="Remover imagem"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-slate-200 border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 shrink-0">
                      {uploadingJobImage ? (
                        <div className="animate-spin w-6 h-6 border-2 border-[#0647F7] border-t-transparent rounded-full" />
                      ) : (
                        <Camera className="w-6 h-6" />
                      )}
                    </div>
                  )}
                  <div className="flex-1 space-y-1">
                    <input
                      type="file"
                      disabled={uploadingJobImage || savingJob}
                      accept="image/jpeg,image/png,image/webp"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        await handleJobImageUpload(file);
                      }}
                      className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#0647F7] file:text-white hover:file:bg-blue-700 cursor-pointer disabled:opacity-50"
                    />
                    <p className="text-[11px] text-slate-500">
                      {uploadingJobImage
                        ? "Enviando imagem para o armazenamento em nuvem..."
                        : "Formatos aceitos: JPEG, PNG ou WebP (Até 5MB). A imagem é salva automaticamente no Storage."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={savingJob || uploadingJobImage}
                  onClick={() => setJobModalOpen(false)}
                  className="py-3 px-5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingJob || uploadingJobImage}
                  className="py-3 px-6 bg-[#0647F7] hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {uploadingJobImage
                      ? "Aguardando imagem..."
                      : savingJob
                      ? "Salvando..."
                      : editingJob
                      ? "Atualizar Vaga"
                      : "Publicar Vaga"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRMAÇÃO DE EXCLUSÃO DE VAGA */}
      {deleteJobTarget && (isRecruiter || isSejuvirAdmin) && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingJob) setDeleteJobTarget(null);
          }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div className="bg-white rounded-3xl border-2 border-slate-900 p-6 sm:p-8 max-w-md w-full text-center space-y-5 shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-600 border-2 border-red-300 flex items-center justify-center mx-auto">
              <Trash2 className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-black text-slate-900">Excluir vaga &quot;{deleteJobTarget.title}&quot;?</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                A vaga será removida do mural público imediatamente, preservando o histórico interno de candidaturas já recebidas.
              </p>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingJob}
                onClick={() => setDeleteJobTarget(null)}
                className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deletingJob}
                onClick={handleConfirmDeleteJob}
                className="flex-1 py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-black text-xs rounded-xl cursor-pointer disabled:opacity-50"
              >
                {deletingJob ? "Excluindo..." : "Sim, Excluir"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* JOB APPLICANTS MODAL */}
      {jobApplicantsModalJob && (isRecruiter || isSejuvirAdmin) && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setJobApplicantsModalJob(null);
          }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn overflow-y-auto"
        >
          <div className="bg-white rounded-3xl border-2 border-slate-900 shadow-2xl p-6 sm:p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full">
                  Candidaturas Recebidas • {jobApplicantsModalJob.title}
                </span>
                <h2 className="text-xl font-black text-slate-900 mt-1">{jobApplicantsList.length} Jovens Candidatados</h2>
              </div>
              <button onClick={() => setJobApplicantsModalJob(null)} className="p-2 bg-slate-100 hover:bg-slate-200 rounded-full cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingApplicants ? (
              <div className="text-center py-12">
                <div className="animate-spin w-8 h-8 border-4 border-[#0647F7] border-t-transparent rounded-full mx-auto mb-3"></div>
                <p className="text-xs font-bold text-slate-600">Carregando candidatos...</p>
              </div>
            ) : jobApplicantsList.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <User className="w-12 h-12 text-slate-300 mx-auto" />
                <h3 className="text-base font-black text-slate-800">Nenhum candidato para esta vaga ainda</h3>
                <p className="text-xs text-slate-600">Assim que os jovens se candidatarem com 1 clique, os currículos aparecerão aqui.</p>
              </div>
            ) : (() => {
              const totalAppPages = Math.max(1, Math.ceil(jobApplicantsList.length / APPLICANTS_PAGE_SIZE));
              const safeAppPage = Math.min(applicantsPage, totalAppPages);
              const paginatedApps = jobApplicantsList.slice(
                (safeAppPage - 1) * APPLICANTS_PAGE_SIZE,
                safeAppPage * APPLICANTS_PAGE_SIZE
              );

              return (
                <div className="space-y-4">
                  {paginatedApps.map((app: any) => (
                    <div key={app.id} className="bg-slate-50 rounded-2xl p-5 border-2 border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-black text-slate-900 text-base">{app.candidate_name}</h4>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            app.status === "Recebida" ? "bg-blue-100 text-blue-800" :
                            app.status === "Em análise" ? "bg-amber-100 text-amber-800" :
                            app.status === "Selecionado para contato" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"
                          }`}>
                            {app.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 font-bold">{app.candidate_title || "Candidato"} • {app.candidate_email}</p>
                        <div className="flex flex-wrap gap-3 text-xs text-slate-500 pt-1">
                          <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {app.candidate_phone || "Não informado"}</span>
                          <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Candidatura em {new Date(app.applied_at).toLocaleDateString("pt-BR")}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                        <select
                          value={app.status}
                          onChange={(e) => handleUpdateAppStatus(app.id, e.target.value)}
                          className="py-2 px-3 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800"
                        >
                          <option value="Recebida">Recebida</option>
                          <option value="Em análise">Em análise</option>
                          <option value="Selecionado para contato">Selecionado para contato</option>
                          <option value="Processo concluído">Processo concluído</option>
                          <option value="Não selecionado">Não selecionado</option>
                        </select>
                        {app.candidate_phone && (
                          <a
                            href={`https://wa.me/55${app.candidate_phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Olá ${app.candidate_name}, entramos em contato através da sua candidatura para a vaga "${jobApplicantsModalJob.title}" no JUVrriculo!`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-1 transition-colors"
                          >
                            <span>WhatsApp</span>
                          </a>
                        )}
                      </div>
                    </div>
                  ))}

                  {totalAppPages > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 text-xs">
                      <span className="font-bold text-slate-600">
                        Página {safeAppPage} de {totalAppPages} • Total de {jobApplicantsList.length} candidaturas
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={safeAppPage <= 1}
                          onClick={() => setApplicantsPage((p) => Math.max(1, p - 1))}
                          className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 font-bold rounded-xl border border-slate-300 disabled:opacity-40 cursor-pointer flex items-center gap-1"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Anterior</span>
                        </button>
                        <button
                          type="button"
                          disabled={safeAppPage >= totalAppPages}
                          onClick={() => setApplicantsPage((p) => Math.min(totalAppPages, p + 1))}
                          className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 font-bold rounded-xl border border-slate-300 disabled:opacity-40 cursor-pointer flex items-center gap-1"
                        >
                          <span>Próxima</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* MODAL: REDEFINIR SENHA DE EMPRESA (ADMIN SEJUVIR) */}
      {adminResetCompanyTarget && isSejuvirAdmin && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !adminResetBusy) {
              setAdminResetCompanyTarget(null);
              setAdminTempPasswordInput("");
              setAdminResetConfirmPasswordInput("");
            }
          }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div className="relative bg-white rounded-3xl border-2 border-slate-900 shadow-2xl p-6 sm:p-8 max-w-lg w-full space-y-5 text-left">
            <button
              type="button"
              disabled={adminResetBusy}
              onClick={() => {
                setAdminResetCompanyTarget(null);
                setAdminTempPasswordInput("");
                setAdminResetConfirmPasswordInput("");
              }}
              aria-label="Fechar redefinição de senha"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer border border-slate-300"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1 border-b border-slate-100 pb-4 pr-8">
              <span className="text-[10px] font-black uppercase bg-blue-100 text-[#0647F7] px-2.5 py-0.5 rounded-md">
                Ação Administrativa SEJUVIR
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-1">
                Redefinir senha da empresa
              </h3>
              <p className="text-xs text-slate-600">
                Empresa: <strong>{adminResetCompanyTarget.company_name}</strong> • E-mail:{" "}
                <strong className="text-[#0647F7] break-all">{adminResetCompanyTarget.email}</strong>
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-[11px] text-slate-700">
              Por segurança, senhas atuais nunca são exibidas e nenhuma senha é salva em texto puro no banco ou em registros administrativos.
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setAdminResetMode("direct");
                  setAdminResetError("");
                  setAdminResetFeedback("");
                }}
                className={`p-3 rounded-xl border-2 text-xs font-extrabold cursor-pointer transition-all ${
                  adminResetMode === "direct"
                    ? "bg-[#0647F7] text-white border-slate-900"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                Definir Nova Senha
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminResetMode("email");
                  setAdminResetError("");
                  setAdminResetFeedback("");
                }}
                className={`p-3 rounded-xl border-2 text-xs font-extrabold cursor-pointer transition-all ${
                  adminResetMode === "email"
                    ? "bg-[#0647F7] text-white border-slate-900"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                Enviar E-mail de Recuperação
              </button>
            </div>

            {adminResetError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-bold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{adminResetError}</span>
              </div>
            )}

            {adminResetFeedback && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-start gap-2">
                <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{adminResetFeedback}</span>
              </div>
            )}

            <form onSubmit={handleAdminCompanyResetSubmit} className="space-y-4">
              {adminResetMode === "email" ? (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Um link oficial de redefinição será enviado para <strong>{adminResetCompanyTarget.email}</strong>. A própria empresa escolherá a nova senha.
                </p>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nova senha (mínimo 6 caracteres) *
                    </label>
                    <div className="relative">
                      <input
                        type={showAdminResetPwd ? "text" : "password"}
                        required
                        minLength={6}
                        maxLength={128}
                        value={adminTempPasswordInput}
                        onChange={(e) => setAdminTempPasswordInput(e.target.value)}
                        placeholder="Digite a nova senha"
                        className="w-full px-3.5 py-2.5 pr-10 bg-slate-50 border-2 border-slate-300 rounded-xl text-sm font-bold focus:bg-white focus:border-[#0647F7] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminResetPwd((prev) => !prev)}
                        aria-label={showAdminResetPwd ? "Ocultar nova senha" : "Mostrar nova senha"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showAdminResetPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Confirmar nova senha *
                    </label>
                    <div className="relative">
                      <input
                        type={showAdminResetConfirmPwd ? "text" : "password"}
                        required
                        minLength={6}
                        maxLength={128}
                        value={adminResetConfirmPasswordInput}
                        onChange={(e) => setAdminResetConfirmPasswordInput(e.target.value)}
                        placeholder="Repita a nova senha"
                        className="w-full px-3.5 py-2.5 pr-10 bg-slate-50 border-2 border-slate-300 rounded-xl text-sm font-bold focus:bg-white focus:border-[#0647F7] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminResetConfirmPwd((prev) => !prev)}
                        aria-label={showAdminResetConfirmPwd ? "Ocultar confirmação de senha" : "Mostrar confirmação de senha"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showAdminResetConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={adminResetForceChange}
                      onChange={(e) => setAdminResetForceChange(e.target.checked)}
                      className="w-4 h-4 text-[#0647F7] rounded border-slate-300"
                    />
                    <span>Exigir que a empresa altere a senha no próximo acesso (opcional)</span>
                  </label>
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={adminResetBusy}
                  onClick={() => {
                    setAdminResetCompanyTarget(null);
                    setAdminTempPasswordInput("");
                    setAdminResetConfirmPasswordInput("");
                  }}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  disabled={adminResetBusy}
                  className="flex-1 py-3 bg-[#0647F7] hover:bg-blue-700 text-white font-black text-xs rounded-xl cursor-pointer disabled:opacity-50 juv-interactive"
                >
                  {adminResetBusy
                    ? "Processando..."
                    : adminResetMode === "email"
                    ? "Enviar link de recuperação"
                    : "Salvar nova senha"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TROCA OBRIGATÓRIA DE SENHA TEMPORÁRIA NO PRÓXIMO ACESSO */}
      {forcePwdModalOpen && currentUser && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl border-2 border-slate-900 shadow-2xl p-6 sm:p-8 max-w-md w-full space-y-5 text-left">
            <div className="space-y-1 border-b border-slate-100 pb-4">
              <span className="text-[10px] font-black uppercase bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-md">
                Segurança Obrigatória
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-1">
                Cadastre sua Nova Senha Pessoal
              </h3>
              <p className="text-xs text-slate-600">
                Você entrou com uma senha temporária. Defina uma nova senha pessoal para continuar utilizando sua conta.
              </p>
            </div>

            {forcePwdError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-bold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{forcePwdError}</span>
              </div>
            )}

            <form onSubmit={handleForcePasswordChangeSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nova Senha (mín. 6 caracteres) *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={forcePwdNew}
                  onChange={(e) => setForcePwdNew(e.target.value)}
                  placeholder="Digite sua nova senha"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-sm font-bold focus:bg-white focus:border-[#0647F7] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Confirmar Nova Senha *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={forcePwdConfirm}
                  onChange={(e) => setForcePwdConfirm(e.target.value)}
                  placeholder="Repita a nova senha"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border-2 border-slate-300 rounded-xl text-sm font-bold focus:bg-white focus:border-[#0647F7] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={forcePwdBusy}
                className="w-full py-3.5 bg-[#0647F7] hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer disabled:opacity-50 juv-interactive"
              >
                {forcePwdBusy ? "Salvando Nova Senha..." : "Salvar Nova Senha e Continuar"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PAUSA ADMINISTRATIVA DE VAGA (SEJUVIR) */}
      {pauseModalJob && isSejuvirAdmin && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !pausingJobBusy) setPauseModalJob(null);
          }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div className="bg-white rounded-3xl border-2 border-slate-900 shadow-2xl p-6 sm:p-8 max-w-md w-full space-y-5 text-left">
            <div className="space-y-1 border-b border-slate-100 pb-4">
              <span className="text-[10px] font-black uppercase bg-red-100 text-red-800 px-2.5 py-0.5 rounded-md">
                Intervenção Administrativa SEJUVIR
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-1">
                Pausar Vaga &quot;{pauseModalJob.title}&quot;
              </h3>
              <p className="text-xs text-slate-600">
                Ao pausar por intervenção administrativa, a empresa não poderá reativar a divulgação sem liberação da SEJUVIR.
              </p>
            </div>

            <form onSubmit={handleConfirmAdminPauseJob} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Motivo da pausa administrativa *</label>
                <textarea
                  required
                  rows={3}
                  value={pauseReasonInput}
                  onChange={(e) => setPauseReasonInput(e.target.value)}
                  placeholder="Informe o motivo da suspensão temporária para registro administrativo..."
                  className="w-full p-3 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs font-semibold focus:bg-white focus:border-[#0647F7] focus:outline-none"
                />
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={pausingJobBusy}
                  onClick={() => setPauseModalJob(null)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={pausingJobBusy}
                  className="flex-1 py-3 bg-amber-600 hover:bg-amber-700 text-white font-black text-xs rounded-xl cursor-pointer disabled:opacity-50 juv-interactive"
                >
                  {pausingJobBusy ? "Pausando..." : "Confirmar Pausa"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ATUALIZAR PRAZO VENCIDO AO REATIVAR VAGA */}
      {reactivateDeadlineJob && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !reactivatingJobBusy) setReactivateDeadlineJob(null);
          }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
        >
          <div className="bg-white rounded-3xl border-2 border-slate-900 shadow-2xl p-6 sm:p-8 max-w-md w-full space-y-5 text-left">
            <div className="space-y-1 border-b border-slate-100 pb-4">
              <span className="text-[10px] font-black uppercase bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-md">
                Atualização Necessária
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-1">
                Prazo de Inscrição Vencido
              </h3>
              <p className="text-xs text-slate-600">
                Antes de reativar a vaga <strong>{reactivateDeadlineJob.title}</strong>, defina uma nova data limite ou selecione &ldquo;Até o preenchimento da vaga&rdquo;.
              </p>
            </div>

            <form onSubmit={handleConfirmReactivateWithDeadline} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Prazo</label>
                <select
                  value={reactivateDeadlineType}
                  onChange={(e) => setReactivateDeadlineType(e.target.value as "data" | "preenchimento")}
                  className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs font-bold focus:border-[#0647F7] focus:outline-none"
                >
                  <option value="data">Definir nova data limite</option>
                  <option value="preenchimento">Até o preenchimento da vaga</option>
                </select>
              </div>

              {reactivateDeadlineType === "data" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nova Data Limite *</label>
                  <input
                    type="date"
                    required
                    value={reactivateDeadlineDate}
                    onChange={(e) => setReactivateDeadlineDate(e.target.value)}
                    className="w-full py-2.5 px-3 bg-slate-50 border-2 border-slate-300 rounded-xl text-xs font-bold focus:border-[#0647F7] focus:outline-none"
                  />
                </div>
              )}

              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={reactivatingJobBusy}
                  onClick={() => setReactivateDeadlineJob(null)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={reactivatingJobBusy}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl cursor-pointer disabled:opacity-50 juv-interactive"
                >
                  {reactivatingJobBusy ? "Reativando..." : "Atualizar e Reativar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mobile Sticky Bottom Navigation Bar (Thumb Friendly) */}
      <nav aria-label="Navegação rápida móvel" className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5 flex items-center justify-around shadow-lg">
        <button
          onClick={() => setTab("inicio")}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl text-[10px] font-bold min-h-[44px] transition-colors ${
            tab === "inicio" ? "text-[#0647F7]" : "text-slate-500 hover:text-slate-900"
          }`}
        >
          <Globe className="w-4 h-4 mb-0.5" />
          <span>Início</span>
        </button>

        {!currentUser && (
          <button
            onClick={() => setTab("cadastro")}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl text-[10px] font-bold min-h-[44px] transition-colors ${
              tab === "cadastro" ? "text-[#0647F7]" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <FileText className="w-4 h-4 mb-0.5" />
            <span>Cadastrar</span>
          </button>
        )}

        {isCandidate && (
          <button
            onClick={() => setTab("meu_curriculo")}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl text-[10px] font-bold min-h-[44px] transition-colors ${
              tab === "meu_curriculo" ? "text-emerald-700 font-black" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <User className="w-4 h-4 mb-0.5 text-emerald-600" />
            <span>Currículo</span>
          </button>
        )}

        {(isRecruiter || isSejuvirAdmin) && (
          <button
            onClick={() => setTab("talentos")}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl text-[10px] font-bold min-h-[44px] transition-colors ${
              tab === "talentos" ? "text-[#0647F7]" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Search className="w-4 h-4 mb-0.5" />
            <span>Talentos</span>
          </button>
        )}

        {(!currentUser || isRecruiter) && (
          <button
            onClick={() => setTab("empresas")}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl text-[10px] font-bold min-h-[44px] transition-colors ${
              tab === "empresas" ? "text-[#0647F7]" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Building2 className="w-4 h-4 mb-0.5" />
            <span>Empresas</span>
          </button>
        )}

        {isSejuvirAdmin && (
          <button
            onClick={() => setTab("sejuvir")}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl text-[10px] font-bold min-h-[44px] transition-colors ${
              tab === "sejuvir" ? "text-amber-800 font-black" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Shield className="w-4 h-4 mb-0.5" />
            <span>SEJUVIR</span>
          </button>
        )}

        {currentUser ? (
          <button
            onClick={handleLogout}
            className="flex flex-col items-center justify-center py-1 px-2 rounded-xl text-[10px] font-bold min-h-[44px] text-slate-500 hover:text-red-600 transition-colors"
          >
            <LogOut className="w-4 h-4 mb-0.5" />
            <span>Sair</span>
          </button>
        ) : (
          <button
            onClick={() => setLoginModalOpen(true)}
            className="flex flex-col items-center justify-center py-1 px-2 rounded-xl text-[10px] font-bold min-h-[44px] text-slate-500 hover:text-[#0647F7] transition-colors"
          >
            <Lock className="w-4 h-4 mb-0.5" />
            <span>Entrar</span>
          </button>
        )}
      </nav>
      </div>
  );
}

export default function App() {
  return <AppMain />;
}
