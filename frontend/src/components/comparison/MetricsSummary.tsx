import { Download, FileJson, RotateCcw, SlidersHorizontal } from "lucide-react";
import type { AnalyzeResponse } from "../../types/analysis";

interface MetricsSummaryProps {
  result: AnalyzeResponse;
  onAdjustParams: () => void;
  onResetAll: () => void;
}

function triggerDownload(href: string, filename: string) {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function MetricsSummary({
  result,
  onAdjustParams,
  onResetAll,
}: MetricsSummaryProps) {
  const { metrics, baseline, target, analysis_id } = result;

  const handleExportJson = () => {
    const report = {
      analysis_id: result.analysis_id,
      engine: result.engine,
      baseline: result.baseline,
      target: result.target,
      metrics: result.metrics,
      regions: result.regions,
      pipeline_logs: result.pipeline_logs,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `change-report-${analysis_id}.json`);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <div className="hud-panel">
        <div className="section-heading" style={{ marginBottom: "14px" }}>
          <div>
            <div className="section-heading__eyebrow">
              STAGE 03 // ANALYSIS COMPLETE (#{analysis_id})
            </div>
            <h2 className="section-heading__title">
              {baseline.filename} vs. {target.filename} ({baseline.width}x{baseline.height} px)
            </h2>
          </div>

          <div className="control-actions">
            <button
              type="button"
              className="neon-btn neon-btn--ghost neon-btn--sm"
              onClick={onAdjustParams}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              ADJUST PARAMS
            </button>
            <button
              type="button"
              className="neon-btn neon-btn--sm"
              onClick={() => triggerDownload(result.images.heatmap, `heatmap-${analysis_id}.png`)}
            >
              <Download size={14} aria-hidden="true" />
              HEATMAP PNG
            </button>
            <button
              type="button"
              className="neon-btn neon-btn--sm"
              onClick={() => triggerDownload(result.images.overlay, `overlay-${analysis_id}.png`)}
            >
              <Download size={14} aria-hidden="true" />
              OVERLAY PNG
            </button>
            <button
              type="button"
              className="neon-btn neon-btn--sm"
              onClick={handleExportJson}
            >
              <FileJson size={14} aria-hidden="true" />
              EXPORT JSON
            </button>
            <button
              type="button"
              className="neon-btn neon-btn--sm"
              onClick={onResetAll}
            >
              <RotateCcw size={14} aria-hidden="true" />
              NEW SCAN
            </button>
          </div>
        </div>

        <div className="metrics-grid">
          <div className="metric-card hud-card">
            <span className="metric-card__label">SURFACE CHANGE</span>
            <span className="metric-card__value">{metrics.change_percentage}%</span>
            <span className="metric-card__sub">
              {metrics.changed_pixels.toLocaleString()} / {metrics.total_pixels.toLocaleString()} px
            </span>
          </div>

          <div className="metric-card hud-card">
            <span className="metric-card__label">SSIM SIMILARITY</span>
            <span className="metric-card__value">
              {(metrics.ssim_score * 100).toFixed(2)}%
            </span>
            <span className="metric-card__sub">
              score: {metrics.ssim_score.toFixed(4)} • mode: {metrics.detection_mode}
            </span>
          </div>

          <div className="metric-card hud-card">
            <span className="metric-card__label">DETECTED REGIONS</span>
            <span className="metric-card__value">{metrics.region_count}</span>
            <span className="metric-card__sub">
              threshold {metrics.threshold_used} • min {metrics.min_area_used} px^2
            </span>
          </div>

          <div className="metric-card hud-card">
            <span className="metric-card__label">PIPELINE TELEMETRY</span>
            <span className="metric-card__value">{metrics.processing_time_ms} ms</span>
            <span className="metric-card__sub">
              {target.aligned
                ? `aligned (${target.alignment_method})`
                : target.resized_to_match
                  ? "target auto-resized"
                  : "native 1:1 frames"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
