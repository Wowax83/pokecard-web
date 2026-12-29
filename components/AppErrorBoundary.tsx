'use client';

import { Component, type ReactNode } from 'react';

export default class AppErrorBoundary extends Component<
  { children: ReactNode; resetKey?: string },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; resetKey?: string }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: { resetKey?: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error: unknown) {
    console.error('App-Fehler abgefangen:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="px-4 pb-28 pt-8 text-center">
          <div className="rounded-3xl border border-edge bg-surface p-6">
            <div className="text-sm font-extrabold">Ansicht konnte nicht geladen werden</div>
            <div className="mt-1 text-[11px] text-foreground/50">Die App ist nicht hängen geblieben – bitte einmal neu laden.</div>
            <button
              onClick={() => {
                this.setState({ hasError: false });
                if (typeof window !== 'undefined') window.location.reload();
              }}
              className="mt-4 rounded-full bg-primary px-4 py-2 text-[12px] font-extrabold text-background"
            >
              Neu laden
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
