import serverless from "serverless-http";
import { createApp } from "../../server/createApp.ts";

const app = createApp();

const netlifyHandler = serverless(app, {
  binary: ["image/png", "image/jpeg", "image/jpg", "image/webp", "application/pdf"],
});

export const handler = async (event: any, context: any) => {
  // Ensure Netlify redirected paths always match Express /api/* routes cleanly
  if (event && typeof event.path === "string") {
    const p = event.path;
    if (
      !p.startsWith("/api") &&
      !p.startsWith("/.netlify/functions/api")
    ) {
      event = {
        ...event,
        path: p.startsWith("/") ? `/api${p}` : `/api/${p}`,
      };
    }
  }
  return netlifyHandler(event, context);
};
