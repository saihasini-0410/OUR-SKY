import { Crosshair, Layers } from "lucide-react";
import type { DetectedRegion } from "../../types/analysis";

interface RegionInspectorProps {
  regions: DetectedRegion[];
  selectedRegionId: number | null;
  hoveredRegionId: number | null;
  onSelectRegion: (id: number | null) => void;
  onHoverRegion: (id: number | null) => void;
}

export function RegionInspector({
  regions,
  selectedRegionId,
  hoveredRegionId,
  onSelectRegion,
  onHoverRegion,
}: RegionInspectorProps) {
  return (
    <aside className="hud-panel">
      <div className="section-heading">
        <div>
          <div className="section-heading__eyebrow">REGION INSPECTOR</div>
          <h3 className="section-heading__title">
            {regions.length} Detected Region{regions.length === 1 ? "" : "s"}
          </h3>
        </div>

        {selectedRegionId !== null && (
          <button
            type="button"
            className="neon-btn neon-btn--ghost neon-btn--sm"
            onClick={() => onSelectRegion(null)}
          >
            <Layers size={13} aria-hidden="true" />
            SHOW ALL
          </button>
        )}
      </div>

      {regions.length === 0 ? (
        <div className="terminal-banner">
          <span className="terminal-banner__prompt">$&gt;</span>
          No changed regions exceeded the current threshold and minimum area filter.
        </div>
      ) : (
        <div className="region-list">
          {regions.map((region) => {
            const isActive =
              region.id === selectedRegionId || region.id === hoveredRegionId;
            const intensityPct = Math.round(region.intensity * 100);

            return (
              <button
                key={region.id}
                type="button"
                className={`region-item ${isActive ? "region-item--active" : ""}`}
                onClick={() =>
                  onSelectRegion(selectedRegionId === region.id ? null : region.id)
                }
                onMouseEnter={() => onHoverRegion(region.id)}
                onMouseLeave={() => onHoverRegion(null)}
              >
                <div className="region-item__top">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    <Crosshair size={14} aria-hidden="true" />
                    REGION #{region.id}
                  </span>
                  <span>{region.area_percent}% surface</span>
                </div>

                <div className="region-item__meta">
                  <span>
                    BOX: ({region.x}, {region.y}) {region.width}x{region.height}
                  </span>
                  <span>AREA: {region.area_px} px</span>
                  <span>INTENSITY: {intensityPct}%</span>
                </div>

                <div className="intensity-bar" aria-hidden="true">
                  <div
                    className="intensity-bar__fill"
                    style={{ width: `${Math.max(6, intensityPct)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </aside>
  );
}
