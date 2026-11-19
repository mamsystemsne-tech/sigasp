import { Component } from "react";

export class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("SIGASP frontend error", error, info);
  }

  handleReload = () => {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-lg rounded-[24px] border border-rose-100 bg-white p-8 shadow-xl">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-rose-600">
            Incident interface
          </p>
          <h1 className="mt-3 font-display text-3xl font-semibold text-ink">
            SIGASP doit recharger cet ecran
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            L'action en cours n'a pas ete perdue cote serveur. Les changements hors ligne restent dans la file locale.
          </p>
          {import.meta.env.DEV ? (
            <pre className="mt-4 max-h-40 overflow-auto rounded-2xl bg-rose-50 p-3 text-xs text-rose-700">
              {this.state.error?.message}
            </pre>
          ) : null}
          <button
            type="button"
            className="mt-6 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white"
            onClick={this.handleReload}
          >
            Recharger
          </button>
        </div>
      </div>
    );
  }
}
