"""Image decoding, validation, and dimension normalization using OpenCV and NumPy."""

from dataclasses import dataclass

import cv2
import numpy as np

from app.config import settings


class ImageValidationError(Exception):
    """Raised when an uploaded image fails size, MIME, or decode validation."""

    def __init__(self, status_code: int, detail: str) -> None:
        self.status_code = status_code
        self.detail = detail
        super().__init__(detail)


@dataclass(frozen=True)
class DecodedImage:
    """In-memory BGR image paired with its original filename and dimensions."""

    image_bgr: np.ndarray
    filename: str
    width: int
    height: int


def decode_image_bytes(
    raw_bytes: bytes,
    filename: str | None,
    content_type: str | None,
) -> DecodedImage:
    """Validate uploaded bytes and decode them into an OpenCV BGR array."""
    safe_name = filename or "uploaded_image.png"

    if not raw_bytes:
        raise ImageValidationError(400, f"Uploaded file '{safe_name}' is empty.")

    if len(raw_bytes) > settings.max_file_size_bytes:
        max_mb = settings.max_file_size_bytes // (1024 * 1024)
        raise ImageValidationError(
            413,
            f"File '{safe_name}' exceeds the {max_mb} MB upload limit.",
        )

    if content_type and content_type not in settings.allowed_mime_types:
        raise ImageValidationError(
            400,
            f"Unsupported content type '{content_type}' for '{safe_name}'.",
        )

    buffer = np.frombuffer(raw_bytes, dtype=np.uint8)
    decoded = cv2.imdecode(buffer, cv2.IMREAD_COLOR)
    if decoded is None or decoded.size == 0:
        raise ImageValidationError(
            400,
            f"Unable to decode '{safe_name}' as a valid image.",
        )

    height, width = decoded.shape[:2]
    return DecodedImage(
        image_bgr=decoded,
        filename=safe_name,
        width=width,
        height=height,
    )


@dataclass(frozen=True)
class AlignmentResult:
    """Result of optional feature/ECC alignment of target onto baseline."""

    aligned_bgr: np.ndarray
    valid_mask: np.ndarray | None
    aligned: bool
    method: str


def normalize_pair(
    baseline: DecodedImage,
    target: DecodedImage,
) -> tuple[np.ndarray, np.ndarray, bool]:
    """Resize target image to match baseline dimensions when they differ."""
    if (target.height, target.width) == (baseline.height, baseline.width):
        return baseline.image_bgr, target.image_bgr, False

    shrinking = target.width > baseline.width or target.height > baseline.height
    interpolation = cv2.INTER_AREA if shrinking else cv2.INTER_LINEAR
    resized_target = cv2.resize(
        target.image_bgr,
        (baseline.width, baseline.height),
        interpolation=interpolation,
    )
    return baseline.image_bgr, resized_target, True


def _warp_with_mask(
    image_bgr: np.ndarray,
    matrix: np.ndarray,
    width: int,
    height: int,
    flags: int,
) -> tuple[np.ndarray, np.ndarray]:
    """Warp image and generate a binary mask of valid non-border pixels."""
    warped = cv2.warpAffine(
        image_bgr,
        matrix,
        (width, height),
        flags=flags,
        borderMode=cv2.BORDER_CONSTANT,
        borderValue=(0, 0, 0),
    )
    ones = np.full((height, width), 255, dtype=np.uint8)
    mask_flags = cv2.INTER_NEAREST | (flags & cv2.WARP_INVERSE_MAP)
    valid_mask = cv2.warpAffine(
        ones,
        matrix,
        (width, height),
        flags=mask_flags,
        borderMode=cv2.BORDER_CONSTANT,
        borderValue=0,
    )
    return warped, valid_mask


def align_target_to_baseline(
    baseline_bgr: np.ndarray,
    target_bgr: np.ndarray,
) -> AlignmentResult:
    """Align target frame to baseline using ORB partial-affine with ECC fallback."""
    if np.array_equal(baseline_bgr, target_bgr):
        return AlignmentResult(
            aligned_bgr=target_bgr,
            valid_mask=None,
            aligned=False,
            method="already_aligned",
        )

    height, width = baseline_bgr.shape[:2]
    gray_base = cv2.cvtColor(baseline_bgr, cv2.COLOR_BGR2GRAY)
    gray_target = cv2.cvtColor(target_bgr, cv2.COLOR_BGR2GRAY)

    # 1. Try ORB keypoint matching + RANSAC partial-affine (handles larger shifts cleanly).
    orb = cv2.ORB_create(nfeatures=1000)
    kp_base, desc_base = orb.detectAndCompute(gray_base, None)
    kp_target, desc_target = orb.detectAndCompute(gray_target, None)

    if (
        desc_base is not None
        and desc_target is not None
        and len(kp_base) >= 8
        and len(kp_target) >= 8
    ):
        matcher = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True)
        matches = sorted(matcher.match(desc_target, desc_base), key=lambda m: m.distance)
        good_matches = matches[: max(12, len(matches) // 2)]

        if len(good_matches) >= 8:
            src_pts = np.float32(
                [kp_target[m.queryIdx].pt for m in good_matches]
            ).reshape(-1, 1, 2)
            dst_pts = np.float32(
                [kp_base[m.trainIdx].pt for m in good_matches]
            ).reshape(-1, 1, 2)

            matrix, inliers = cv2.estimateAffinePartial2D(
                src_pts,
                dst_pts,
                method=cv2.RANSAC,
                ransacReprojThreshold=4.0,
            )
            if matrix is not None and inliers is not None and int(np.sum(inliers)) >= 6:
                scale = float(np.hypot(matrix[0, 0], matrix[1, 0]))
                if 0.75 <= scale <= 1.35:
                    warped, valid_mask = _warp_with_mask(
                        target_bgr, matrix, width, height, cv2.INTER_LINEAR
                    )
                    return AlignmentResult(
                        aligned_bgr=warped,
                        valid_mask=valid_mask,
                        aligned=True,
                        method="orb_affine",
                    )

    # 2. Fallback: ECC Euclidean alignment for subtle sub-pixel/small camera shifts.
    warp_matrix = np.eye(2, 3, dtype=np.float32)
    criteria = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 80, 1e-4)
    try:
        _, warp_matrix = cv2.findTransformECC(
            gray_base,
            gray_target,
            warp_matrix,
            cv2.MOTION_EUCLIDEAN,
            criteria,
        )
        warped, valid_mask = _warp_with_mask(
            target_bgr,
            warp_matrix,
            width,
            height,
            cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP,
        )
        return AlignmentResult(
            aligned_bgr=warped,
            valid_mask=valid_mask,
            aligned=True,
            method="ecc_euclidean",
        )
    except cv2.error:
        return AlignmentResult(
            aligned_bgr=target_bgr,
            valid_mask=None,
            aligned=False,
            method="skipped_low_features",
        )
