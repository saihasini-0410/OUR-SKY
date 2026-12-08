"""Navy Blue Neon visualization rendering (zero purple or pink accents)."""

import base64

import cv2
import numpy as np

from app.models.schemas import DetectedRegion


def _build_navy_cyan_lut() -> np.ndarray:
    """Build a 256x1x3 BGR lookup table from Deep Navy to Neon Cyan / Ice White."""
    # Stops are (intensity, B, G, R) ensuring Blue >= Green >= Red at every point.
    stops = [
        (0, 38, 20, 6),       # #061426 Deep Navy
        (72, 66, 35, 10),     # #0A2342 Dark Blue Panel
        (150, 206, 139, 22),  # #168BCE Electric Blue
        (220, 255, 216, 112), # #70D8FF Neon Cyan
        (255, 255, 248, 230), # #E6F8FF Ice White Peak
    ]

    x_points = np.array([stop[0] for stop in stops], dtype=np.float32)
    lut = np.zeros((256, 1, 3), dtype=np.uint8)
    intensities = np.arange(256, dtype=np.float32)

    for channel_idx in range(3):
        channel_vals = np.array([stop[channel_idx + 1] for stop in stops], dtype=np.float32)
        lut[:, 0, channel_idx] = np.clip(
            np.interp(intensities, x_points, channel_vals),
            0,
            255,
        ).astype(np.uint8)

    return lut


NAVY_CYAN_LUT = _build_navy_cyan_lut()

# Locked BGR colors matching the frontend palette
_BGR_PANEL = (66, 35, 10)        # #0A2342
_BGR_ELECTRIC = (206, 139, 22)   # #168BCE
_BGR_CYAN = (255, 216, 112)      # #70D8FF
_BGR_TEXT = (255, 233, 198)      # #C6E9FF


def render_heatmap(diff_gray: np.ndarray) -> np.ndarray:
    """Map grayscale difference intensity onto the Navy Blue Neon color ramp."""
    max_val = int(np.max(diff_gray))
    if max_val > 0:
        # Boost contrast gently without amplifying near-zero background noise.
        scaled = np.clip((diff_gray.astype(np.float32) / max(max_val, 64)) * 255.0, 0, 255).astype(
            np.uint8
        )
    else:
        scaled = diff_gray

    return cv2.LUT(cv2.cvtColor(scaled, cv2.COLOR_GRAY2BGR), NAVY_CYAN_LUT)


def render_annotated_overlay(
    target_bgr: np.ndarray,
    binary_mask: np.ndarray,
    regions: list[DetectedRegion],
) -> np.ndarray:
    """Overlay translucent cyan highlights and labeled bounding boxes onto target image."""
    overlay = target_bgr.copy()
    mask_bool = binary_mask > 0

    if np.any(mask_bool):
        cyan_fill = np.zeros_like(target_bgr)
        cyan_fill[:, :] = _BGR_CYAN
        blended = cv2.addWeighted(target_bgr, 0.62, cyan_fill, 0.38, 0)
        overlay[mask_bool] = blended[mask_bool]

    for region in regions:
        x1, y1 = region.x, region.y
        x2, y2 = region.x + region.width, region.y + region.height

        # Outer electric-blue glow stroke + crisp neon-cyan inner rectangle
        cv2.rectangle(overlay, (x1, y1), (x2, y2), _BGR_ELECTRIC, 3)
        cv2.rectangle(overlay, (x1, y1), (x2, y2), _BGR_CYAN, 1)

        label = f"#{region.id}"
        (text_w, text_h), baseline = cv2.getTextSize(
            label, cv2.FONT_HERSHEY_SIMPLEX, 0.45, 1
        )
        tag_y1 = max(0, y1 - text_h - baseline - 6)
        tag_y2 = tag_y1 + text_h + baseline + 6
        tag_x2 = min(overlay.shape[1], x1 + text_w + 10)

        cv2.rectangle(overlay, (x1, tag_y1), (tag_x2, tag_y2), _BGR_PANEL, -1)
        cv2.rectangle(overlay, (x1, tag_y1), (tag_x2, tag_y2), _BGR_CYAN, 1)
        cv2.putText(
            overlay,
            label,
            (x1 + 5, tag_y2 - baseline - 3),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.45,
            _BGR_TEXT,
            1,
            cv2.LINE_AA,
        )

    return overlay


def render_binary_mask_preview(binary_mask: np.ndarray) -> np.ndarray:
    """Render binary change mask in Navy (#061426) and Neon Cyan (#70D8FF)."""
    preview = np.zeros((binary_mask.shape[0], binary_mask.shape[1], 3), dtype=np.uint8)
    preview[:, :] = (38, 20, 6)  # #061426
    preview[binary_mask > 0] = _BGR_CYAN
    return preview


def encode_png_data_url(image_bgr: np.ndarray) -> str:
    """Encode an OpenCV BGR image into a PNG base64 data URL."""
    success, encoded = cv2.imencode(".png", image_bgr)
    if not success:
        raise RuntimeError("Failed to encode output image as PNG.")
    b64 = base64.b64encode(encoded.tobytes()).decode("ascii")
    return f"data:image/png;base64,{b64}"
