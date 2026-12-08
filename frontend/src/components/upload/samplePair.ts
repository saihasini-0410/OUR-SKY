function canvasToPngFile(canvas: HTMLCanvasElement, filename: string): Promise<File> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error(`Unable to generate ${filename}`));
        return;
      }
      resolve(new File([blob], filename, { type: "image/png" }));
    }, "image/png");
  });
}

function drawBaseTelemetryScene(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = "#061426";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(22, 139, 206, 0.28)";
  ctx.lineWidth = 1;
  for (let x = 32; x < width; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 32; y < height; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Structural blocks
  ctx.fillStyle = "#0A2342";
  ctx.strokeStyle = "#168BCE";
  ctx.lineWidth = 2;
  ctx.fillRect(42, 46, 170, 120);
  ctx.strokeRect(42, 46, 170, 120);

  ctx.fillRect(260, 180, 180, 110);
  ctx.strokeRect(260, 180, 180, 110);

  ctx.beginPath();
  ctx.arc(380, 88, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

/**
 * Generates a synthetic Navy-themed Before/After PNG pair in-browser so users
 * can test drag-and-drop and backend diffing without external sample files.
 */
export async function createSyntheticSamplePair(): Promise<{
  beforeFile: File;
  afterFile: File;
}> {
  const width = 512;
  const height = 340;

  const beforeCanvas = document.createElement("canvas");
  beforeCanvas.width = width;
  beforeCanvas.height = height;
  const beforeCtx = beforeCanvas.getContext("2d");

  const afterCanvas = document.createElement("canvas");
  afterCanvas.width = width;
  afterCanvas.height = height;
  const afterCtx = afterCanvas.getContext("2d");

  if (!beforeCtx || !afterCtx) {
    throw new Error("Canvas 2D context unavailable.");
  }

  drawBaseTelemetryScene(beforeCtx, width, height);
  drawBaseTelemetryScene(afterCtx, width, height);

  // Inject clear synthetic differences on the After frame using Navy/Cyan tones.
  afterCtx.fillStyle = "#70D8FF";
  afterCtx.fillRect(72, 224, 96, 56);

  afterCtx.strokeStyle = "#C6E9FF";
  afterCtx.lineWidth = 4;
  afterCtx.beginPath();
  afterCtx.arc(380, 88, 48, 0, Math.PI * 2);
  afterCtx.stroke();

  const [beforeFile, afterFile] = await Promise.all([
    canvasToPngFile(beforeCanvas, "sample_baseline.png"),
    canvasToPngFile(afterCanvas, "sample_target.png"),
  ]);

  return { beforeFile, afterFile };
}
