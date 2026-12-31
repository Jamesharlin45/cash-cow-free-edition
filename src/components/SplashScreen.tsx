import { useEffect, useState } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
}

const STEPS = [
  { threshold: 25, label: 'INITIALIZING MATCH DECK...' },
  { threshold: 55, label: 'LOADING DAILY FREE FIXTURES...' },
  { threshold: 85, label: 'VERIFYING FREE EDITION RULES...' },
  { threshold: 100, label: 'CASH COW FREE IS ONLINE' },
];

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const duration = 850;
    const timer = window.setInterval(() => {
      const pct = Math.min(Math.round(((Date.now() - start) / duration) * 100), 100);
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        window.setTimeout(onFinish, 140);
      }
    }, 24);
    return () => window.clearInterval(timer);
  }, [onFinish]);

  const statusText = STEPS.find((s) => progress <= s.threshold)?.label ?? 'CASH COW FREE IS ONLINE';

  return (
    <div className="app-backdrop">
      <section className="splash-screen" aria-label="Loading Cash Cow Free Edition">
        <button
          id="splash-skip-btn"
          type="button"
          className="splash-skip"
          onClick={onFinish}
        >
          Skip
        </button>

        <div className="splash-center">
          <div className="splash-logo-wrap">
            <div className="splash-logo-ring" aria-hidden="true" />
            <div className="splash-logo-inner">
              <img src="/logo.jpg" alt="Cash Cow Emblem" />
            </div>
          </div>

          <div>
            <h1 className="splash-title">Cash Cow</h1>
            <p className="splash-subtitle">Free Daily Sports Predictions</p>
          </div>
        </div>

        <div className="splash-progress-block">
          <div className="splash-progress-meta">
            <span className="splash-status-text">{statusText}</span>
            <span className="splash-percent">{progress}%</span>
          </div>
          <div className="splash-bar-track" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <div className="splash-bar-fill" style={{ width: `${progress}%` }} />
          </div>
          <p className="splash-foot">Standalone Free Edition • No VIP Paywalls • No Tracking Proxy</p>
        </div>
      </section>
    </div>
  );
}
