import type { DetectedRegion } from "../../types/analysis";

interface ChangeOverlayCanvasProps {
  baseSrc: string;
  overlayLayerSrc?: string;
  layerOpacity?: number;
  imageWidth: number;
  imageHeight: number;
  regions: DetectedRegion[];
  selectedRegionId: number | null;
  hoveredRegionId: number | null;
  showBoxes: boolean;
  revealKey: string;
  onSelectRegion: (id: number | null) => void;
  onHoverRegion: (id: number | null) => void;
}

/**
 * Renders the visualization frame with a smooth heatmap/layer reveal and
 * interactive SVG bounding-box overlays synchronized with RegionInspector.
 */
export function ChangeOverlayCanvas({
  baseSrc,
  overlayLayerSrc,
  layerOpacity = 1,
  imageWidth,
  imageHeight,
  regions,
  selectedRegionId,
  hoveredRegionId,
  showBoxes,
  revealKey,
  onSelectRegion,
  onHoverRegion,
}: ChangeOverlayCanvasProps) {
  const strokeUnit = Math.max(1.5, imageWidth / 340);

  return (
    <div className="overlay-canvas-wrap">
      <img
        src={baseSrc}
        alt="Comparison visualization base"
        className="overlay-canvas-wrap__img"
      />

      {overlayLayerSrc && (
        <img
          key={revealKey}
          src={overlayLayerSrc}
          alt="Change detection heatmap layer"
          className="overlay-canvas-wrap__layer heatmap-reveal"
          style={{ opacity: layerOpacity }}
        />
      )}

      {showBoxes && regions.length > 0 && (
        <svg
          className="overlay-canvas-wrap__svg"
          viewBox={`0 0 ${imageWidth} ${imageHeight}`}
          preserveAspectRatio="none"
          role="img"
          aria-label="Interactive detected change region boxes"
        >
          {regions.map((region) => {
            const isHighlighted =
              region.id === selectedRegionId || region.id === hoveredRegionId;
            const isDimmed =
              selectedRegionId !== null &&
              region.id !== selectedRegionId &&
              region.id !== hoveredRegionId;

            return (
              <g
                key={region.id}
                style={{ cursor: "pointer", opacity: isDimmed ? 0.35 : 1 }}
                onClick={() =>
                  onSelectRegion(selectedRegionId === region.id ? null : region.id)
                }
                onMouseEnter={() => onHoverRegion(region.id)}
                onMouseLeave={() => onHoverRegion(null)}
              >
                <rect
                  x={region.x}
                  y={region.y}
                  width={region.width}
                  height={region.height}
                  fill={isHighlighted ? "rgba(112, 216, 255, 0.2)" : "rgba(22, 139, 206, 0.06)"}
                  stroke={isHighlighted ? "#70D8FF" : "#168BCE"}
                  strokeWidth={isHighlighted ? strokeUnit * 1.8 : strokeUnit}
                  strokeDasharray={isHighlighted ? undefined : `${strokeUnit * 4} ${strokeUnit * 2}`}
                  className="region-rect-reveal"
                />
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
