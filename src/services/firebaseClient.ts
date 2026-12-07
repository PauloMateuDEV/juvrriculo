import { initializeApp, getApps } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore, doc, getDocFromServer } from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export { firebaseConfig };

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export class FirestoreOperationError extends Error {
  operationType: OperationType;
  isPermissionDenied: boolean;

  constructor(message: string, operationType: OperationType, isPermissionDenied: boolean) {
    super(message);
    this.name = "FirestoreOperationError";
    this.operationType = operationType;
    this.isPermissionDenied = isPermissionDenied;
  }
}

export function isPermissionOrRuleError(err: unknown): boolean {
  if (err instanceof FirestoreOperationError && err.isPermissionDenied) {
    return true;
  }
  const code = String((err as any)?.code || "").toLowerCase();
  const msg = String((err as any)?.message || "").toLowerCase();
  return (
    code.includes("permission-denied") ||
    msg.includes("missing or insufficient permissions") ||
    msg.includes("permission_denied") ||
    msg.includes("insufficient permissions")
  );
}

export function toFriendlyUiError(
  err: unknown,
  context: "register" | "login" | "job" | "profile" | "application" | "admin" | "general" = "general"
): string {
  const code = String((err as any)?.code || "");
  if (code === "auth/email-already-in-use") {
    return "Este e-mail já está cadastrado. Entre na sua conta. Se esqueceu a senha, clique em “Redefinir senha” para criar uma nova.";
  }

  if (isPermissionOrRuleError(err)) {
    if (context === "register") {
      return "Não foi possível concluir o cadastro. Tente novamente. Se o problema continuar, entre em contato com a SEJUVIR.";
    }
    if (context === "application") {
      return "Não foi possível enviar sua candidatura no momento. Verifique se a vaga continua aberta e tente novamente.";
    }
    if (context === "job") {
      return "Não foi possível salvar ou atualizar esta vaga. Verifique suas permissões ou entre em contato com a SEJUVIR.";
    }
    return "Não foi possível concluir esta operação por restrição de permissão. Se o problema continuar, entre em contato com a SEJUVIR.";
  }

  const rawMsg = err instanceof Error ? err.message : String(err || "");
  const trimmed = rawMsg.trim();
  // Never expose raw JSON, Firestore paths, or internal stack strings to end users
  if (
    !trimmed ||
    trimmed.startsWith("{") ||
    trimmed.includes('"operationType"') ||
    trimmed.includes('"authInfo"') ||
    trimmed.includes("FirebaseError:") ||
    trimmed.includes("users/") ||
    trimmed.includes("job_requests/")
  ) {
    if (context === "register") {
      return "Não foi possível concluir o cadastro. Tente novamente. Se o problema continuar, entre em contato com a SEJUVIR.";
    }
    return "Ocorreu uma falha temporária ao processar sua solicitação. Tente novamente em instantes.";
  }

  return trimmed;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const rawCode = String((error as any)?.code || "").toLowerCase();
  const isPermission =
    rawCode.includes("permission-denied") ||
    rawMessage.toLowerCase().includes("missing or insufficient permissions") ||
    rawMessage.toLowerCase().includes("permission_denied");

  const sanitizedPath = path ? String(path).split("/")[0] : null;
  const diagnosticInfo: FirestoreErrorInfo = {
    error: isPermission ? "permission-denied" : rawCode || "firestore-error",
    authInfo: {
      userId: auth.currentUser?.uid || null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
    },
    operationType,
    path: sanitizedPath,
  };
  console.error("Firestore Diagnostic:", diagnosticInfo);

  const friendlyMessage = isPermission
    ? "Não foi possível concluir esta operação no momento. Se o problema continuar, entre em contato com a SEJUVIR."
    : "Não foi possível concluir a operação no banco de dados. Tente novamente em instantes.";

  throw new FirestoreOperationError(friendlyMessage, operationType, isPermission);
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
testConnection();
