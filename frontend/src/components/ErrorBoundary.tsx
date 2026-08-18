import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

// Error boundary global: evita que cualquier error de renderizado durante la
// ejecución deje la aplicación con pantalla en blanco. Muestra un error
// legible y permite recargar la interfaz.
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Error desconocido' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Error de renderizado capturado:', error, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'var(--bg-page)' }}>
        <div className="max-w-md w-full rounded-2xl border border-rose-500/25 backdrop-blur p-8 text-center shadow-xl" style={{ background: 'var(--bg-surface)' }}>
          <div className="h-12 w-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="h-6 w-6" style={{ color: 'var(--danger)' }} />
          </div>
          <h2 className="text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Algo salió mal</h2>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Ocurrió un error inesperado al mostrar esta sección.
          </p>
          <div className="p-3 rounded-lg border border-rose-500/20 text-[11px] font-mono text-left break-words max-h-32 overflow-y-auto mb-6" style={{ background: 'var(--bg-page)', color: 'var(--danger)' }}>
            {this.state.message}
          </div>
          <button
            onClick={this.handleReload}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold transition-all"
            style={{ background: 'var(--accent)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Recargar Aplicación
          </button>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
