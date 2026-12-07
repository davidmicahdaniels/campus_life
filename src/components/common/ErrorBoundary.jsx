import { Component } from 'react';
import { isStaleBuildError, reloadOnce } from '../../utils/staleBuild';

/** Keeps one broken screen from blanking the whole app, and recovers on its own after a new deploy. */
export default class ErrorBoundary extends Component {
  state = { error: null, reloading: false };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { if (isStaleBuildError(error) && reloadOnce()) this.setState({ reloading: true }); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg p-6">
        <div className="max-w-md text-center">
          <h1 className="text-xl font-bold">{this.state.reloading ? 'Updating Campus Life' : 'This page could not load'}</h1>
          <p className="mt-2 text-sm text-muted">{this.state.reloading ? 'A new version is ready. Reloading now.' : 'Reload the page to try again. If it keeps happening, tell the team which page you were on.'}</p>
          <div className="mt-5 flex justify-center gap-2">
            <button type="button" onClick={() => window.location.reload()} className="h-11 rounded-md bg-brand px-5 text-sm font-semibold text-brand-fg hover:bg-brand-hover">Reload the page</button>
            <a href="/" className="inline-flex h-11 items-center rounded-md border border-line px-5 text-sm font-semibold hover:bg-surface-2">Go home</a>
          </div>
        </div>
      </div>
    );
  }
}
