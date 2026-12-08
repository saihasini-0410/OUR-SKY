"""Automated tests for Milestone 2: OpenCV/NumPy upload & diff backend."""

import sys
from pathlib import Path

import cv2
import numpy as np
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402
from app.services.visualizer import NAVY_CYAN_LUT  # noqa: E402

client = TestClient(app)


def _encode_png(image_bgr: np.ndarray) -> bytes:
    ok, buf = cv2.imencode(".png", image_bgr)
    assert ok
    return buf.tobytes()


def _create_base_canvas(width: int = 200, height: int = 160) -> np.ndarray:
    canvas = np.full((height, width, 3), (38, 20, 6), dtype=np.uint8)
    cv2.rectangle(canvas, (20, 20), (80, 70), (206, 139, 22), -1)
    cv2.circle(canvas, (150, 110), 22, (160, 100, 18), -1)
    return canvas


def test_health_endpoint() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["engine"] == "opencv-numpy-ssim-v2"
    assert payload["theme"]["background"] == "#061426"
    assert payload["theme"]["neon_cyan"] == "#70D8FF"


def test_identical_images_report_zero_change() -> None:
    base = _create_base_canvas()
    png_bytes = _encode_png(base)

    response = client.post(
        "/api/analyze",
        files={
            "before_image": ("before.png", png_bytes, "image/png"),
            "after_image": ("after.png", png_bytes, "image/png"),
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["metrics"]["changed_pixels"] == 0
    assert data["metrics"]["change_percentage"] == 0.0
    assert data["metrics"]["region_count"] == 0
    assert data["metrics"]["ssim_score"] == 1.0
    assert data["metrics"]["detection_mode"] == "hybrid"
    assert data["regions"] == []
    assert data["images"]["heatmap"].startswith("data:image/png;base64,")
    assert data["images"]["overlay"].startswith("data:image/png;base64,")


def test_modified_image_detects_changed_region() -> None:
    before = _create_base_canvas()
    after = before.copy()
    # Add a clear 40x30 rectangle inside the right side of the canvas.
    cv2.rectangle(after, (100, 30), (140, 60), (255, 216, 112), -1)

    response = client.post(
        "/api/analyze",
        files={
            "before_image": ("before.png", _encode_png(before), "image/png"),
            "after_image": ("after.png", _encode_png(after), "image/png"),
        },
        data={"threshold": "25", "min_area": "40"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["metrics"]["changed_pixels"] > 0
    assert data["metrics"]["change_percentage"] > 0.0
    assert data["metrics"]["region_count"] >= 1

    primary = data["regions"][0]
    assert primary["x"] <= 105 and primary["x"] + primary["width"] >= 135
    assert primary["y"] <= 35 and primary["y"] + primary["height"] >= 55
    assert len(data["pipeline_logs"]) >= 4


def test_different_dimensions_auto_resize() -> None:
    before = _create_base_canvas(width=200, height=160)
    after = _create_base_canvas(width=400, height=320)

    response = client.post(
        "/api/analyze",
        files={
            "before_image": ("before.png", _encode_png(before), "image/png"),
            "after_image": ("after.png", _encode_png(after), "image/png"),
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["target"]["resized_to_match"] is True
    assert data["target"]["width"] == 200
    assert data["target"]["height"] == 160


def test_invalid_image_returns_400() -> None:
    before = _create_base_canvas()
    response = client.post(
        "/api/analyze",
        files={
            "before_image": ("before.png", _encode_png(before), "image/png"),
            "after_image": ("broken.png", b"not-a-valid-image", "image/png"),
        },
    )

    assert response.status_code == 400
    assert "Unable to decode" in response.json()["detail"]


def test_navy_cyan_lut_has_no_purple_or_pink() -> None:
    # Across every BGR entry, Blue >= Green >= Red guarantees zero purple/pink hues.
    b = NAVY_CYAN_LUT[:, 0, 0]
    g = NAVY_CYAN_LUT[:, 0, 1]
    r = NAVY_CYAN_LUT[:, 0, 2]
    assert bool(np.all(b >= g))
    assert bool(np.all(g >= r))


def test_ssim_mode_reports_structural_similarity() -> None:
    before = _create_base_canvas()
    after = before.copy()
    cv2.rectangle(after, (100, 30), (145, 70), (255, 216, 112), -1)

    response = client.post(
        "/api/analyze",
        files={
            "before_image": ("before.png", _encode_png(before), "image/png"),
            "after_image": ("after.png", _encode_png(after), "image/png"),
        },
        data={"detection_mode": "ssim", "threshold": "28", "min_area": "40"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["metrics"]["detection_mode"] == "ssim"
    assert 0.0 <= data["metrics"]["ssim_score"] < 1.0
    assert data["metrics"]["region_count"] >= 1


def test_alignment_corrects_shifted_image() -> None:
    # Create a textured 240x180 scene with plenty of corner features for ORB/ECC.
    rng = np.random.default_rng(42)
    base = np.full((180, 240, 3), (38, 20, 6), dtype=np.uint8)
    for _ in range(35):
        x1, y1 = int(rng.integers(15, 190)), int(rng.integers(15, 130))
        w, h = int(rng.integers(12, 34)), int(rng.integers(12, 34))
        color = (int(rng.integers(120, 250)), int(rng.integers(80, 200)), int(rng.integers(10, 70)))
        cv2.rectangle(base, (x1, y1), (x1 + w, y1 + h), color, 2)

    # Shift target by (8, 5) pixels to simulate camera jitter.
    shift_matrix = np.float32([[1, 0, 8], [0, 1, 5]])
    shifted = cv2.warpAffine(base, shift_matrix, (240, 180), borderMode=cv2.BORDER_REFLECT)

    unaligned_resp = client.post(
        "/api/analyze",
        files={
            "before_image": ("before.png", _encode_png(base), "image/png"),
            "after_image": ("after.png", _encode_png(shifted), "image/png"),
        },
        data={"align_images": "false", "detection_mode": "pixel", "threshold": "25"},
    )
    aligned_resp = client.post(
        "/api/analyze",
        files={
            "before_image": ("before.png", _encode_png(base), "image/png"),
            "after_image": ("after.png", _encode_png(shifted), "image/png"),
        },
        data={"align_images": "true", "detection_mode": "pixel", "threshold": "25"},
    )

    assert unaligned_resp.status_code == 200
    assert aligned_resp.status_code == 200

    unaligned = unaligned_resp.json()
    aligned = aligned_resp.json()
    assert aligned["target"]["aligned"] is True
    assert aligned["metrics"]["change_percentage"] < unaligned["metrics"]["change_percentage"]
    assert aligned["metrics"]["ssim_score"] > unaligned["metrics"]["ssim_score"]


def test_invalid_detection_mode_returns_422() -> None:
    before = _create_base_canvas()
    png_bytes = _encode_png(before)
    response = client.post(
        "/api/analyze",
        files={
            "before_image": ("before.png", png_bytes, "image/png"),
            "after_image": ("after.png", png_bytes, "image/png"),
        },
        data={"detection_mode": "unknown"},
    )
    assert response.status_code == 422
