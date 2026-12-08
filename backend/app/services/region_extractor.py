"""Contour-based changed region extraction using OpenCV and NumPy."""

import cv2
import numpy as np

from app.models.schemas import DetectedRegion


def extract_changed_regions(
    binary_mask: np.ndarray,
    diff_gray: np.ndarray,
    min_area: int,
) -> list[DetectedRegion]:
    """Extract bounding boxes and intensity metrics for contiguous changed regions."""
    contours, _ = cv2.findContours(
        binary_mask,
        cv2.RETR_EXTERNAL,
        cv2.CHAIN_APPROX_SIMPLE,
    )

    total_pixels = int(binary_mask.shape[0] * binary_mask.shape[1])
    candidates: list[dict[str, float | int]] = []

    for contour in contours:
        contour_area = float(cv2.contourArea(contour))
        if contour_area < min_area:
            continue

        x, y, width, height = cv2.boundingRect(contour)
        roi_mask = binary_mask[y : y + height, x : x + width]
        roi_diff = diff_gray[y : y + height, x : x + width]

        active_pixels = roi_diff[roi_mask > 0]
        area_px = int(active_pixels.size) if active_pixels.size > 0 else int(contour_area)
        mean_intensity = (
            round(float(np.mean(active_pixels)) / 255.0, 3)
            if active_pixels.size > 0
            else 0.0
        )

        moments = cv2.moments(contour)
        if moments["m00"] > 0:
            centroid_x = int(round(moments["m10"] / moments["m00"]))
            centroid_y = int(round(moments["m01"] / moments["m00"]))
        else:
            centroid_x = x + width // 2
            centroid_y = y + height // 2

        area_percent = (
            round((area_px / total_pixels) * 100.0, 3) if total_pixels > 0 else 0.0
        )

        candidates.append(
            {
                "x": int(x),
                "y": int(y),
                "width": int(width),
                "height": int(height),
                "area_px": max(1, area_px),
                "area_percent": min(100.0, area_percent),
                "centroid_x": centroid_x,
                "centroid_y": centroid_y,
                "intensity": min(1.0, max(0.0, mean_intensity)),
            }
        )

    candidates.sort(key=lambda item: item["area_px"], reverse=True)

    return [
        DetectedRegion(id=index, **item)
        for index, item in enumerate(candidates, start=1)
    ]
