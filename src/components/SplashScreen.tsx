import { useEffect, useState } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
}

const STEPS = [
  { threshold: 25, label: 'CONNECTING TO TIPS SERVER...' },
  { threshold: 55, label: 'LOADING FREE & VIP FIXTURES...' },
  { threshold: 85, label: 'UNLOCKING ALL VIP ROOMS...' },
  { threshold: 100, label: 'CASH COW IS ONLINE' },
];

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const duration = 750;
    const timer = window.setInterval(() => {
      const pct = Math.min(Math.round(((Date.now() - start) / duration) * 100), 100);
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        window.setTimeout(onFinish, 120);
      }
    }, 24);
    return () => window.clearInterval(timer);
  }, [onFinish]);

  const statusText = STEPS.find((s) => progress <= s.threshold)?.label ?? 'CASH COW IS ONLINE';

  return (
    <div className="app-backdrop">
      <section className="splash-screen" aria-label="Loading Cash Cow">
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
            <p className="splash-subtitle">Open VIP &amp; Daily Sports Predictions</p>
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
          <p className="splash-foot">Live Server Feed • Closed Tiers Removed • Zero Paywalls</p>
        </div>
      </section>
    </div>
  );
}
