import { useEffect, useState } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface AnalysisProgressProps {
  targetPercent: number;
  stageLabel: string;
}

/**
 * Smooth animated progress bar and live interpolated percentage counter.
 */
export function AnalysisProgress({ targetPercent, stageLabel }: AnalysisProgressProps) {
  const prefersReducedMotion = useReducedMotion();
  const [displayPercent, setDisplayPercent] = useState<number>(targetPercent);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayPercent(targetPercent);
      return;
    }

    let rafId = 0;
    const step = () => {
      setDisplayPercent((current) => {
        const diff = targetPercent - current;
        if (Math.abs(diff) < 0.4) {
          return targetPercent;
        }
        rafId = window.requestAnimationFrame(step);
        return current + diff * 0.16;
      });
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [prefersReducedMotion, targetPercent]);

  const rounded = Math.min(100, Math.max(0, Math.round(displayPercent)));

  return (
    <div className="hud-panel progress-card" role="progressbar" aria-valuenow={rounded} aria-valuemin={0} aria-valuemax={100}>
      <div className="progress-card__row">
        <span className="progress-card__stage">[PIPELINE] {stageLabel}</span>
        <span className="progress-card__percent">{rounded}%</span>
      </div>

      <div className="progress-track">
        <div className="progress-track__fill" style={{ width: `${rounded}%` }}>
          <div className="progress-track__shimmer" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
