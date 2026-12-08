"""API endpoints for health checks and OpenCV/NumPy image comparison."""

import time
import uuid

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.config import settings
from app.models.schemas import (
    AnalyzeResponse,
    ComparisonMetrics,
    DetectionMode,
    HealthResponse,
    ImageMetadata,
    RenderedImages,
)
from app.services.change_detector import compute_change_map
from app.services.preprocessor import (
    ImageValidationError,
    align_target_to_baseline,
    decode_image_bytes,
    normalize_pair,
)
from app.services.region_extractor import extract_changed_regions
from app.services.visualizer import (
    encode_png_data_url,
    render_annotated_overlay,
    render_binary_mask_preview,
    render_heatmap,
)

router = APIRouter()
ENGINE_NAME = "opencv-numpy-ssim-v2"


@router.get("/health", response_model=HealthResponse, tags=["system"])
def health_check() -> HealthResponse:
    """Return backend availability and locked Navy Blue Neon theme metadata."""
    return HealthResponse(
        status="ok",
        app_name=settings.app_name,
        version=settings.app_version,
        engine=ENGINE_NAME,
        theme=settings.theme_colors_hex,
    )


@router.post("/analyze", response_model=AnalyzeResponse, tags=["analysis"])
async def analyze_images(
    before_image: UploadFile = File(..., description="Baseline (Before) image file"),
    after_image: UploadFile = File(..., description="Target (After) image file"),
    threshold: int = Form(
        default=settings.default_diff_threshold,
        ge=5,
        le=200,
        description="Pixel intensity difference threshold (5-200)",
    ),
    min_area: int = Form(
        default=settings.min_contour_area_px,
        ge=10,
        le=5000,
        description="Minimum changed region contour area in pixels",
    ),
    detection_mode: DetectionMode = Form(
        default="hybrid",
        description="Detection algorithm: hybrid (SSIM + pixel), ssim, or pixel",
    ),
    align_images: bool = Form(
        default=False,
        description="Automatically align target image to baseline before diffing",
    ),
) -> AnalyzeResponse:
    """Compare two uploaded images with optional alignment, SSIM, and OpenCV diffing."""
    start_ns = time.perf_counter_ns()
    logs: list[str] = []

    before_bytes = await before_image.read()
    after_bytes = await after_image.read()

    try:
        decoded_before = decode_image_bytes(
            before_bytes, before_image.filename, before_image.content_type
        )
        decoded_after = decode_image_bytes(
            after_bytes, after_image.filename, after_image.content_type
        )
    except ImageValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc

    logs.append(
        f"[INIT] Decoded baseline ({decoded_before.width}x{decoded_before.height}) "
        f"and target ({decoded_after.width}x{decoded_after.height})."
    )

    baseline_bgr, target_bgr, resized = normalize_pair(decoded_before, decoded_after)
    if resized:
        logs.append(
            f"[PREP] Resized target image to match baseline ({decoded_before.width}x{decoded_before.height})."
        )
    else:
        logs.append("[PREP] Input dimensions match; no resizing required.")

    valid_mask = None
    aligned = False
    alignment_method = "none"
    if align_images:
        alignment = align_target_to_baseline(baseline_bgr, target_bgr)
        target_bgr = alignment.aligned_bgr
        valid_mask = alignment.valid_mask
        aligned = alignment.aligned
        alignment_method = alignment.method
        logs.append(
            f"[ALIGN] Auto-alignment finished (aligned={aligned}, method={alignment_method})."
        )

    diff_result = compute_change_map(
        baseline_bgr,
        target_bgr,
        threshold=threshold,
        detection_mode=detection_mode,
        valid_mask=valid_mask,
    )
    logs.append(
        f"[DIFF] Mode={detection_mode} | SSIM={diff_result.ssim_score} | "
        f"threshold={threshold} ({diff_result.changed_pixels} changed px / {diff_result.change_percentage}%)."
    )

    regions = extract_changed_regions(
        binary_mask=diff_result.binary_mask,
        diff_gray=diff_result.diff_gray,
        min_area=min_area,
    )
    logs.append(
        f"[REGION] Extracted {len(regions)} changed region(s) with min_area={min_area}px."
    )

    heatmap_bgr = render_heatmap(diff_result.diff_gray)
    overlay_bgr = render_annotated_overlay(target_bgr, diff_result.binary_mask, regions)
    mask_bgr = render_binary_mask_preview(diff_result.binary_mask)

    rendered = RenderedImages(
        baseline_preview=encode_png_data_url(baseline_bgr),
        target_preview=encode_png_data_url(target_bgr),
        heatmap=encode_png_data_url(heatmap_bgr),
        overlay=encode_png_data_url(overlay_bgr),
        mask=encode_png_data_url(mask_bgr),
    )

    elapsed_ms = round((time.perf_counter_ns() - start_ns) / 1_000_000, 2)
    logs.append(f"[DONE] Rendered Navy-Cyan visuals in {elapsed_ms} ms.")

    return AnalyzeResponse(
        analysis_id=uuid.uuid4().hex[:12],
        engine=ENGINE_NAME,
        baseline=ImageMetadata(
            filename=decoded_before.filename,
            width=decoded_before.width,
            height=decoded_before.height,
            resized_to_match=False,
            aligned=False,
            alignment_method="reference",
        ),
        target=ImageMetadata(
            filename=decoded_after.filename,
            width=decoded_before.width if resized else decoded_after.width,
            height=decoded_before.height if resized else decoded_after.height,
            resized_to_match=resized,
            aligned=aligned,
            alignment_method=alignment_method,
        ),
        metrics=ComparisonMetrics(
            changed_pixels=diff_result.changed_pixels,
            total_pixels=diff_result.total_pixels,
            change_percentage=diff_result.change_percentage,
            region_count=len(regions),
            threshold_used=threshold,
            min_area_used=min_area,
            ssim_score=diff_result.ssim_score,
            detection_mode=detection_mode,
            processing_time_ms=elapsed_ms,
        ),
        regions=regions,
        images=rendered,
        pipeline_logs=logs,
    )
