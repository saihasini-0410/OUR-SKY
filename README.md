<div align="center">

<img src="frontend/public/branding/our-sky-logo.svg" alt="OUR-SKY Logo" width="260" />

# OUR-SKY

### Satellite Image Change Detection System

[![React](https://img.shields.io/badge/React-18.3-168BCE?style=for-the-badge&logo=react&logoColor=70D8FF&labelColor=061426)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-168BCE?style=for-the-badge&logo=typescript&logoColor=70D8FF&labelColor=061426)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.0-168BCE?style=for-the-badge&logo=vite&logoColor=70D8FF&labelColor=061426)](https://vite.dev/)
[![Python](https://img.shields.io/badge/Python-3.12%2B-168BCE?style=for-the-badge&logo=python&logoColor=70D8FF&labelColor=061426)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-168BCE?style=for-the-badge&logo=fastapi&logoColor=70D8FF&labelColor=061426)](https://fastapi.tiangolo.com/)
[![OpenCV](https://img.shields.io/badge/OpenCV-4.10-168BCE?style=for-the-badge&logo=opencv&logoColor=70D8FF&labelColor=061426)](https://opencv.org/)
[![NumPy](https://img.shields.io/badge/NumPy-2.1-168BCE?style=for-the-badge&logo=numpy&logoColor=70D8FF&labelColor=061426)](https://numpy.org/)

A decoupled computer-vision web application for detecting, quantifying, and inspecting visual differences between **Before (Baseline)** and **After (Target)** satellite or aerial image frames.

</div>

---

## Table of Contents

1. [Project Overview & Problem Statement](#project-overview--problem-statement)
2. [Key Features](#key-features)
3. [Technologies Used](#technologies-used)
4. [System Architecture](#system-architecture)
5. [Project Structure](#project-structure)
6. [Screenshots](#screenshots)
7. [Installation & Setup](#installation--setup)
8. [Running Locally](#running-locally)
9. [Testing & Production Build](#testing--production-build)
10. [Future Enhancements](#future-enhancements)
11. [Author](#author)

---

## Project Overview & Problem Statement

Monitoring surface, structural, and environmental changes across time requires comparing multi-temporal imagery accurately—even when frames differ in resolution, exhibit slight camera or orbital alignment drift, or contain background noise.

**OUR-SKY** addresses this by pairing a dedicated **FastAPI + OpenCV + NumPy + scikit-image** processing service with an interactive **React + TypeScript** telemetry interface:

- **Problem:** Raw pixel subtraction alone produces false positives under minor frame misalignment or illumination variations and lacks structured spatial metrics for analysts.
- **Solution:** OUR-SKY combines optional feature-based frame alignment (**ORB + RANSAC** with **ECC** fallback), **SSIM + Gaussian-smoothed pixel differencing**, morphological noise filtering, contour region extraction, and multi-mode visual overlays inside a unified workspace.

---

## Key Features

### Computer Vision & Analysis Pipeline
- **Three Detection Modes:**
  - `Hybrid (SSIM + Pixel)` — blends structural dissimilarity with direct intensity changes (default).
  - `SSIM Structural` — uses `scikit-image` Structural Similarity Index (`structural_similarity`) mapping.
  - `Pixel Absdiff` — Gaussian-blurred (`5×5`) grayscale absolute pixel differencing.
- **Automatic Frame Alignment (`AUTO-ALIGN`):** Optional pre-diff registration of the Target frame onto the Baseline via **ORB** keypoint matching + **RANSAC** partial-affine transformation, with **ECC Euclidean** (`findTransformECC`) fallback and valid-region masking.
- **Dimension Normalization & Validation:** Accepts `PNG`, `JPEG`, `WEBP`, and `BMP` images up to `15 MB` per file and automatically resizes mismatched Target frames to match Baseline dimensions.
- **Configurable Sensitivity & Noise Filtering:** Adjustable diff threshold (`5–200`, default `28`) and minimum contour area filter (`10–1500 px²` in UI, `10–5000 px²` in API, default `40 px²`) backed by morphological open/close filtering.

### Interactive Visualization & Telemetry UI
- **Dual Drag-and-Drop Ingestion:** Load Baseline (`IMG-A`) and Target (`IMG-B`) frames, swap frames, reset workspace, or generate a built-in synthetic test pair via **`LOAD DEMO PAIR`**.
- **Five Comparison View Modes:**
  1. **Heatmap Reveal** — Navy-Cyan intensity heatmap overlaid on Target with adjustable opacity (`15%–100%`) and toggleable region boxes.
  2. **Annotated Overlay** — Translucent cyan highlight mask with numbered bounding boxes (`#1`, `#2`, ...).
  3. **Split Slider** — Interactive horizontal wipe comparing `BEFORE (BASELINE)` against `Overlay`, `Heatmap`, `After`, or `Mask`.
  4. **Side-by-Side** — Paired baseline and annotated overlay cards.
  5. **Binary Mask** — High-contrast binary change mask (`#061426` / `#70D8FF`).
- **Region Inspector & Quantitative Metrics:** Displays surface change percentage, changed pixel count, SSIM similarity score, region count, processing time (`ms`), and an interactive region list with coordinates, area, centroid, and intensity bars.
- **Exportable Outputs & Console Logs:** Live pipeline telemetry log and one-click downloads for **Heatmap PNG**, **Overlay PNG**, and structured **JSON** analysis reports.
- **Navy Blue Neon HUD:** Locked aerospace palette (`#061426` background, `#0A2342` panels, `#168BCE` electric blue, `#70D8FF` neon cyan, `#C6E9FF` text), `JetBrains Mono` typography, animated orbital backdrop, and full `prefers-reduced-motion` support.

---

## Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React `18.3`, TypeScript `5.7`, Vite `6.0`, Lucide React `0.468`, CSS Custom Properties |
| **Backend API** | Python, FastAPI `0.115`, Uvicorn `0.34`, `python-multipart` |
| **Computer Vision** | OpenCV (`opencv-python 4.10`), NumPy `2.1`, scikit-image (`SSIM 0.26`), Pillow `11.0` |
| **Testing** | `pytest 8.3`, `httpx 0.28`, TypeScript Compiler (`tsc -b`) |

---

## System Architecture

The frontend and backend run as decoupled services. During local development, Vite proxies `/api/*` requests from `http://localhost:5173` to the FastAPI backend at `http://127.0.0.1:8000` (configured in `frontend/vite.config.ts`).

```mermaid
flowchart LR
    subgraph Frontend["Frontend — React + TypeScript + Vite (:5173)"]
        UI["HeaderBar & Upload Stage<br/>(DropZoneCard / ControlPanel)"]
        Scan["ScanOverlay &<br/>AnalysisProgress"]
        View["ComparisonViewport &<br/>RegionInspector"]
    end

    subgraph Backend["Backend — FastAPI + OpenCV (:8000)"]
        API["REST Endpoints<br/>GET /api/health<br/>POST /api/analyze"]
        Prep["Preprocessor<br/>Validate, Resize &<br/>ORB/ECC Alignment"]
        Diff["Change Detector<br/>Hybrid / SSIM / Pixel<br/>+ Morphology"]
        Reg["Region Extractor &<br/>Navy-Cyan Visualizer"]
    end

    UI -->|"Multipart FormData<br/>(/api proxy)"| API
    API --> Prep --> Diff --> Reg
    Reg -->|"JSON Metrics, Regions,<br/>Logs & Base64 PNGs"| View
    UI --> Scan --> View
```

### API Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Service metadata, version, health path, and OpenAPI docs link (`/docs`) |
| `GET` | `/api/health` | Backend status, active engine (`opencv-numpy-ssim-v2`), and theme palette |
| `POST` | `/api/analyze` | Accepts `before_image`, `after_image`, `threshold`, `min_area`, `detection_mode`, and `align_images`; returns metrics, regions, logs, and encoded PNG outputs |

---

## Project Structure

```text
image_change_detection/
├── README.md
├── backend/
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py                      # FastAPI entry point & CORS middleware
│   │   ├── config.py                    # Settings, upload limits, theme constants
│   │   ├── api/
│   │   │   └── routes.py                # /api/health and /api/analyze endpoints
│   │   ├── models/
│   │   │   └── schemas.py               # Pydantic request/response contracts
│   │   └── services/
│   │       ├── preprocessor.py          # Decoding, resizing, ORB + ECC alignment
│   │       ├── change_detector.py       # Hybrid, SSIM, and Pixel diff engine
│   │       ├── region_extractor.py      # Contour extraction & region scoring
│   │       └── visualizer.py            # Navy-Cyan LUT heatmap, overlay & mask
│   └── tests/
│       └── test_change_detector.py      # Automated API & CV pipeline tests
└── frontend/
    ├── index.html                       # OUR SKY title & favicon links
    ├── package.json
    ├── vite.config.ts                   # Dev server (:5173) & /api proxy (:8000)
    ├── public/
    │   ├── favicon.svg                  # Compact eye + aperture vector icon
    │   ├── favicon.ico                  # Multi-size browser favicon
    │   ├── favicon-*.png                # 16x16, 32x32, 48x48 PNG icons
    │   ├── apple-touch-icon.png         # 180x180 touch icon
    │   └── branding/                    # Master SVG, small mark & PNG exports
    └── src/
        ├── App.tsx                      # Stage controller (upload / scanning / results)
        ├── services/apiClient.ts        # Fetch client for /api/health & /api/analyze
        ├── types/analysis.ts            # TypeScript contracts mirroring schemas.py
        ├── hooks/                       # Reduced motion & typewriter hooks
        ├── styles/                      # tokens.css, global.css, animations.css
        └── components/
            ├── layout/                  # HeaderBar, SectionTransition
            ├── upload/                  # DropZoneCard, ControlPanel, samplePair
            ├── animations/              # OrbitalBackdrop, ScanOverlay, AnalysisProgress, TerminalLog
            └── comparison/              # ComparisonViewport, ChangeOverlayCanvas, SplitSlider, MetricsSummary, RegionInspector
```

---

## Screenshots

> Add your captured application screenshots to `docs/screenshots/` (or update the paths below) to showcase the live interface.

| Stage | Preview Placeholder |
| :--- | :--- |
| **01 — Upload & Configuration** | `![OUR-SKY Upload Workspace](docs/screenshots/upload-workspace.png)` |
| **02 — Active Scan Telemetry** | `![OUR-SKY Active Scan](docs/screenshots/active-scan.png)` |
| **03 — Heatmap & Region Inspector** | `![OUR-SKY Heatmap Results](docs/screenshots/heatmap-results.png)` |
| **04 — Interactive Split Slider** | `![OUR-SKY Split Slider](docs/screenshots/split-slider.png)` |

---

## Installation & Setup

### Prerequisites
- **Python 3.12+** (with `pip` and `venv`)
- **Node.js 18+** and **npm**

### 1. Backend Setup (`backend/`)

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment and install Python dependencies:

- **Windows (PowerShell):**
  ```powershell
  .\.venv\Scripts\Activate.ps1
  pip install -r requirements.txt
  ```
- **macOS / Linux:**
  ```bash
  source .venv/bin/activate
  pip install -r requirements.txt
  ```

### 2. Frontend Setup (`frontend/`)

```bash
cd frontend
npm install
```

---

## Running Locally

Open **two terminals** from the repository root (`image_change_detection/`):

### Terminal 1 — Start the FastAPI Backend (`:8000`)

- **Windows (PowerShell):**
  ```powershell
  cd backend
  .\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000
  ```
- **macOS / Linux:**
  ```bash
  cd backend
  source .venv/bin/activate
  uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
  ```

Verify the backend API:
- Health endpoint: `http://127.0.0.1:8000/api/health`
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`

### Terminal 2 — Start the Vite Frontend (`:5173`)

```bash
cd frontend
npm run dev
```

Open **`http://localhost:5173`** in your browser. The header status pill will indicate **`API: ONLINE (opencv-numpy-ssim-v2)`** once the backend is reachable.

---

## Testing & Production Build

### Backend Tests (`pytest`)
```bash
cd backend
pytest
```
> On Windows without activating `.venv`, run `.\.venv\Scripts\pytest.exe`.

### Frontend Type-Check & Production Build
```bash
cd frontend
npm run build
npm run preview
```

---

## Future Enhancements

- GeoTIFF / multi-band satellite imagery support with coordinate reference metadata (CRS / bounding-box lat-lon mapping).
- Multi-temporal timeline comparison across more than two acquisition dates.
- Persistent analysis history database and side-by-side historical run comparison.
- Batch folder / tile-based processing for ultra-high-resolution aerial scenes.
- Exportable GeoJSON / Shapefile region footprints alongside existing PNG and JSON reports.

---

## Author

**OUR-SKY Project Author**  
- GitHub: `https://github.com/<your-username>`  
- Project: `OUR-SKY – Satellite Image Change Detection System`
