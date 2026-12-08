"""Change detection powered by OpenCV pixel-diff and scikit-image SSIM."""

from dataclasses import dataclass

import cv2
import numpy as np
from skimage.metrics import structural_similarity

from app.models.schemas import DetectionMode


@dataclass(frozen=True)
class DiffResult:
    """Difference arrays, SSIM structural similarity score, and pixel counts."""

    diff_gray: np.ndarray
    binary_mask: np.ndarray
    changed_pixels: int
    total_pixels: int
    change_percentage: float
    ssim_score: float


def _safe_ssim_win_size(height: int, width: int) -> int:
    """Select a valid odd SSIM window size <= min(height, width)."""
    min_dim = min(height, width)
    win = min(7, min_dim)
    if win % 2 == 0:
        win -= 1
    return max(3, win)


def compute_change_map(
    baseline_bgr: np.ndarray,
    target_bgr: np.ndarray,
    threshold: int,
    detection_mode: DetectionMode = "hybrid",
    valid_mask: np.ndarray | None = None,
) -> DiffResult:
    """Compute SSIM score and change mask using hybrid, SSIM, or pixel mode."""
    baseline_gray = cv2.cvtColor(baseline_bgr, cv2.COLOR_BGR2GRAY)
    target_gray = cv2.cvtColor(target_bgr, cv2.COLOR_BGR2GRAY)

    baseline_blur = cv2.GaussianBlur(baseline_gray, (5, 5), 0)
    target_blur = cv2.GaussianBlur(target_gray, (5, 5), 0)
    pixel_diff = cv2.absdiff(baseline_blur, target_blur)

    height, width = baseline_gray.shape[:2]
    win_size = _safe_ssim_win_size(height, width)
    mean_ssim, ssim_map = structural_similarity(
        baseline_gray,
        target_gray,
        full=True,
        win_size=win_size,
        data_range=255,
    )

    if valid_mask is not None and np.any(valid_mask > 0):
        ssim_score = float(np.mean(ssim_map[valid_mask > 0]))
    else:
        ssim_score = float(mean_ssim)
    ssim_score = round(min(1.0, max(0.0, ssim_score)), 4)

    ssim_diff = np.clip((1.0 - ssim_map) * 255.0, 0, 255).astype(np.uint8)

    if detection_mode == "pixel":
        diff_gray = pixel_diff
    elif detection_mode == "ssim":
        diff_gray = ssim_diff
    else:
        # Hybrid blends structural dissimilarity with direct intensity changes.
        diff_gray = np.maximum(
            pixel_diff,
            np.clip(ssim_diff.astype(np.float32) * 0.85, 0, 255).astype(np.uint8),
        )

    if valid_mask is not None:
        diff_gray = cv2.bitwise_and(diff_gray, valid_mask)

    _, raw_mask = cv2.threshold(diff_gray, threshold, 255, cv2.THRESH_BINARY)

    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    opened = cv2.morphologyEx(raw_mask, cv2.MORPH_OPEN, kernel, iterations=1)
    binary_mask = cv2.morphologyEx(opened, cv2.MORPH_CLOSE, kernel, iterations=2)

    if valid_mask is not None:
        binary_mask = cv2.bitwise_and(binary_mask, valid_mask)
        total_pixels = max(1, int(np.count_nonzero(valid_mask)))
    else:
        total_pixels = max(1, int(binary_mask.shape[0] * binary_mask.shape[1]))

    changed_pixels = int(np.count_nonzero(binary_mask))
    change_percentage = round((changed_pixels / total_pixels) * 100.0, 3)

    return DiffResult(
        diff_gray=diff_gray,
        binary_mask=binary_mask,
        changed_pixels=changed_pixels,
        total_pixels=total_pixels,
        change_percentage=change_percentage,
        ssim_score=ssim_score,
    )


def compute_basic_diff(
    baseline_bgr: np.ndarray,
    target_bgr: np.ndarray,
    threshold: int,
) -> DiffResult:
    """Compatibility wrapper for basic OpenCV grayscale difference mode."""
    return compute_change_map(
        baseline_bgr,
        target_bgr,
        threshold=threshold,
        detection_mode="pixel",
    )
