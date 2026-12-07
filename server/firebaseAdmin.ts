import fs from "fs";
import path from "path";
import { initializeApp, getApps, getApp, cert, type App, type ServiceAccount } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { GoogleAuth } from "google-auth-library";

interface AdminFirebaseConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

function loadAdminFirebaseConfig(): AdminFirebaseConfig {
  const candidates = [
    path.resolve(process.cwd(), "firebase-applet-config.json"),
    path.resolve(process.cwd(), "../firebase-applet-config.json"),
    ...(process.env.LAMBDA_TASK_ROOT
      ? [path.resolve(process.env.LAMBDA_TASK_ROOT, "firebase-applet-config.json")]
      : []),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const parsed = JSON.parse(fs.readFileSync(candidate, "utf8")) as AdminFirebaseConfig;
        if (parsed?.projectId) return parsed;
      }
    } catch {
      // Fallback cleanly to env variables below
    }
  }

  if (process.env.FIREBASE_CONFIG) {
    try {
      const parsed = JSON.parse(process.env.FIREBASE_CONFIG) as AdminFirebaseConfig;
      if (parsed?.projectId) return parsed;
    } catch {
      // Ignore malformed env JSON
    }
  }

  if (process.env.VITE_FIREBASE_PROJECT_ID) {
    return {
      projectId: process.env.VITE_FIREBASE_PROJECT_ID,
      firestoreDatabaseId: process.env.VITE_FIREBASE_DATABASE_ID,
    };
  }

  throw new AdminOperationError(
    "Configuração do Firebase não encontrada no servidor.",
    503,
    "FIREBASE_CONFIG_MISSING"
  );
}

function loadServiceAccountFromEnv(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;
  try {
    const jsonText = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    const parsed = JSON.parse(jsonText) as ServiceAccount & {
      project_id?: string;
      private_key?: string;
      client_email?: string;
    };
    const clientEmail = parsed?.clientEmail || parsed?.client_email;
    const privateKey = parsed?.privateKey || parsed?.private_key;
    if (clientEmail && privateKey) {
      return {
        projectId: parsed.projectId || parsed.project_id,
        clientEmail,
        privateKey: privateKey.replace(/\\n/g, "\n"),
      };
    }
  } catch {
    throw new AdminOperationError(
      "A credencial administrativa FIREBASE_SERVICE_ACCOUNT_JSON no servidor está inválida ou malformada.",
      503,
      "ADMIN_CREDENTIALS_INVALID"
    );
  }
  throw new AdminOperationError(
    "A credencial administrativa FIREBASE_SERVICE_ACCOUNT_JSON no servidor está incompleta (client_email ou private_key ausente).",
    503,
    "ADMIN_CREDENTIALS_INVALID"
  );
}

const SEJUVIR_ADMIN_UID = "ioAZoBH0QybRDtcAswdDFcgkSwr2";
const BOOTSTRAP_ADMIN_EMAIL = "paulo.marteus@gmail.com";

function getAdminApp(): App {
  if (getApps().length > 0) {
    return getApp();
  }
  const firebaseConfig = loadAdminFirebaseConfig();
  const serviceAccount = loadServiceAccountFromEnv();
  if (serviceAccount) {
    return initializeApp({
      credential: cert(serviceAccount),
      projectId: serviceAccount.projectId || firebaseConfig.projectId,
    });
  }
  return initializeApp({
    projectId: firebaseConfig.projectId,
  });
}

function getAdminDb() {
  const app = getAdminApp();
  const firebaseConfig = loadAdminFirebaseConfig();
  const dbId = firebaseConfig.firestoreDatabaseId;
  if (dbId && dbId !== "(default)") {
    return getFirestore(app, dbId);
  }
  return getFirestore(app);
}

export interface VerifiedAdminCaller {
  uid: string;
  email: string;
}

export class AdminOperationError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 500, code = "INTERNAL_ERROR") {
    super(message);
    this.name = "AdminOperationError";
    this.status = status;
    this.code = code;
  }
}

export async function verifyAdminCaller(authHeader: string | undefined): Promise<VerifiedAdminCaller> {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AdminOperationError(
      "Sessão administrativa não encontrada. Entre novamente como administrador SEJUVIR.",
      401,
      "UNAUTHORIZED"
    );
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    throw new AdminOperationError(
      "Token de autenticação ausente. Entre novamente como administrador SEJUVIR.",
      401,
      "UNAUTHORIZED"
    );
  }

  const app = getAdminApp();
  const adminAuth = getAuth(app);

  let decoded;
  try {
    decoded = await adminAuth.verifyIdToken(token);
  } catch (err: any) {
    if (err?.code === "auth/id-token-expired") {
      throw new AdminOperationError(
        "Sua sessão expirou. Faça login novamente como administrador SEJUVIR.",
        401,
        "TOKEN_EXPIRED"
      );
    }
    throw new AdminOperationError(
      "Sessão administrativa inválida. Entre novamente como administrador SEJUVIR.",
      401,
      "INVALID_TOKEN"
    );
  }

  const uid = decoded.uid;
  const email = String(decoded.email || "").toLowerCase().trim();
  const isVerified = Boolean(decoded.email_verified);

  let isAdmin =
    uid === SEJUVIR_ADMIN_UID ||
    (isVerified && email === BOOTSTRAP_ADMIN_EMAIL);

  if (!isAdmin && isVerified) {
    try {
      const db = getAdminDb();
      const adminDoc = await db.collection("admins").doc(uid).get();
      if (adminDoc.exists) {
        isAdmin = true;
      } else {
        const userDoc = await db.collection("users").doc(uid).get();
        if (userDoc.exists && userDoc.data()?.role === "admin") {
          isAdmin = true;
        }
      }
    } catch {
      // If IAM for server-side Firestore is not granted, fall back strictly to verified identity checks
    }
  }

  if (!isAdmin) {
    throw new AdminOperationError(
      "Acesso negado. Apenas administradores da SEJUVIR podem redefinir senhas de empresas.",
      403,
      "FORBIDDEN"
    );
  }

  return { uid, email };
}

function isQuotaOrSandboxProjectError(err: unknown): boolean {
  const msg = String((err as any)?.message || "").toLowerCase();
  const code = String((err as any)?.code || "").toLowerCase();
  return (
    code === "auth/internal-error" ||
    msg.includes("identitytoolkit.googleapis.com") ||
    msg.includes("accessnotconfigured") ||
    msg.includes("service_disabled")
  );
}

function isIamOrCredentialError(err: unknown): boolean {
  const msg = String((err as any)?.message || "").toLowerCase();
  const code = String((err as any)?.code || "").toLowerCase();
  return (
    code.includes("permission-denied") ||
    code.includes("insufficient-permission") ||
    code.includes("user_project_denied") ||
    code === "auth/insufficient-permission" ||
    msg.includes("permission_denied") ||
    msg.includes("user_project_denied") ||
    msg.includes("serviceusage") ||
    msg.includes("could not load the default credentials") ||
    msg.includes("insufficient permission") ||
    msg.includes("caller does not have permission") ||
    msg.includes("metadata")
  );
}

function isAuthServiceUnavailableError(err: unknown): boolean {
  const msg = String((err as any)?.message || "").toLowerCase();
  const code = String((err as any)?.code || "").toLowerCase();
  return (
    code === "auth/network-request-failed" ||
    code === "http_500" ||
    code === "http_502" ||
    code === "http_503" ||
    code === "http_504" ||
    msg.includes("econnrefused") ||
    msg.includes("etimedout") ||
    msg.includes("enotfound") ||
    msg.includes("fetch failed") ||
    msg.includes("unavailable")
  );
}

async function getIdentityToolkitAccessToken(): Promise<string> {
  const authClient = new GoogleAuth({
    scopes: [
      "https://www.googleapis.com/auth/cloud-platform",
      "https://www.googleapis.com/auth/firebase",
      "https://www.googleapis.com/auth/identitytoolkit",
    ],
  });
  const client = await authClient.getClient();
  const tokenRes = await client.getAccessToken();
  const token = typeof tokenRes === "string" ? tokenRes : tokenRes?.token;
  if (!token) {
    throw new Error("Could not load the default credentials");
  }
  return token;
}

async function callIdentityToolkitWithQuotaProject(
  projectId: string,
  endpoint: string,
  body: Record<string, any>
): Promise<any> {
  const token = await getIdentityToolkitAccessToken();
  const url = `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/${endpoint}`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "x-goog-user-project": projectId,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = String(json?.error?.message || `HTTP ${res.status}`);
    const errReason = String(json?.error?.details?.[0]?.reason || json?.error?.status || "");
    const e: any = new Error(`${errMsg} (${errReason})`);
    e.code = errReason.toLowerCase() || `http_${res.status}`;
    throw e;
  }
  return json;
}

async function resolveCompanyRecord(
  db: ReturnType<typeof getAdminDb>,
  params: { targetDocId?: string; targetUid?: string; cleanEmail: string }
): Promise<{ docId: string; data: Record<string, any> }> {
  const candidates = Array.from(
    new Set(
      [params.targetDocId, params.targetUid]
        .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
        .map((v) => v.trim())
    )
  );

  for (const docId of candidates) {
    const snap = await db.collection("users").doc(docId).get();
    if (snap.exists) {
      const data = snap.data() || {};
      if (data.role !== "recruiter") {
        throw new AdminOperationError(
          "Esta conta não pertence a uma empresa cadastrada.",
          403,
          "TARGET_NOT_COMPANY"
        );
      }
      return { docId: snap.id, data };
    }
  }

  const byEmail = await db
    .collection("users")
    .where("email", "==", params.cleanEmail)
    .get();
  const matched = byEmail.docs.find((d) => d.data()?.role === "recruiter");
  if (matched) {
    return { docId: matched.id, data: matched.data() || {} };
  }

  throw new AdminOperationError(
    "Cadastro da empresa não encontrado no banco de dados.",
    404,
    "COMPANY_NOT_FOUND"
  );
}

async function upsertCompanyAuthAccount(params: {
  projectId: string;
  targetUid?: string;
  allowProvisionMissingAuth: boolean;
  cleanEmail: string;
  cleanName: string;
  newPassword: string;
}): Promise<{ targetAuthUid: string; createdAuthAccount: boolean }> {
  const app = getAdminApp();
  const adminAuth = getAuth(app);
  const { projectId, targetUid, allowProvisionMissingAuth, cleanEmail, cleanName, newPassword } = params;

  try {
    let existingUser = null;
    if (targetUid && !targetUid.startsWith("company_")) {
      try {
        existingUser = await adminAuth.getUser(targetUid);
      } catch (err: any) {
        if (err?.code !== "auth/user-not-found") {
          throw err;
        }
      }
    }

    if (!existingUser) {
      try {
        existingUser = await adminAuth.getUserByEmail(cleanEmail);
      } catch (err: any) {
        if (err?.code !== "auth/user-not-found") {
          throw err;
        }
      }
    }

    if (existingUser) {
      await adminAuth.updateUser(existingUser.uid, {
        password: newPassword,
      });
      return { targetAuthUid: existingUser.uid, createdAuthAccount: false };
    }

    if (!allowProvisionMissingAuth) {
      throw new AdminOperationError(
        "Conta de autenticação da empresa não encontrada no Firebase Authentication.",
        404,
        "COMPANY_AUTH_NOT_FOUND"
      );
    }

    const created = await adminAuth.createUser({
      email: cleanEmail,
      password: newPassword,
      displayName: cleanName,
    });
    return { targetAuthUid: created.uid, createdAuthAccount: true };
  } catch (adminErr: any) {
    if (adminErr instanceof AdminOperationError) {
      throw adminErr;
    }
    if (!isQuotaOrSandboxProjectError(adminErr)) {
      throw adminErr;
    }

    // Fallback when running under GCP sandbox ADC without local service-account key:
    // explicitly target the Firebase project via x-goog-user-project on Identity Toolkit v1.
    let existingLocalId = "";
    if (targetUid && !targetUid.startsWith("company_")) {
      try {
        const lookupUid = await callIdentityToolkitWithQuotaProject(projectId, "accounts:lookup", {
          localId: [targetUid],
        });
        existingLocalId = lookupUid?.users?.[0]?.localId || "";
      } catch (err: any) {
        if (isIamOrCredentialError(err) || isAuthServiceUnavailableError(err)) throw err;
      }
    }

    if (!existingLocalId) {
      const lookupEmail = await callIdentityToolkitWithQuotaProject(projectId, "accounts:lookup", {
        email: [cleanEmail],
      });
      existingLocalId = lookupEmail?.users?.[0]?.localId || "";
    }

    if (existingLocalId) {
      await callIdentityToolkitWithQuotaProject(projectId, "accounts:update", {
        localId: existingLocalId,
        password: newPassword,
      });
      return { targetAuthUid: existingLocalId, createdAuthAccount: false };
    }

    if (!allowProvisionMissingAuth) {
      throw new AdminOperationError(
        "Conta de autenticação da empresa não encontrada no Firebase Authentication.",
        404,
        "COMPANY_AUTH_NOT_FOUND"
      );
    }

    const createdRest = await callIdentityToolkitWithQuotaProject(projectId, "accounts", {
      email: cleanEmail,
      password: newPassword,
      displayName: cleanName,
    });
    const createdUid = String(createdRest?.localId || "");
    if (!createdUid) {
      throw new AdminOperationError(
        "Serviço de autenticação não retornou o identificador da conta criada.",
        503,
        "AUTH_SERVICE_UNAVAILABLE"
      );
    }
    return { targetAuthUid: createdUid, createdAuthAccount: true };
  }
}

export async function setCompanyPassword(params: {
  caller: VerifiedAdminCaller;
  targetDocId?: string;
  targetUid?: string;
  targetEmail: string;
  targetName: string;
  newPassword: string;
  forcePasswordChange?: boolean;
}): Promise<{
  targetUid: string;
  targetEmail: string;
  createdAuthAccount: boolean;
  migratedFromDocId?: string;
}> {
  const cleanEmail = String(params.targetEmail || "").toLowerCase().trim();
  const cleanName = String(params.targetName || "Empresa Parceira").trim().slice(0, 200);
  const newPassword = String(params.newPassword || "");
  const forcePasswordChange = Boolean(params.forcePasswordChange);

  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw new AdminOperationError("E-mail da empresa inválido.", 400, "INVALID_EMAIL");
  }
  if (newPassword.length < 6 || newPassword.length > 128 || !newPassword.trim()) {
    throw new AdminOperationError(
      "A nova senha deve ter entre 6 e 128 caracteres válidos.",
      400,
      "INVALID_PASSWORD"
    );
  }

  const firebaseConfig = loadAdminFirebaseConfig();
  const db = getAdminDb();

  try {
    const companyRecord = await resolveCompanyRecord(db, {
      targetDocId: params.targetDocId,
      targetUid: params.targetUid,
      cleanEmail,
    });

    const authoritativeEmail = String(companyRecord.data.email || cleanEmail).toLowerCase().trim();
    const authoritativeName = String(companyRecord.data.name || cleanName || "Empresa Parceira")
      .trim()
      .slice(0, 200);
    const authoritativeUid = String(companyRecord.data.uid || companyRecord.docId);
    const isPreRegisteredCompany =
      companyRecord.docId.startsWith("company_") || authoritativeUid.startsWith("company_");

    const { targetAuthUid, createdAuthAccount } = await upsertCompanyAuthAccount({
      projectId: firebaseConfig.projectId,
      targetUid: authoritativeUid,
      allowProvisionMissingAuth: isPreRegisteredCompany,
      cleanEmail: authoritativeEmail,
      cleanName: authoritativeName,
      newPassword,
    });

    const nowIso = new Date().toISOString();
    const legacyDocId = companyRecord.docId !== targetAuthUid ? companyRecord.docId : undefined;
    const legacyData = companyRecord.data;
    let migratedFromDocId: string | undefined;

    const authRef = db.collection("users").doc(targetAuthUid);
    const authSnap = await authRef.get();

    const passwordFlags = forcePasswordChange
      ? {
          force_password_change: true,
          password_reset_required_at: nowIso,
        }
      : {
          force_password_change: false,
          password_reset_required_at: null,
        };

    if (authSnap.exists) {
      const existingAuthData = authSnap.data() || {};
      await authRef.update({
        uid: targetAuthUid,
        role: existingAuthData.role === "admin" ? "admin" : "recruiter",
        email: authoritativeEmail,
        name: existingAuthData.name || authoritativeName,
        ...(!existingAuthData.representative_name && legacyData?.representative_name
          ? { representative_name: legacyData.representative_name }
          : {}),
        ...(!existingAuthData.phone && legacyData?.phone ? { phone: legacyData.phone } : {}),
        ...(!existingAuthData.cnpj && legacyData?.cnpj ? { cnpj: legacyData.cnpj } : {}),
        ...(!existingAuthData.segment && legacyData?.segment ? { segment: legacyData.segment } : {}),
        ...(!existingAuthData.headline && legacyData?.headline ? { headline: legacyData.headline } : {}),
        ...passwordFlags,
        updated_at: FieldValue.serverTimestamp(),
      });
    } else {
      await authRef.set({
        id:
          typeof legacyData?.id === "number"
            ? legacyData.id
            : Math.floor(10000 + Math.random() * 89000),
        uid: targetAuthUid,
        email: authoritativeEmail,
        name: authoritativeName,
        role: "recruiter",
        ...(legacyData?.representative_name
          ? { representative_name: legacyData.representative_name }
          : {}),
        ...(legacyData?.phone ? { phone: legacyData.phone } : {}),
        ...(legacyData?.cnpj ? { cnpj: legacyData.cnpj } : {}),
        ...(legacyData?.segment ? { segment: legacyData.segment } : {}),
        ...(legacyData?.headline ? { headline: legacyData.headline } : {}),
        ...(legacyData?.avatar_url ? { avatar_url: legacyData.avatar_url } : {}),
        ...passwordFlags,
        created_at: legacyData?.created_at || FieldValue.serverTimestamp(),
        updated_at: FieldValue.serverTimestamp(),
      });
    }

    // Migrate jobs and applications linked to a legacy/mismatched company doc without losing data
    if (legacyDocId) {
      try {
        const [legacyJobsSnap, legacyAppsSnap] = await Promise.all([
          db.collection("job_requests").where("ownerUid", "==", legacyDocId).get(),
          db.collection("applications").where("jobOwnerUid", "==", legacyDocId).get(),
        ]);
        await Promise.all([
          ...legacyJobsSnap.docs.map((jobDoc) =>
            jobDoc.ref.update({
              ownerUid: targetAuthUid,
              updated_at: FieldValue.serverTimestamp(),
            })
          ),
          ...legacyAppsSnap.docs.map((appDoc) =>
            appDoc.ref.update({
              jobOwnerUid: targetAuthUid,
              updated_at: FieldValue.serverTimestamp(),
            })
          ),
        ]);
        if (legacyDocId.startsWith("company_")) {
          await db.collection("users").doc(legacyDocId).delete();
          migratedFromDocId = legacyDocId;
        }
      } catch {
        // Non-fatal: preserve existing documents if migration cleanup partially fails
      }
    }

    // Record administrative audit log WITHOUT any password data
    await db.collection("admin_audit_logs").add({
      action: forcePasswordChange ? "temporary_password_set" : "company_password_reset",
      target_uid: targetAuthUid,
      target_email: authoritativeEmail,
      target_name: authoritativeName,
      performed_by_uid: params.caller.uid,
      performed_by_email: params.caller.email,
      notes: forcePasswordChange
        ? "Senha temporária definida pelo administrador SEJUVIR."
        : "Nova senha definida para a empresa pelo administrador SEJUVIR.",
      created_at: FieldValue.serverTimestamp(),
    });

    return {
      targetUid: targetAuthUid,
      targetEmail: authoritativeEmail,
      createdAuthAccount,
      migratedFromDocId,
    };
  } catch (err: any) {
    if (err instanceof AdminOperationError) throw err;
    if (isIamOrCredentialError(err)) {
      const msg = String(err?.message || "").toLowerCase();
      if (msg.includes("could not load the default credentials") || msg.includes("metadata")) {
        throw new AdminOperationError(
          "Credenciais administrativas do Firebase não configuradas no servidor (defina FIREBASE_SERVICE_ACCOUNT_JSON no painel de ambiente). Enquanto isso, utilize 'Enviar e-mail de recuperação'.",
          503,
          "ADMIN_CREDENTIALS_REQUIRED"
        );
      }
      throw new AdminOperationError(
        "O servidor ainda não tem permissão IAM no projeto 'pontos-tj' (papéis 'roles/firebaseauth.admin', 'roles/serviceusage.serviceUsageConsumer' e 'roles/datastore.user', ou configure FIREBASE_SERVICE_ACCOUNT_JSON). Enquanto isso, utilize 'Enviar e-mail de recuperação'.",
        503,
        "ADMIN_IAM_REQUIRED"
      );
    }
    if (isAuthServiceUnavailableError(err)) {
      throw new AdminOperationError(
        "O serviço de autenticação do Firebase está temporariamente indisponível. Tente novamente em instantes.",
        503,
        "AUTH_SERVICE_UNAVAILABLE"
      );
    }
    throw new AdminOperationError(
      "Não foi possível concluir a alteração da senha no serviço de autenticação.",
      500,
      "PASSWORD_RESET_FAILED"
    );
  }
}

export async function setCompanyTemporaryPassword(params: {
  caller: VerifiedAdminCaller;
  targetDocId?: string;
  targetUid?: string;
  targetEmail: string;
  targetName: string;
  temporaryPassword: string;
}): Promise<{ targetUid: string; targetEmail: string }> {
  const result = await setCompanyPassword({
    caller: params.caller,
    targetDocId: params.targetDocId,
    targetUid: params.targetUid,
    targetEmail: params.targetEmail,
    targetName: params.targetName,
    newPassword: params.temporaryPassword,
    forcePasswordChange: true,
  });
  return {
    targetUid: result.targetUid,
    targetEmail: result.targetEmail,
  };
}
