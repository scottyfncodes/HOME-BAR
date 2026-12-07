import { Component, type ReactNode } from 'react';
import { STORAGE_KEY } from '../store/store.ts';

/** If a screen fails, say so in plain words and offer the way out. The saved shelf is untouched. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    let backup: string | null = null;
    try { backup = window.localStorage.getItem(STORAGE_KEY); } catch { /* storage is unavailable */ }
    return (
      <main className="solo">
        <div className="empty">
          <h1 className="empty__title">Something went wrong on this page</h1>
          <p className="lead">Your shelf, lists and notes are safe on this device. Reloading usually fixes it.</p>
          <p className="actions">
            <a className="btn btn--primary" href="/">Reload Home Bar</a>
            {backup && <a className="btn btn--quiet" href={`data:application/json;charset=utf-8,${encodeURIComponent(backup)}`} download="home-bar-backup.json">Save a backup first</a>}
          </p>
        </div>
      </main>
    );
  }
}
