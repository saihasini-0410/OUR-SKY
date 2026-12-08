import type { AnalyzeResponse, DetectionMode, HealthResponse } from "../types/analysis";

const API_BASE = "/api";

export interface AnalyzeRequestParams {
  beforeFile: File;
  afterFile: File;
  threshold: number;
  minArea: number;
  detectionMode: DetectionMode;
  alignImages: boolean;
  signal?: AbortSignal;
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { detail?: string };
    if (payload.detail) {
      return payload.detail;
    }
  } catch {
    // Fallback to HTTP status text when body is not JSON.
  }
  return `Request failed with status ${response.status} (${response.statusText})`;
}

export async function fetchBackendHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE}/health`, { signal });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  return (await response.json()) as HealthResponse;
}

export async function analyzeImagePair({
  beforeFile,
  afterFile,
  threshold,
  minArea,
  detectionMode,
  alignImages,
  signal,
}: AnalyzeRequestParams): Promise<AnalyzeResponse> {
  const formData = new FormData();
  formData.append("before_image", beforeFile);
  formData.append("after_image", afterFile);
  formData.append("threshold", String(threshold));
  formData.append("min_area", String(minArea));
  formData.append("detection_mode", detectionMode);
  formData.append("align_images", String(alignImages));

  const response = await fetch(`${API_BASE}/analyze`, {
    method: "POST",
    body: formData,
    signal,
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as AnalyzeResponse;
}
