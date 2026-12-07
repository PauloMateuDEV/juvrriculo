import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { FirebaseProvider } from "./components/FirebaseProvider";

if (typeof window !== "undefined") {
  window.addEventListener("error", (event) => {
    console.warn("[Global Error Handler]:", event.message);
  });
  window.addEventListener("unhandledrejection", (event) => {
    console.warn("[Global Unhandled Rejection]:", event.reason);
  });
}

const rootElement = document.getElementById("root");
if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <ErrorBoundary>
        <FirebaseProvider>
          <App />
        </FirebaseProvider>
      </ErrorBoundary>
    </React.StrictMode>
  );
}
