import { ArrowLeftRight, Crosshair, Play, RotateCcw, Sparkles } from "lucide-react";
import type { DetectionMode } from "../../types/analysis";

interface ControlPanelProps {
  threshold: number;
  minArea: number;
  detectionMode: DetectionMode;
  alignImages: boolean;
  hasAnyImage: boolean;
  canRunScan: boolean;
  isScanning: boolean;
  onThresholdChange: (value: number) => void;
  onMinAreaChange: (value: number) => void;
  onDetectionModeChange: (mode: DetectionMode) => void;
  onToggleAlignImages: () => void;
  onLoadSamplePair: () => void;
  onSwapImages: () => void;
  onResetAll: () => void;
  onRunScan: () => void;
}

export function ControlPanel({
  threshold,
  minArea,
  detectionMode,
  alignImages,
  hasAnyImage,
  canRunScan,
  isScanning,
  onThresholdChange,
  onMinAreaChange,
  onDetectionModeChange,
  onToggleAlignImages,
  onLoadSamplePair,
  onSwapImages,
  onResetAll,
  onRunScan,
}: ControlPanelProps) {
  return (
    <div className="hud-panel hud-card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          paddingBottom: "12px",
          borderBottom: "1px solid rgba(22, 139, 206, 0.25)",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "0.75rem", color: "#7FAAC9", letterSpacing: "0.08em" }}>
            DETECTION ENGINE:
          </span>
          <div className="tab-group" role="radiogroup" aria-label="Detection mode">
            {(
              [
                ["hybrid", "HYBRID (SSIM + PIXEL)"],
                ["ssim", "SSIM STRUCTURAL"],
                ["pixel", "PIXEL ABSDIFF"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={detectionMode === mode}
                disabled={isScanning}
                className={`tab-btn ${detectionMode === mode ? "tab-btn--active" : ""}`}
                onClick={() => onDetectionModeChange(mode)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={alignImages}
          disabled={isScanning}
          className={`neon-btn neon-btn--sm ${alignImages ? "neon-btn--primary" : "neon-btn--ghost"}`}
          onClick={onToggleAlignImages}
          title="Automatically align shifted Target frames to Baseline via ORB/ECC before diffing"
        >
          <Crosshair size={14} aria-hidden="true" />
          AUTO-ALIGN: {alignImages ? "ON" : "OFF"}
        </button>
      </div>

      <div className="control-panel">
        <label className="slider-field">
          <span className="slider-field__label">
            <span>DIFF THRESHOLD (LOWER = MORE SENSITIVE)</span>
            <span className="slider-field__value">{threshold}</span>
          </span>
          <input
            type="range"
            min={5}
            max={200}
            step={1}
            value={threshold}
            disabled={isScanning}
            onChange={(event) => onThresholdChange(Number(event.target.value))}
            className="neon-range"
          />
        </label>

        <label className="slider-field">
          <span className="slider-field__label">
            <span>MIN REGION AREA (PX^2 NOISE FILTER)</span>
            <span className="slider-field__value">{minArea} px</span>
          </span>
          <input
            type="range"
            min={10}
            max={1500}
            step={10}
            value={minArea}
            disabled={isScanning}
            onChange={(event) => onMinAreaChange(Number(event.target.value))}
            className="neon-range"
          />
        </label>

        <div className="control-actions">
          <button
            type="button"
            className="neon-btn neon-btn--ghost"
            disabled={isScanning}
            onClick={onLoadSamplePair}
          >
            <Sparkles size={15} aria-hidden="true" />
            LOAD DEMO PAIR
          </button>

          <button
            type="button"
            className="neon-btn"
            disabled={isScanning || !hasAnyImage}
            onClick={onSwapImages}
          >
            <ArrowLeftRight size={15} aria-hidden="true" />
            SWAP
          </button>

          <button
            type="button"
            className="neon-btn"
            disabled={isScanning || !hasAnyImage}
            onClick={onResetAll}
          >
            <RotateCcw size={15} aria-hidden="true" />
            RESET
          </button>

          <button
            type="button"
            className="neon-btn neon-btn--primary"
            disabled={!canRunScan || isScanning}
            onClick={onRunScan}
          >
            <Play size={15} aria-hidden="true" />
            {isScanning ? "SCANNING..." : "RUN CHANGE SCAN"}
          </button>
        </div>
      </div>
    </div>
  );
}
