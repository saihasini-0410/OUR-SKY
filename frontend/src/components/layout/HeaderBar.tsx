import { RefreshCw, ShieldCheck } from "lucide-react";

interface HeaderBarProps {
  backendOnline: boolean | null;
  engineName: string;
  onRefreshHealth: () => void;
}

export function HeaderBar({
  backendOnline,
  engineName,
  onRefreshHealth,
}: HeaderBarProps) {
  const statusLabel =
    backendOnline === null
      ? "API: CHECKING..."
      : backendOnline
        ? `API: ONLINE (${engineName})`
        : "API: OFFLINE";

  return (
    <header className="header-bar hud-card">
      <div className="header-bar__brand">
        <div className="header-bar__icon">
          <img
            src="/branding/our-sky-logo-small.svg"
            alt="OUR SKY logo"
            className="header-bar__logo-img"
            width={58}
            height={54}
          />
        </div>
        <div className="header-bar__brand-text">
          <h1 className="header-bar__title">OUR SKY</h1>
          <p className="header-bar__subtitle">
            SATELLITE IMAGE CHANGE DETECTION SYSTEM
          </p>
        </div>
      </div>

      <div className="header-bar__status-group">
        <span className="status-pill" title="Permanent visual identity">
          <ShieldCheck size={14} color="#70D8FF" aria-hidden="true" />
          THEME: NAVY-NEON
        </span>

        <button
          type="button"
          className="status-pill neon-btn neon-btn--sm"
          onClick={onRefreshHealth}
          title="Re-check FastAPI backend status"
        >
          <span
            className={`status-dot ${
              backendOnline ? "status-dot--live" : "status-dot--offline"
            }`}
            aria-hidden="true"
          />
          <span>{statusLabel}</span>
          <RefreshCw size={12} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
