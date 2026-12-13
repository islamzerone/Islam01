import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg,#edf1f4)] text-[var(--tx,#14212b)]">
          <div className="w-full max-w-md rounded-3xl border border-[var(--bd,#d8e0e6)] bg-[var(--card,#ffffff)] p-6 text-center shadow-xl space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[color-mix(in_srgb,var(--pri,#0b5d57)_14%,transparent)] text-[var(--pri,#0b5d57)] flex items-center justify-center">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-bold">Something went wrong</h1>
              <p className="text-sm text-[var(--mut,#5b6b78)]">
                کچھ تکنیکی مسئلہ پیش آ گیا ہے۔ براہِ کرم ایپ دوبارہ لوڈ کریں۔
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--pri,#0b5d57)] text-white text-sm font-bold min-h-[44px]"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reload App</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
