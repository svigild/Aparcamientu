import { Component, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="relative flex h-[100dvh] w-screen flex-col items-center justify-center bg-gray-950 px-6 overflow-hidden">
          {/* Background glow */}
          <div className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-[400px] rounded-full bg-red-600/5 blur-[140px]" />

          <div className="relative flex flex-col items-center text-center max-w-sm">
            <div className="relative mb-6">
              <div className="absolute inset-0 rounded-2xl bg-red-500/15 blur-xl" />
              <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-red-400 to-red-600 shadow-lg shadow-red-500/25">
                <AlertTriangle className="h-8 w-8 text-white" />
              </div>
            </div>
            <h1 className="mb-2.5 text-[22px] font-extrabold tracking-tight text-white">
              Algo salió mal
            </h1>
            <p className="mb-7 text-[14px] font-medium leading-relaxed text-white/30">
              Ha ocurrido un error inesperado. Por favor, recarga la aplicación.
            </p>
            <button
              onClick={this.handleReload}
              className="group flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-blue-500 to-blue-600 px-8 py-4 text-[14px] font-bold text-white shadow-lg shadow-blue-600/25 transition-all duration-200 active:scale-[0.98]"
            >
              <RefreshCw className="h-4 w-4 transition-transform duration-200 group-active:rotate-90" />
              Recargar
            </button>
            {this.state.error && (
              <pre className="mt-6 max-w-full overflow-auto rounded-2xl border border-white/[0.04] bg-white/[0.03] p-4 text-left text-[11px] font-medium text-red-300/60 backdrop-blur-sm">
                {this.state.error.message}
              </pre>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
