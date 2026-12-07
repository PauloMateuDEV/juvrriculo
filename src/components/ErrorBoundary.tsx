import React from "react";
import { firebaseConfig } from "../services/firebaseClient";

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  isQuotaError: boolean;
  upgradeUrl: string | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: "",
      isQuotaError: false,
      upgradeUrl: null,
    };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const raw = error instanceof Error ? error.message : String(error || "Erro inesperado");
    let displayMsg = "Ocorreu uma instabilidade ao carregar os dados. Recarregue a página para continuar.";
    let isQuotaError = false;
    let upgradeUrl: string | null = null;

    let parsedText = raw;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.error === "string") {
        parsedText = parsed.error;
      }
    } catch {}

    if (
      parsedText.includes("Quota exceeded") ||
      parsedText.includes("Free daily read units per project")
    ) {
      isQuotaError = true;
      displayMsg =
        "O limite diário gratuito de leituras do Firestore foi atingido. A cota é redefinida automaticamente no próximo dia.";
      if (parsedText.includes("Free daily read units per project")) {
        upgradeUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;
      }
    } else if (parsedText.toLowerCase().includes("permission")) {
      displayMsg =
        "Permissão insuficiente para acessar este recurso. Faça login com sua conta Google autorizada e tente novamente.";
    }

    return {
      hasError: true,
      errorMessage: displayMsg,
      isQuotaError,
      upgradeUrl,
    };
  }

  componentDidCatch(error: unknown, errorInfo: React.ErrorInfo) {
    console.error("[ErrorBoundary] Erro capturado:", error, errorInfo);
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      errorMessage: "",
      isQuotaError: false,
      upgradeUrl: null,
    });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 text-slate-800 font-sans">
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full text-center space-y-4">
            <div className="w-16 h-16 bg-blue-50 text-[#0647F7] rounded-2xl flex items-center justify-center mx-auto text-3xl font-black shadow-inner">
              J
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Portal Juvrrículo • SEJUVIR
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Carutapera - MA • Quem Ama Cuida
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs text-amber-900 leading-relaxed text-left">
              <strong>Aviso:</strong> {this.state.errorMessage}
            </div>

            {this.state.upgradeUrl && (
              <a
                href={this.state.upgradeUrl}
                target="_blank"
                rel="noreferrer"
                className="block w-full py-2.5 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs rounded-xl transition-all"
              >
                Abrir painel do Firestore
              </a>
            )}

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={this.handleRetry}
                className="w-full py-3 bg-[#0647F7] hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer"
              >
                Tentar Novamente
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Recarregar Página
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
