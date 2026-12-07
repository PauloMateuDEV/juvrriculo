import express from "express";
import { isFirebaseReady, testFirebaseConnection } from "./firebase.ts";
import {
  AdminOperationError,
  setCompanyPassword,
  setCompanyTemporaryPassword,
  verifyAdminCaller,
} from "./firebaseAdmin.ts";

export function createApp() {
  const app = express();

  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));

  // CORS headers
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.header(
      "Access-Control-Allow-Headers",
      "Origin, X-Requested-With, Content-Type, Accept, Authorization"
    );
    if (req.method === "OPTIONS") {
      res.sendStatus(200);
      return;
    }
    next();
  });

  const apiRouter = express.Router();

  apiRouter.get("/health", async (_req, res) => {
    const firebaseReady = isFirebaseReady();
    const fbStatus = await testFirebaseConnection();
    const healthy = firebaseReady && fbStatus.status === "online";

    const payload = {
      status: healthy ? "ok" : firebaseReady ? "degraded" : "unavailable",
      timestamp: new Date().toISOString(),
      service: "Juvrrículo SEJUVIR Carutapera",
      platform: process.env.NETLIFY ? "Netlify Serverless Functions" : "Node.js / Express",
      environment: process.env.NODE_ENV || "development",
      version: "3.0.0",
      databaseAvailable: healthy,
      engine: "Firebase Firestore",
      firebase: fbStatus,
    };

    if (!firebaseReady) {
      return res.status(503).json(payload);
    }
    return res.json(payload);
  });

  apiRouter.post("/admin/companies/reset-password", async (req, res) => {
    const diagnosticId = `RST-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
    try {
      const caller = await verifyAdminCaller(req.headers.authorization);
      const {
        targetDocId,
        targetUid,
        targetEmail,
        targetName,
        newPassword,
        confirmPassword,
        forcePasswordChange,
      } = req.body || {};

      const pwd = String(newPassword || "");
      const confirm = confirmPassword !== undefined ? String(confirmPassword) : pwd;
      if (pwd !== confirm) {
        return res.status(400).json({
          error: "As senhas digitadas não conferem.",
          code: "PASSWORD_MISMATCH",
          diagnosticId,
        });
      }

      const result = await setCompanyPassword({
        caller,
        targetDocId: typeof targetDocId === "string" ? targetDocId : undefined,
        targetUid: typeof targetUid === "string" ? targetUid : undefined,
        targetEmail: String(targetEmail || ""),
        targetName: String(targetName || ""),
        newPassword: pwd,
        forcePasswordChange: Boolean(forcePasswordChange),
      });

      return res.json({
        ok: true,
        diagnosticId,
        targetUid: result.targetUid,
        targetEmail: result.targetEmail,
        createdAuthAccount: result.createdAuthAccount,
        message: result.createdAuthAccount
          ? "Conta de acesso criada e nova senha salva com sucesso no Firebase Auth."
          : "Nova senha da empresa salva com sucesso no Firebase Auth.",
      });
    } catch (err) {
      if (err instanceof AdminOperationError) {
        console.warn(
          `[AdminPasswordReset][${diagnosticId}] status=${err.status} code=${err.code}`
        );
        return res.status(err.status).json({
          error: err.message,
          code: err.code,
          diagnosticId,
        });
      }
      console.error(
        `[AdminPasswordReset][${diagnosticId}] unexpected_error=${String((err as any)?.message || err)}`
      );
      return res.status(500).json({
        error: "Não foi possível salvar a nova senha neste momento.",
        code: "INTERNAL_ERROR",
        diagnosticId,
      });
    }
  });

  apiRouter.post("/admin/companies/temp-password", async (req, res) => {
    const diagnosticId = `RST-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
    try {
      const caller = await verifyAdminCaller(req.headers.authorization);
      const { targetDocId, targetUid, targetEmail, targetName, temporaryPassword } = req.body || {};

      const result = await setCompanyTemporaryPassword({
        caller,
        targetDocId: typeof targetDocId === "string" ? targetDocId : undefined,
        targetUid: typeof targetUid === "string" ? targetUid : undefined,
        targetEmail: String(targetEmail || ""),
        targetName: String(targetName || ""),
        temporaryPassword: String(temporaryPassword || ""),
      });

      return res.json({
        ok: true,
        diagnosticId,
        targetUid: result.targetUid,
        targetEmail: result.targetEmail,
        message:
          "Senha temporária definida com sucesso. A empresa deverá alterá-la no próximo acesso.",
      });
    } catch (err) {
      if (err instanceof AdminOperationError) {
        console.warn(
          `[AdminPasswordReset][${diagnosticId}] status=${err.status} code=${err.code}`
        );
        return res.status(err.status).json({
          error: err.message,
          code: err.code,
          diagnosticId,
        });
      }
      console.error(
        `[AdminPasswordReset][${diagnosticId}] unexpected_error=${String((err as any)?.message || err)}`
      );
      return res.status(500).json({
        error: "Não foi possível definir a senha temporária neste momento.",
        code: "INTERNAL_ERROR",
        diagnosticId,
      });
    }
  });

  app.use("/api", apiRouter);
  app.use("/.netlify/functions/api", apiRouter);

  // Unhandled API routes always return JSON 404
  app.all(["/api/*", "/.netlify/functions/api/*"], (req, res) => {
    res.status(404).json({
      error: `Endpoint da API não encontrado: ${req.method} ${req.path}`,
      code: "API_NOT_FOUND",
    });
  });

  // Global Error Handler
  app.use((err: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error("Global Express error caught:", err);
    const isApiReq =
      req.path.startsWith("/api") ||
      req.path.includes("functions") ||
      req.xhr ||
      req.headers.accept?.includes("json");

    if (isApiReq) {
      return res.status(err?.status || 500).json({
        error: err?.message || "Erro interno do servidor",
        code: err?.code || "INTERNAL_ERROR",
      });
    }

    res.status(500).send("Internal Server Error: " + (err?.message || ""));
  });

  return app;
}
