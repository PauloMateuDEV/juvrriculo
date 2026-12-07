import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createApp } from "./server/createApp.ts";

process.on("unhandledRejection", (r) => console.warn("⚠️ [Server] Unhandled rejection:", r));
process.on("uncaughtException", (e: any) => console.warn("⚠️ [Server] Uncaught exception:", e?.message));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = createApp();
  const PORT = parseInt(process.env.PORT || "3000", 10);

  // Frontend mounting: Static serving in production (or when dist exists), Vite middleware in development
  const distPath = path.resolve(__dirname, "dist");
  const distIndexHtml = path.resolve(distPath, "index.html");
  const hasDist = fs.existsSync(distIndexHtml);
  const isProduction = process.env.NODE_ENV === "production" || (!process.env.VITE_DEV && hasDist);

  if (isProduction && hasDist) {
    console.log("📦 Serving production build from dist/");
    app.use(
      express.static(distPath, {
        maxAge: "1d",
        setHeaders: (res, filePath) => {
          if (filePath.endsWith("index.html")) {
            res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
          }
        },
      })
    );
    app.use("/assets", express.static(path.resolve(distPath, "assets"), { maxAge: "1y", immutable: true }));

    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) {
        return res.status(404).json({ error: "Endpoint não encontrado", path: req.path });
      }
      if (
        req.path.startsWith("/assets/") ||
        /\.(js|css|map|json|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot)$/i.test(req.path)
      ) {
        return res.status(404).type("text/plain").send("Recurso estático não encontrado: " + req.path);
      }
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.sendFile(distIndexHtml, (err) => {
        if (err) next(err);
      });
    });
  } else {
    console.log("⚡ Mounting Vite in middleware mode for development & preview...");
    try {
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } catch (vErr: any) {
      console.warn("⚠️ [Vite] Could not mount dev middleware, falling back to static files:", vErr?.message);
      if (hasDist) {
        app.use(express.static(distPath));
        app.get("*", (_req, res) => res.sendFile(distIndexHtml));
      }
    }
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Juvrrículo Server running on http://0.0.0.0:${PORT}`);
    console.log(`📡 Health API available at http://0.0.0.0:${PORT}/api/health`);
  });

  const shutdown = () => {
    console.log("Shutting down gracefully...");
    server.close(() => {
      console.log("Server closed cleanly.");
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 3000);
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

startServer().catch((err) => {
  console.error("Fatal server startup error:", err);
  process.exit(1);
});
