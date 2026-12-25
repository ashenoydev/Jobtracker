import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('App runtime error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100dvh',
            padding: '24px',
            backgroundColor: '#1A1625',
            color: '#FFFFFF',
            textAlign: 'center',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          <h2 style={{ fontSize: '24px', fontWeight: 900, marginBottom: '12px' }}>
            Job Tracker
          </h2>
          <p style={{ color: '#A098C8', maxWidth: '440px', marginBottom: '24px', fontSize: '15px' }}>
            {this.state.error?.message || 'An unexpected error occurred while loading.'}
          </p>
          <button
            onClick={() => {
              if (window.caches) {
                window.caches.keys().then((names) => Promise.all(names.map((n) => window.caches.delete(n))));
              }
              window.location.reload();
            }}
            type="button"
            style={{
              padding: '12px 28px',
              borderRadius: '24px',
              border: 'none',
              backgroundColor: '#5B4FED',
              color: '#FFFFFF',
              fontWeight: 900,
              fontSize: '15px',
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(91, 79, 237, 0.4)',
            }}
          >
            Refresh &amp; Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);

// Register service worker with aggressive update check
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        reg.update();
      })
      .catch((err) => {
        console.warn('SW registration failed:', err);
      });
  });
}
