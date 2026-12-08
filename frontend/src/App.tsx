import { useCallback, useEffect, useRef, useState } from "react";
import { XCircle } from "lucide-react";
import { AnalysisProgress } from "./components/animations/AnalysisProgress";
import { OrbitalBackdrop } from "./components/animations/OrbitalBackdrop";
import { ScanOverlay } from "./components/animations/ScanOverlay";
import { TerminalLog } from "./components/animations/TerminalLog";
import { ComparisonViewport } from "./components/comparison/ComparisonViewport";
import { MetricsSummary } from "./components/comparison/MetricsSummary";
import { HeaderBar } from "./components/layout/HeaderBar";
import { SectionTransition } from "./components/layout/SectionTransition";
import { ControlPanel } from "./components/upload/ControlPanel";
import { DropZoneCard } from "./components/upload/DropZoneCard";
import { createSyntheticSamplePair } from "./components/upload/samplePair";
import { useReducedMotion } from "./hooks/useReducedMotion";
import { analyzeImagePair, fetchBackendHealth } from "./services/apiClient";
import type { AnalyzeResponse, DetectionMode, SelectedImageSlot } from "./types/analysis";

type AppStage = "upload" | "scanning" | "results";

function readImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Could not read image dimensions."));
    img.src = url;
  });
}

function waitMs(durationMs: number, signal?: AbortSignal): Promise<void> {
  if (durationMs <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(resolve, durationMs);
    signal?.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true }
    );
  });
}

export function App() {
  const prefersReducedMotion = useReducedMotion();

  const [stage, setStage] = useState<AppStage>("upload");
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [engineName, setEngineName] = useState<string>("opencv-numpy");

  const [beforeSlot, setBeforeSlot] = useState<SelectedImageSlot | null>(null);
  const [afterSlot, setAfterSlot] = useState<SelectedImageSlot | null>(null);
  const [threshold, setThreshold] = useState<number>(28);
  const [minArea, setMinArea] = useState<number>(40);
  const [detectionMode, setDetectionMode] = useState<DetectionMode>("hybrid");
  const [alignImages, setAlignImages] = useState<boolean>(false);

  const [scanPercent, setScanPercent] = useState<number>(0);
  const [scanStageLabel, setScanStageLabel] = useState<string>("INITIALIZING");
  const [terminalLines, setTerminalLines] = useState<string[]>([
    "[SYS] Terminal initialized under locked Navy-Cyan visual profile.",
  ]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalyzeResponse | null>(null);

  const activeUrlsRef = useRef<{ before?: string; after?: string }>({});
  const scanAbortRef = useRef<AbortController | null>(null);

  const checkHealth = useCallback(async () => {
    setBackendOnline(null);
    try {
      const health = await fetchBackendHealth();
      setBackendOnline(health.status === "ok");
      setEngineName(health.engine);
    } catch {
      setBackendOnline(false);
    }
  }, []);

  useEffect(() => {
    void checkHealth();
    return () => {
      scanAbortRef.current?.abort();
      if (activeUrlsRef.current.before) {
        URL.revokeObjectURL(activeUrlsRef.current.before);
      }
      if (activeUrlsRef.current.after) {
        URL.revokeObjectURL(activeUrlsRef.current.after);
      }
    };
  }, [checkHealth]);

  const assignSlot = async (side: "before" | "after", file: File) => {
    const objectUrl = URL.createObjectURL(file);
    try {
      const dims = await readImageDimensions(objectUrl);
      const previousUrl = activeUrlsRef.current[side];
      if (previousUrl) {
        URL.revokeObjectURL(previousUrl);
      }
      activeUrlsRef.current[side] = objectUrl;

      const nextSlot: SelectedImageSlot = {
        file,
        previewUrl: objectUrl,
        width: dims.width,
        height: dims.height,
      };

      if (side === "before") {
        setBeforeSlot(nextSlot);
      } else {
        setAfterSlot(nextSlot);
      }

      setErrorMessage(null);
      setAnalysisResult(null);
      setTerminalLines((prev) => [
        ...prev,
        `[STAGE] Loaded ${side.toUpperCase()} frame: ${file.name} (${dims.width}x${dims.height} px).`,
      ]);
    } catch (err) {
      URL.revokeObjectURL(objectUrl);
      setErrorMessage(err instanceof Error ? err.message : "Failed to load selected image.");
    }
  };

  const clearSlot = (side: "before" | "after") => {
    const previousUrl = activeUrlsRef.current[side];
    if (previousUrl) {
      URL.revokeObjectURL(previousUrl);
      activeUrlsRef.current[side] = undefined;
    }

    if (side === "before") {
      setBeforeSlot(null);
    } else {
      setAfterSlot(null);
    }
    setAnalysisResult(null);
    setErrorMessage(null);
  };

  const handleLoadSamplePair = async () => {
    try {
      setErrorMessage(null);
      const { beforeFile, afterFile } = await createSyntheticSamplePair();
      await Promise.all([assignSlot("before", beforeFile), assignSlot("after", afterFile)]);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to generate demo pair.");
    }
  };

  const handleSwapImages = () => {
    const prevBefore = beforeSlot;
    const prevAfter = afterSlot;
    const prevBeforeUrl = activeUrlsRef.current.before;
    const prevAfterUrl = activeUrlsRef.current.after;

    activeUrlsRef.current.before = prevAfterUrl;
    activeUrlsRef.current.after = prevBeforeUrl;
    setBeforeSlot(prevAfter);
    setAfterSlot(prevBefore);
    setAnalysisResult(null);
    setTerminalLines((prev) => [...prev, "[STAGE] Swapped Baseline and Target slots."]);
  };

  const handleResetAll = () => {
    scanAbortRef.current?.abort();
    clearSlot("before");
    clearSlot("after");
    setAnalysisResult(null);
    setErrorMessage(null);
    setStage("upload");
    setTerminalLines(["[SYS] Workspace reset. Ready for new image pair."]);
  };

  const handleCancelScan = () => {
    scanAbortRef.current?.abort();
    setStage("upload");
    setScanPercent(0);
    setTerminalLines((prev) => [...prev, "[ABORT] Scan cancelled by operator."]);
  };

  const handleRunScan = async () => {
    if (!beforeSlot || !afterSlot) {
      return;
    }

    scanAbortRef.current?.abort();
    const controller = new AbortController();
    scanAbortRef.current = controller;

    setStage("scanning");
    setErrorMessage(null);
    setScanPercent(16);
    setScanStageLabel("TRANSMITTING IMAGE PAIR TO FASTAPI");
    setTerminalLines([
      `[SCAN] Dispatching ${beforeSlot.file.name} & ${afterSlot.file.name} (mode=${detectionMode}, align=${alignImages}, threshold=${threshold}, min_area=${minArea})...`,
    ]);

    try {
      const apiPromise = analyzeImagePair({
        beforeFile: beforeSlot.file,
        afterFile: afterSlot.file,
        threshold,
        minArea,
        detectionMode,
        alignImages,
        signal: controller.signal,
      });

      if (!prefersReducedMotion) {
        await waitMs(280, controller.signal);
        setScanPercent(48);
        setScanStageLabel(
          alignImages
            ? "ALIGNING FRAMES & COMPUTING SSIM"
            : "COMPUTING SSIM & PIXEL ABSDIFF"
        );
        await waitMs(320, controller.signal);
        setScanPercent(76);
        setScanStageLabel("EXTRACTING CONTOUR REGIONS & HEATMAP");
      }

      const response = await apiPromise;
      if (controller.signal.aborted) return;

      setBackendOnline(true);
      setScanPercent(100);
      setScanStageLabel("FINALIZING VISUALIZATION VIEWPORT");
      setTerminalLines((prev) => [...prev, ...response.pipeline_logs]);
      setAnalysisResult(response);

      await waitMs(prefersReducedMotion ? 0 : 320, controller.signal);
      if (!controller.signal.aborted) {
        setStage("results");
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to reach the FastAPI backend. Ensure uvicorn is running on port 8000.";
      setErrorMessage(msg);
      setStage("upload");
      setTerminalLines((prev) => [...prev, `[ERROR] ${msg}`]);
    }
  };

  return (
    <div className="app-root">
      <OrbitalBackdrop />

      <div className="app-container">
        <HeaderBar
          backendOnline={backendOnline}
          engineName={engineName}
          onRefreshHealth={() => void checkHealth()}
        />

        <main>
          {stage === "upload" && (
            <SectionTransition sectionKey="upload">
              <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                <div className="hud-panel">
                  <div className="section-heading">
                    <div>
                      <div className="section-heading__eyebrow">STAGE 01 // IMAGE INGESTION</div>
                      <h2 className="section-heading__title">
                        Select Baseline &amp; Target Frames for Change Detection
                      </h2>
                    </div>
                    <span className="status-pill">
                      {beforeSlot && afterSlot ? "PAIR READY" : "AWAITING 2 IMAGES"}
                    </span>
                  </div>

                  <div className="upload-grid">
                    <DropZoneCard
                      slotLabel="Before (Baseline)"
                      slotCode="IMG-A"
                      slot={beforeSlot}
                      onSelectFile={(file) => void assignSlot("before", file)}
                      onClear={() => clearSlot("before")}
                    />

                    <DropZoneCard
                      slotLabel="After (Target)"
                      slotCode="IMG-B"
                      slot={afterSlot}
                      onSelectFile={(file) => void assignSlot("after", file)}
                      onClear={() => clearSlot("after")}
                    />
                  </div>
                </div>

                <ControlPanel
                  threshold={threshold}
                  minArea={minArea}
                  detectionMode={detectionMode}
                  alignImages={alignImages}
                  hasAnyImage={Boolean(beforeSlot || afterSlot)}
                  canRunScan={Boolean(beforeSlot && afterSlot)}
                  isScanning={false}
                  onThresholdChange={setThreshold}
                  onMinAreaChange={setMinArea}
                  onDetectionModeChange={setDetectionMode}
                  onToggleAlignImages={() => setAlignImages((prev) => !prev)}
                  onLoadSamplePair={() => void handleLoadSamplePair()}
                  onSwapImages={handleSwapImages}
                  onResetAll={handleResetAll}
                  onRunScan={() => void handleRunScan()}
                />

                {errorMessage && (
                  <div role="alert" className="terminal-banner terminal-banner--error">
                    <span className="terminal-banner__prompt">$&gt;</span>
                    <span>ERROR: {errorMessage}</span>
                  </div>
                )}

                <TerminalLog lines={terminalLines} title="SYSTEM_CONSOLE // READY" />
              </div>
            </SectionTransition>
          )}

          {stage === "scanning" && beforeSlot && afterSlot && (
            <SectionTransition sectionKey="scanning">
              <div className="scan-stage">
                <div className="hud-panel">
                  <div className="section-heading">
                    <div>
                      <div className="section-heading__eyebrow">STAGE 02 // ACTIVE SCAN</div>
                      <h2 className="section-heading__title">
                        Analyzing Pixel Differences &amp; Extracting Regions
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="neon-btn neon-btn--sm"
                      onClick={handleCancelScan}
                    >
                      <XCircle size={14} aria-hidden="true" />
                      CANCEL SCAN
                    </button>
                  </div>

                  <ScanOverlay beforeSlot={beforeSlot} afterSlot={afterSlot} />
                </div>

                <AnalysisProgress targetPercent={scanPercent} stageLabel={scanStageLabel} />

                <TerminalLog
                  lines={terminalLines}
                  title="PIPELINE_TELEMETRY // LIVE"
                  active
                />
              </div>
            </SectionTransition>
          )}

          {stage === "results" && analysisResult && (
            <SectionTransition sectionKey={`results-${analysisResult.analysis_id}`}>
              <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                <MetricsSummary
                  result={analysisResult}
                  onAdjustParams={() => setStage("upload")}
                  onResetAll={handleResetAll}
                />

                <ComparisonViewport result={analysisResult} />

                <TerminalLog
                  lines={terminalLines}
                  title={`SCAN_LOG // #${analysisResult.analysis_id}`}
                />
              </div>
            </SectionTransition>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
