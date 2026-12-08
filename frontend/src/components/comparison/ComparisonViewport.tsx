import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { AnalyzeResponse } from "../../types/analysis";
import { ChangeOverlayCanvas } from "./ChangeOverlayCanvas";
import { RegionInspector } from "./RegionInspector";
import { SplitSlider } from "./SplitSlider";

type ViewMode = "split" | "heatmap" | "overlay" | "side-by-side" | "mask";
type SplitRightSource = "target" | "overlay" | "heatmap" | "mask";

interface ComparisonViewportProps {
  result: AnalyzeResponse;
}

export function ComparisonViewport({ result }: ComparisonViewportProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("heatmap");
  const [splitRight, setSplitRight] = useState<SplitRightSource>("overlay");
  const [heatmapOpacity, setHeatmapOpacity] = useState<number>(85);
  const [showBoxes, setShowBoxes] = useState<boolean>(true);
  const [selectedRegionId, setSelectedRegionId] = useState<number | null>(null);
  const [hoveredRegionId, setHoveredRegionId] = useState<number | null>(null);

  const { images, baseline, regions, analysis_id } = result;

  const splitRightSrc =
    splitRight === "target"
      ? images.target_preview
      : splitRight === "overlay"
        ? images.overlay
        : splitRight === "heatmap"
          ? images.heatmap
          : images.mask;

  const splitRightLabel =
    splitRight === "target"
      ? "AFTER (TARGET)"
      : splitRight === "overlay"
        ? "ANNOTATED OVERLAY"
        : splitRight === "heatmap"
          ? "NAVY-CYAN HEATMAP"
          : "BINARY MASK";

  return (
    <div className="results-workspace">
      <div className="hud-panel">
        <div className="viewport-toolbar">
          <div className="tab-group" role="tablist" aria-label="Visualization modes">
            {(
              [
                ["heatmap", "HEATMAP REVEAL"],
                ["overlay", "ANNOTATED OVERLAY"],
                ["split", "SPLIT SLIDER"],
                ["side-by-side", "SIDE-BY-SIDE"],
                ["mask", "BINARY MASK"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={viewMode === mode}
                className={`tab-btn ${viewMode === mode ? "tab-btn--active" : ""}`}
                onClick={() => setViewMode(mode)}
              >
                {label}
              </button>
            ))}
          </div>

          {(viewMode === "heatmap" || viewMode === "overlay") && (
            <button
              type="button"
              className="neon-btn neon-btn--ghost neon-btn--sm"
              onClick={() => setShowBoxes((prev) => !prev)}
            >
              {showBoxes ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
              {showBoxes ? "BOXES: ON" : "BOXES: OFF"}
            </button>
          )}
        </div>

        <div className="comparison-stage">
          {viewMode === "heatmap" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "0.75rem", color: "#7FAAC9" }}>
                  HEATMAP OPACITY OVER TARGET: <strong style={{ color: "#70D8FF" }}>{heatmapOpacity}%</strong>
                </span>
                <input
                  type="range"
                  min={15}
                  max={100}
                  step={5}
                  value={heatmapOpacity}
                  onChange={(event) => setHeatmapOpacity(Number(event.target.value))}
                  className="neon-range"
                  style={{ maxWidth: "240px" }}
                  aria-label="Heatmap overlay opacity"
                />
              </div>

              <ChangeOverlayCanvas
                baseSrc={images.target_preview}
                overlayLayerSrc={images.heatmap}
                layerOpacity={heatmapOpacity / 100}
                imageWidth={baseline.width}
                imageHeight={baseline.height}
                regions={regions}
                selectedRegionId={selectedRegionId}
                hoveredRegionId={hoveredRegionId}
                showBoxes={showBoxes}
                revealKey={`heatmap-${analysis_id}`}
                onSelectRegion={setSelectedRegionId}
                onHoverRegion={setHoveredRegionId}
              />
            </>
          )}

          {viewMode === "overlay" && (
            <ChangeOverlayCanvas
              baseSrc={images.target_preview}
              overlayLayerSrc={images.overlay}
              layerOpacity={1}
              imageWidth={baseline.width}
              imageHeight={baseline.height}
              regions={regions}
              selectedRegionId={selectedRegionId}
              hoveredRegionId={hoveredRegionId}
              showBoxes={showBoxes}
              revealKey={`overlay-${analysis_id}`}
              onSelectRegion={setSelectedRegionId}
              onHoverRegion={setHoveredRegionId}
            />
          )}

          {viewMode === "split" && (
            <>
              <div className="tab-group" aria-label="Split slider comparison target">
                {(
                  [
                    ["overlay", "RIGHT: OVERLAY"],
                    ["heatmap", "RIGHT: HEATMAP"],
                    ["target", "RIGHT: AFTER"],
                    ["mask", "RIGHT: MASK"],
                  ] as const
                ).map(([srcKey, label]) => (
                  <button
                    key={srcKey}
                    type="button"
                    className={`tab-btn ${splitRight === srcKey ? "tab-btn--active" : ""}`}
                    onClick={() => setSplitRight(srcKey)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <SplitSlider
                beforeSrc={images.baseline_preview}
                afterSrc={splitRightSrc}
                leftLabel="BEFORE (BASELINE)"
                rightLabel={splitRightLabel}
              />
            </>
          )}

          {viewMode === "side-by-side" && (
            <div className="side-by-side-grid">
              <div className="side-by-side-card">
                <span className="side-by-side-card__label">IMG-A // BASELINE</span>
                <img src={images.baseline_preview} alt="Baseline image" />
              </div>
              <div className="side-by-side-card">
                <span className="side-by-side-card__label">IMG-B // ANNOTATED OVERLAY</span>
                <img src={images.overlay} alt="Annotated overlay" className="heatmap-reveal" />
              </div>
            </div>
          )}

          {viewMode === "mask" && (
            <div className="overlay-canvas-wrap">
              <img
                src={images.mask}
                alt="Binary change mask"
                className="overlay-canvas-wrap__img heatmap-reveal"
              />
            </div>
          )}
        </div>
      </div>

      <RegionInspector
        regions={regions}
        selectedRegionId={selectedRegionId}
        hoveredRegionId={hoveredRegionId}
        onSelectRegion={setSelectedRegionId}
        onHoverRegion={setHoveredRegionId}
      />
    </div>
  );
}
