import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  updatePassword,
  signOut,
} from "firebase/auth";
import {
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import {
  auth,
  db,
  googleProvider,
  OperationType,
  handleFirestoreError,
  toFriendlyUiError,
} from "../services/firebaseClient";

const BOOTSTRAP_ADMIN_EMAIL = "paulo.marteus@gmail.com";
const SEJUVIR_ADMIN_EMAIL = "sejuvir@carutapera.ma.gov.br";
const SEJUVIR_ADMIN_UID = "ioAZoBH0QybRDtcAswdDFcgkSwr2";

export function normalizeLoginIdentifier(raw: string): string {
  const clean = String(raw || "").toLowerCase().trim();
  if (clean === "sejuvir") {
    return SEJUVIR_ADMIN_EMAIL;
  }
  return clean;
}

export interface FirebaseUserRecord {
  uid: string;
  id: number;
  email: string;
  name: string;
  role: "candidate" | "recruiter" | "admin";
  emailVerified: boolean;
  force_password_change?: boolean;
  avatar_url?: string | null;
  headline?: string | null;
  representative_name?: string | null;
  phone?: string | null;
  cnpj?: string | null;
  segment?: string | null;
}

export interface RegisterMetadata {
  displayName?: string;
  role?: "candidate" | "recruiter";
  representative_name?: string;
  phone?: string;
  cnpj?: string;
  segment?: string;
}

export class AuthFlowError extends Error {
  code: string;
  constructor(message: string, code = "auth/unknown") {
    super(message);
    this.name = "AuthFlowError";
    this.code = code;
  }
}

interface FirebaseContextValue {
  firebaseUser: User | null;
  userRecord: FirebaseUserRecord | null;
  authReady: boolean;
  signingIn: boolean;
  signInWithGoogle: () => Promise<FirebaseUserRecord | null>;
  signInWithEmailPassword: (email: string, password: string) => Promise<FirebaseUserRecord | null>;
  registerWithEmailPassword: (
    email: string,
    password: string,
    displayNameOrMeta?: string | RegisterMetadata
  ) => Promise<FirebaseUserRecord | null>;
  sendResetPasswordEmail: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  changeCurrentUserPassword: (newPassword: string) => Promise<void>;
  logoutFirebase: () => Promise<void>;
  refreshUserRecord: () => Promise<FirebaseUserRecord | null>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function sanitizeDocId(val: string): string {
  return String(val || "user").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 128);
}

export function formatFirebaseAuthError(err: any): { message: string; code: string } {
  const code = String(err?.code || "");
  const msg = String(err?.message || "");
  const combined = `${code} ${msg}`;

  if (combined.includes("auth/email-already-in-use")) {
    return {
      code: "auth/email-already-in-use",
      message:
        "Este e-mail já está cadastrado. Entre na sua conta. Se esqueceu a senha, clique em “Redefinir senha” para criar uma nova.",
    };
  }
  if (
    combined.includes("auth/invalid-credential") ||
    combined.includes("auth/wrong-password") ||
    combined.includes("auth/user-not-found") ||
    combined.includes("INVALID_LOGIN_CREDENTIALS")
  ) {
    return {
      code: "auth/invalid-credential",
      message: "E-mail ou senha incorretos. Verifique seus dados ou clique em “Redefinir senha”.",
    };
  }
  if (combined.includes("auth/invalid-email")) {
    return {
      code: "auth/invalid-email",
      message: "E-mail inválido. Verifique o formato informado (ex: nome@empresa.com).",
    };
  }
  if (combined.includes("auth/weak-password")) {
    return {
      code: "auth/weak-password",
      message: "A senha deve ter pelo menos 6 caracteres.",
    };
  }
  if (combined.includes("auth/too-many-requests")) {
    return {
      code: "auth/too-many-requests",
      message: "Muitas tentativas seguidas. Aguarde alguns minutos ou clique em “Redefinir senha”.",
    };
  }
  if (combined.includes("auth/requires-recent-login")) {
    return {
      code: "auth/requires-recent-login",
      message: "Por segurança, saia e entre novamente antes de definir uma nova senha.",
    };
  }
  if (combined.includes("auth/operation-not-allowed")) {
    return {
      code: "auth/operation-not-allowed",
      message: "Este método de entrada não está disponível no momento. Entre em contato com a SEJUVIR.",
    };
  }
  if (combined.includes("auth/user-disabled")) {
    return {
      code: "auth/user-disabled",
      message: "Esta conta foi desativada. Procure a equipe da SEJUVIR Carutapera.",
    };
  }
  if (combined.includes("auth/popup-closed-by-user")) {
    return {
      code: "auth/popup-closed-by-user",
      message: "A janela do Google foi fechada antes da conclusão.",
    };
  }
  if (combined.includes("auth/popup-blocked")) {
    return {
      code: "auth/popup-blocked",
      message: "O navegador bloqueou a janela de login. Permita pop-ups e tente novamente.",
    };
  }

  return {
    code: code || "auth/error",
    message: toFriendlyUiError(err, "register"),
  };
}

// Per-UID in-flight deduplication prevents concurrent create/update races between
// onAuthStateChanged and explicit signIn/register flows.
const inflightBootstrapMap = new Map<string, Promise<FirebaseUserRecord>>();

async function getUserSnapServerFirst(userRef: ReturnType<typeof doc>) {
  try {
    return await getDocFromServer(userRef);
  } catch (serverErr: any) {
    const msg = String(serverErr?.message || "").toLowerCase();
    if (msg.includes("offline") || msg.includes("unavailable") || msg.includes("network")) {
      return await getDoc(userRef);
    }
    throw serverErr;
  }
}

async function resolveOrBootstrapUserInternal(
  fbUser: User,
  meta?: RegisterMetadata
): Promise<FirebaseUserRecord> {
  const uid = fbUser.uid;
  const email = (fbUser.email || "").toLowerCase().trim();
  const isSejuvirMainAdmin = uid === SEJUVIR_ADMIN_UID;
  const requestedName = meta?.displayName?.trim() || "";
  const displayName = isSejuvirMainAdmin
    ? "SEJUVIR Carutapera (Admin Principal)"
    : (requestedName || fbUser.displayName || email.split("@")[0] || "Usuário").slice(0, 200);
  const isVerified = Boolean(fbUser.emailVerified);

  let isAdminUser = isSejuvirMainAdmin || (isVerified && email === BOOTSTRAP_ADMIN_EMAIL);
  if (!isAdminUser && isVerified) {
    try {
      const adminSnap = await getDoc(doc(db, "admins", uid));
      if (adminSnap.exists()) isAdminUser = true;
    } catch {
      // Non-admin users receive permission denied; ignore safely
    }
  }

  const userRef = doc(db, "users", uid);
  let userSnap;
  try {
    userSnap = await getUserSnapServerFirst(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  if (userSnap.exists()) {
    const data = userSnap.data() as Record<string, any>;
    const wantsRecruiterUpgrade =
      !isAdminUser && meta?.role === "recruiter" && data.role === "candidate";
    const resolvedRole: "candidate" | "recruiter" | "admin" = isAdminUser
      ? "admin"
      : wantsRecruiterUpgrade
      ? "recruiter"
      : data.role === "recruiter" || data.role === "admin"
      ? data.role
      : "candidate";

    const pendingUpdates: Record<string, any> = {};
    if (!data.uid) {
      pendingUpdates.uid = uid;
    }
    if (isAdminUser && data.role !== "admin") {
      pendingUpdates.role = "admin";
    } else if (wantsRecruiterUpgrade) {
      pendingUpdates.role = "recruiter";
      if (requestedName) pendingUpdates.name = requestedName.slice(0, 200);
      if (meta?.representative_name) {
        pendingUpdates.representative_name = meta.representative_name.trim().slice(0, 200);
      }
      if (meta?.phone) pendingUpdates.phone = meta.phone.trim().slice(0, 60);
      if (meta?.cnpj) pendingUpdates.cnpj = meta.cnpj.trim().slice(0, 40);
      if (meta?.segment) pendingUpdates.segment = meta.segment.trim().slice(0, 150);
    }

    if (Object.keys(pendingUpdates).length > 0) {
      pendingUpdates.updated_at = serverTimestamp();
      try {
        await updateDoc(userRef, pendingUpdates);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }

    return {
      uid,
      id: typeof data.id === "number" ? data.id : Date.now(),
      email: String(data.email || email).toLowerCase().trim(),
      name: String(pendingUpdates.name || data.name || displayName),
      role: resolvedRole,
      emailVerified: isVerified || isSejuvirMainAdmin,
      force_password_change: Boolean(data.force_password_change),
      avatar_url: data.avatar_url || fbUser.photoURL || null,
      headline: data.headline || null,
      representative_name: pendingUpdates.representative_name ?? data.representative_name ?? null,
      phone: pendingUpdates.phone ?? data.phone ?? null,
      cnpj: pendingUpdates.cnpj ?? data.cnpj ?? null,
      segment: pendingUpdates.segment ?? data.segment ?? null,
    };
  }

  // Check if a pre-registered company (recruiter) doc exists for this verified email
  let inheritedCompany: Record<string, any> | null = null;
  if (!isAdminUser && isVerified && email && meta?.role !== "recruiter") {
    try {
      const companyQ = query(collection(db, "users"), where("email", "==", email));
      const companySnap = await getDocs(companyQ);
      const recruiterDoc = companySnap.docs.find((d) => d.data()?.role === "recruiter");
      if (recruiterDoc) {
        inheritedCompany = recruiterDoc.data();
      }
    } catch {
      // Safe fallback if no pre-registered company exists
    }
  }

  const initialRole: "candidate" | "recruiter" | "admin" = isAdminUser
    ? "admin"
    : meta?.role === "recruiter" || inheritedCompany
    ? "recruiter"
    : "candidate";

  const numericId =
    typeof inheritedCompany?.id === "number"
      ? inheritedCompany.id
      : Math.floor(10000 + Math.random() * 89000);

  const resolvedName = String(inheritedCompany?.name || displayName).slice(0, 200);
  const cleanRep = meta?.representative_name?.trim()
    ? meta.representative_name.trim().slice(0, 200)
    : inheritedCompany?.representative_name || null;
  const cleanPhone = meta?.phone?.trim()
    ? meta.phone.trim().slice(0, 60)
    : inheritedCompany?.phone || null;
  const cleanCnpj = meta?.cnpj?.trim()
    ? meta.cnpj.trim().slice(0, 40)
    : inheritedCompany?.cnpj || null;
  const cleanSegment = meta?.segment?.trim()
    ? meta.segment.trim().slice(0, 150)
    : inheritedCompany?.segment || null;

  const computedHeadline =
    initialRole === "recruiter"
      ? `Empresa: ${resolvedName}${cleanSegment ? ` • ${cleanSegment}` : ""}`.slice(0, 300)
      : inheritedCompany?.headline || null;

  const newUserDoc: Record<string, any> = {
    id: numericId,
    uid,
    email,
    name: resolvedName,
    role: initialRole,
    force_password_change: false,
    avatar_url: fbUser.photoURL && fbUser.photoURL.length <= 450000 ? fbUser.photoURL : null,
    ...(computedHeadline ? { headline: computedHeadline } : {}),
    ...(cleanRep ? { representative_name: cleanRep } : {}),
    ...(cleanPhone ? { phone: cleanPhone } : {}),
    ...(cleanCnpj ? { cnpj: cleanCnpj } : {}),
    ...(cleanSegment ? { segment: cleanSegment } : {}),
    created_at: serverTimestamp(),
    updated_at: serverTimestamp(),
  };

  try {
    await setDoc(userRef, newUserDoc);
  } catch (err) {
    // Recover gracefully if another concurrent trigger just created the same user doc
    try {
      const retrySnap = await getUserSnapServerFirst(userRef);
      if (retrySnap.exists()) {
        const retryData = retrySnap.data() as Record<string, any>;
        return {
          uid,
          id: typeof retryData.id === "number" ? retryData.id : numericId,
          email: String(retryData.email || email).toLowerCase().trim(),
          name: String(retryData.name || resolvedName),
          role:
            retryData.role === "admin" || retryData.role === "recruiter"
              ? retryData.role
              : initialRole,
          emailVerified: isVerified || isSejuvirMainAdmin,
          force_password_change: Boolean(retryData.force_password_change),
          avatar_url: retryData.avatar_url || null,
          headline: retryData.headline || null,
          representative_name: retryData.representative_name || null,
          phone: retryData.phone || null,
          cnpj: retryData.cnpj || null,
          segment: retryData.segment || null,
        };
      }
    } catch {
      // Proceed to standardized Firestore error handling below
    }
    handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
  }

  // Claim any legacy profile matching this verified email if missing ownerUid
  if (isVerified && email) {
    try {
      const legacyQ = query(collection(db, "profiles"), where("email", "==", email));
      const legacySnap = await getDocs(legacyQ);
      for (const profDoc of legacySnap.docs) {
        const pData = profDoc.data();
        if (!pData.ownerUid) {
          await updateDoc(doc(db, "profiles", sanitizeDocId(profDoc.id)), {
            ownerUid: uid,
            updated_at: serverTimestamp(),
          });
        }
      }
    } catch {
      // Non-fatal if no matching profile exists yet
    }
  }

  return {
    uid,
    id: numericId,
    email,
    name: resolvedName,
    role: initialRole,
    emailVerified: isVerified || isSejuvirMainAdmin,
    force_password_change: false,
    avatar_url: newUserDoc.avatar_url,
    headline: newUserDoc.headline || null,
    representative_name: newUserDoc.representative_name || null,
    phone: newUserDoc.phone || null,
    cnpj: newUserDoc.cnpj || null,
    segment: newUserDoc.segment || null,
  };
}

function resolveOrBootstrapUser(
  fbUser: User,
  meta?: RegisterMetadata
): Promise<FirebaseUserRecord> {
  const existing = inflightBootstrapMap.get(fbUser.uid);
  if (existing && !meta) {
    return existing;
  }
  const run = (existing ? existing.then(() => resolveOrBootstrapUserInternal(fbUser, meta)) : resolveOrBootstrapUserInternal(fbUser, meta))
    .finally(() => {
      if (inflightBootstrapMap.get(fbUser.uid) === run) {
        inflightBootstrapMap.delete(fbUser.uid);
      }
    });
  inflightBootstrapMap.set(fbUser.uid, run);
  return run;
}

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userRecord, setUserRecord] = useState<FirebaseUserRecord | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const manualAuthFlowCountRef = useRef(0);

  const refreshUserRecord = useCallback(async () => {
    const active = auth.currentUser;
    if (!active) {
      setUserRecord(null);
      return null;
    }
    try {
      await active.reload();
    } catch {
      // Ignore reload failure if offline
    }
    const latest = auth.currentUser || active;
    setFirebaseUser(latest);
    const resolved = await resolveOrBootstrapUser(latest);
    setUserRecord(resolved);
    return resolved;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        // When an explicit signIn/register flow is in flight, let that flow drive
        // resolveOrBootstrapUser (with optional metadata) so we never create a race.
        if (manualAuthFlowCountRef.current === 0) {
          try {
            const resolved = await resolveOrBootstrapUser(fbUser);
            setUserRecord(resolved);
          } catch (err) {
            console.error("Erro ao sincronizar conta:", (err as any)?.message || err);
          }
        }
      } else {
        setUserRecord(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<FirebaseUserRecord | null> => {
    setSigningIn(true);
    manualAuthFlowCountRef.current += 1;
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!result.user) return null;
      setFirebaseUser(result.user);
      const resolved = await resolveOrBootstrapUser(result.user);
      setUserRecord(resolved);
      return resolved;
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      throw new AuthFlowError(formatted.message, formatted.code);
    } finally {
      manualAuthFlowCountRef.current = Math.max(0, manualAuthFlowCountRef.current - 1);
      setSigningIn(false);
    }
  }, []);

  const signInWithEmailPassword = useCallback(
    async (emailOrLogin: string, password: string): Promise<FirebaseUserRecord | null> => {
      const cleanEmail = normalizeLoginIdentifier(emailOrLogin);
      setSigningIn(true);
      manualAuthFlowCountRef.current += 1;
      try {
        const result = await signInWithEmailAndPassword(auth, cleanEmail, password);
        if (!result.user) return null;
        setFirebaseUser(result.user);
        const resolved = await resolveOrBootstrapUser(result.user);
        setUserRecord(resolved);
        return resolved;
      } catch (err) {
        const formatted = formatFirebaseAuthError(err);
        throw new AuthFlowError(formatted.message, formatted.code);
      } finally {
        manualAuthFlowCountRef.current = Math.max(0, manualAuthFlowCountRef.current - 1);
        setSigningIn(false);
      }
    },
    []
  );

  const registerWithEmailPassword = useCallback(
    async (
      email: string,
      password: string,
      displayNameOrMeta?: string | RegisterMetadata
    ): Promise<FirebaseUserRecord | null> => {
      const cleanEmail = email.toLowerCase().trim();
      const meta: RegisterMetadata =
        typeof displayNameOrMeta === "string"
          ? { displayName: displayNameOrMeta }
          : displayNameOrMeta || {};

      setSigningIn(true);
      manualAuthFlowCountRef.current += 1;
      try {
        const result = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        if (!result.user) return null;
        if (meta.displayName && meta.displayName.trim()) {
          try {
            await updateProfile(result.user, {
              displayName: meta.displayName.trim().slice(0, 200),
            });
          } catch {
            // Non-fatal
          }
        }
        sendEmailVerification(result.user).catch(() => {});
        setFirebaseUser(result.user);
        const resolved = await resolveOrBootstrapUser(result.user, meta);
        setUserRecord(resolved);
        return resolved;
      } catch (err) {
        const formatted = formatFirebaseAuthError(err);
        throw new AuthFlowError(formatted.message, formatted.code);
      } finally {
        manualAuthFlowCountRef.current = Math.max(0, manualAuthFlowCountRef.current - 1);
        setSigningIn(false);
      }
    },
    []
  );

  const sendResetPasswordEmail = useCallback(async (email: string) => {
    const cleanEmail = normalizeLoginIdentifier(email);
    if (!cleanEmail || !cleanEmail.includes("@")) {
      throw new AuthFlowError("Informe um e-mail válido para redefinir a senha.", "auth/invalid-email");
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      throw new AuthFlowError(formatted.message, formatted.code);
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    const active = auth.currentUser;
    if (!active) {
      throw new AuthFlowError(
        "Entre na sua conta primeiro para reenviar o e-mail de verificação.",
        "auth/no-current-user"
      );
    }
    try {
      await sendEmailVerification(active);
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      throw new AuthFlowError(formatted.message, formatted.code);
    }
  }, []);

  const changeCurrentUserPassword = useCallback(async (newPassword: string) => {
    const active = auth.currentUser;
    if (!active) {
      throw new AuthFlowError("Sessão expirada. Entre novamente para atualizar a senha.", "auth/no-current-user");
    }
    if (!newPassword || newPassword.length < 6) {
      throw new AuthFlowError("A nova senha deve ter pelo menos 6 caracteres.", "auth/weak-password");
    }
    try {
      await updatePassword(active, newPassword);
      await updateDoc(doc(db, "users", active.uid), {
        force_password_change: false,
        updated_at: serverTimestamp(),
      });
      setUserRecord((prev) => (prev ? { ...prev, force_password_change: false } : prev));
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      throw new AuthFlowError(formatted.message, formatted.code);
    }
  }, []);

  const logoutFirebase = useCallback(async () => {
    await signOut(auth);
    setFirebaseUser(null);
    setUserRecord(null);
  }, []);

  return (
    <FirebaseContext.Provider
      value={{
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
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error("useFirebase deve ser usado dentro de FirebaseProvider");
  }
  return ctx;
}
