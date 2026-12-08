import type { SelectedImageSlot } from "../../types/analysis";

interface ScanOverlayProps {
  beforeSlot: SelectedImageSlot;
  afterSlot: SelectedImageSlot;
}

/**
 * Displays both staged frames with an animated neon-cyan laser scan sweep
 * during active backend analysis.
 */
export function ScanOverlay({ beforeSlot, afterSlot }: ScanOverlayProps) {
  const frames = [
    { code: "IMG-A // BASELINE", slot: beforeSlot },
    { code: "IMG-B // TARGET", slot: afterSlot },
  ];

  return (
    <div className="scan-frames-grid">
      {frames.map((frame) => (
        <div key={frame.code} className="scan-frame hud-card">
          <div className="scan-frame__header">
            <span>{frame.code}</span>
            <span>
              {frame.slot.width}x{frame.slot.height} px
            </span>
          </div>

          <div className="scan-frame__viewport">
            <img
              src={frame.slot.previewUrl}
              alt={`${frame.code} scanning preview`}
              className="scan-frame__img"
            />
            <div className="scan-laser-line" aria-hidden="true" />
          </div>
        </div>
      ))}
    </div>
  );
}
