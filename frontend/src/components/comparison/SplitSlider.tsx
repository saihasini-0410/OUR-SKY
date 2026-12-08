import { useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { MoveHorizontal } from "lucide-react";

interface SplitSliderProps {
  beforeSrc: string;
  afterSrc: string;
  leftLabel?: string;
  rightLabel?: string;
}

/**
 * Interactive pointer & keyboard-accessible before/after image comparison slider.
 */
export function SplitSlider({
  beforeSrc,
  afterSrc,
  leftLabel = "BEFORE (BASELINE)",
  rightLabel = "AFTER / OUTPUT",
}: SplitSliderProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPercent(Math.min(100, Math.max(0, pct)));
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    updateFromClientX(event.clientX);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateFromClientX(event.clientX);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDragging(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 3;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setSplitPercent((prev) => Math.max(0, prev - step));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setSplitPercent((prev) => Math.min(100, prev + step));
    }
  };

  return (
    <div
      ref={containerRef}
      role="slider"
      tabIndex={0}
      aria-label="Before and after comparison split slider"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(splitPercent)}
      className="split-slider"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
    >
      <img src={beforeSrc} alt={leftLabel} className="split-slider__img" draggable={false} />

      <div
        className="split-slider__after-layer"
        style={{ clipPath: `inset(0 0 0 ${splitPercent}%)` }}
      >
        <img src={afterSrc} alt={rightLabel} draggable={false} />
      </div>

      <span className="split-slider__tag split-slider__tag--left">{leftLabel}</span>
      <span className="split-slider__tag split-slider__tag--right">{rightLabel}</span>

      <div className="split-slider__divider" style={{ left: `${splitPercent}%` }}>
        <div className="split-slider__handle" aria-hidden="true">
          <MoveHorizontal size={16} />
        </div>
      </div>
    </div>
  );
}
