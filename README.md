# Image Change Detection

A modular web application for detecting and visualizing visual differences between two images (*Before* and *After*), built with a separated **Python (FastAPI + OpenCV + NumPy)** backend and **React + TypeScript + Vite** frontend.

## Locked Visual Identity (Navy Blue Neon)

- **Deep Navy Background:** `#061426`
- **Dark Blue Panels:** `#0A2342`
- **Electric Blue:** `#168BCE`
- **Neon Cyan:** `#70D8FF`
- **Light Blue Text:** `#C6E9FF`
- **Typography:** Monospace throughout (`JetBrains Mono` / system monospace fallback)
- **Constraint:** No purple or pink accents anywhere in the UI or heatmaps; `prefers-reduced-motion` respected.

## Project Structure

- `backend/` — Separate FastAPI image-processing API
- `frontend/` — React + TypeScript + Vite UI with Navy Blue Neon theme and animations

## Planned Milestones

1. **Milestone 1 (Current):** Folder structure and configuration files
2. **Milestone 2:** FastAPI backend with basic image upload and OpenCV/NumPy diff comparison
3. **Milestone 3:** Frontend Navy Blue Neon shell, starfield/orbital backdrop, and drag-and-drop upload
4. **Milestone 4:** Animated scanning line, progress counter, typing terminal log, and interactive comparison/heatmap views
5. **Milestone 5:** SSIM scoring, image alignment, and advanced region inspection
