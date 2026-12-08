"""Pydantic models for the Image Change Detection API."""

from typing import Literal

from pydantic import BaseModel, Field

DetectionMode = Literal["hybrid", "ssim", "pixel"]


class ImageMetadata(BaseModel):
    """Metadata describing an uploaded image after normalization and optional alignment."""

    filename: str
    width: int
    height: int
    resized_to_match: bool = False
    aligned: bool = False
    alignment_method: str = "none"


class DetectedRegion(BaseModel):
    """A single contiguous changed region extracted from the diff mask."""

    id: int = Field(..., ge=1)
    x: int = Field(..., ge=0)
    y: int = Field(..., ge=0)
    width: int = Field(..., ge=1)
    height: int = Field(..., ge=1)
    area_px: int = Field(..., ge=1)
    area_percent: float = Field(..., ge=0.0, le=100.0)
    centroid_x: int = Field(..., ge=0)
    centroid_y: int = Field(..., ge=0)
    intensity: float = Field(..., ge=0.0, le=1.0)


class ComparisonMetrics(BaseModel):
    """Quantitative metrics summarizing the detected visual differences."""

    changed_pixels: int = Field(..., ge=0)
    total_pixels: int = Field(..., ge=1)
    change_percentage: float = Field(..., ge=0.0, le=100.0)
    region_count: int = Field(..., ge=0)
    threshold_used: int = Field(..., ge=1, le=255)
    min_area_used: int = Field(..., ge=1)
    ssim_score: float = Field(..., ge=0.0, le=1.0)
    detection_mode: str = "hybrid"
    processing_time_ms: float = Field(..., ge=0.0)


class RenderedImages(BaseModel):
    """Base64-encoded PNG data URLs for frontend inspection and export."""

    baseline_preview: str
    target_preview: str
    heatmap: str
    overlay: str
    mask: str


class AnalyzeResponse(BaseModel):
    """Full comparison response returned by POST /api/analyze."""

    analysis_id: str
    engine: str
    baseline: ImageMetadata
    target: ImageMetadata
    metrics: ComparisonMetrics
    regions: list[DetectedRegion]
    images: RenderedImages
    pipeline_logs: list[str]


class HealthResponse(BaseModel):
    """Backend health and visual theme metadata."""

    status: str
    app_name: str
    version: str
    engine: str
    theme: dict[str, str]
