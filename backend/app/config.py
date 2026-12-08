"""Central configuration for the Image Change Detection FastAPI backend."""

from dataclasses import dataclass, field


@dataclass(frozen=True)
class Settings:
    """Application settings and locked Navy Blue Neon visualization constants."""

    app_name: str = "Image Change Detection API"
    app_version: str = "0.1.0"
    api_prefix: str = "/api"

    # CORS origins allowed for the decoupled Vite/React frontend
    cors_origins: tuple[str, ...] = (
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    )

    # Upload validation constraints
    max_file_size_bytes: int = 15 * 1024 * 1024  # 15 MB per image
    allowed_mime_types: tuple[str, ...] = (
        "image/png",
        "image/jpeg",
        "image/webp",
        "image/bmp",
    )

    # Default comparison parameters (used in Milestone 2+)
    default_diff_threshold: int = 28
    min_contour_area_px: int = 40

    # Locked Navy Blue Neon palette (BGR tuples for OpenCV, hex for metadata)
    # Strictly no purple or pink hues.
    theme_colors_hex: dict[str, str] = field(
        default_factory=lambda: {
            "background": "#061426",
            "panel": "#0A2342",
            "electric_blue": "#168BCE",
            "neon_cyan": "#70D8FF",
            "text": "#C6E9FF",
        }
    )


settings = Settings()
