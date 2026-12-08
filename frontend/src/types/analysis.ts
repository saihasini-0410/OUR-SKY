/** TypeScript contracts matching backend/app/models/schemas.py */

export type DetectionMode = "hybrid" | "ssim" | "pixel";

export interface HealthResponse {
  status: string;
  app_name: string;
  version: string;
  engine: string;
  theme: Record<string, string>;
}

export interface ImageMetadata {
  filename: string;
  width: number;
  height: number;
  resized_to_match: boolean;
  aligned: boolean;
  alignment_method: string;
}

export interface DetectedRegion {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  area_px: number;
  area_percent: number;
  centroid_x: number;
  centroid_y: number;
  intensity: number;
}

export interface ComparisonMetrics {
  changed_pixels: number;
  total_pixels: number;
  change_percentage: number;
  region_count: number;
  threshold_used: number;
  min_area_used: number;
  ssim_score: number;
  detection_mode: DetectionMode | string;
  processing_time_ms: number;
}

export interface RenderedImages {
  baseline_preview: string;
  target_preview: string;
  heatmap: string;
  overlay: string;
  mask: string;
}

export interface AnalyzeResponse {
  analysis_id: string;
  engine: string;
  baseline: ImageMetadata;
  target: ImageMetadata;
  metrics: ComparisonMetrics;
  regions: DetectedRegion[];
  images: RenderedImages;
  pipeline_logs: string[];
}

export interface SelectedImageSlot {
  file: File;
  previewUrl: string;
  width: number;
  height: number;
}
