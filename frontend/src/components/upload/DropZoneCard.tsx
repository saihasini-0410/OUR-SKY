import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent, KeyboardEvent } from "react";
import { ImagePlus, Trash2, UploadCloud } from "lucide-react";
import type { SelectedImageSlot } from "../../types/analysis";

interface DropZoneCardProps {
  slotLabel: string;
  slotCode: string;
  slot: SelectedImageSlot | null;
  disabled?: boolean;
  onSelectFile: (file: File) => void;
  onClear: () => void;
}

const ACCEPTED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/bmp",
]);
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DropZoneCard({
  slotLabel,
  slotCode,
  slot,
  disabled = false,
  onSelectFile,
  onClear,
}: DropZoneCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const validateAndEmit = (file: File | undefined) => {
    if (!file || disabled) return;

    if (!ACCEPTED_MIME_TYPES.has(file.type)) {
      setLocalError("Unsupported format. Please select PNG, JPEG, WEBP, or BMP.");
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setLocalError("File exceeds the 15 MB upload limit.");
      return;
    }

    setLocalError(null);
    onSelectFile(file);
  };

  const handleOpenPicker = () => {
    if (!disabled) {
      inputRef.current?.click();
    }
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    validateAndEmit(event.target.files?.[0]);
    event.target.value = "";
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    validateAndEmit(event.dataTransfer.files?.[0]);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleOpenPicker();
    }
  };

  const cardClasses = [
    "dropzone",
    "hud-card",
    slot ? "dropzone--filled" : "",
    isDragging ? "dropzone--drag-active" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={`${slotLabel} image upload zone`}
      className={cardClasses}
      onClick={handleOpenPicker}
      onKeyDown={handleKeyDown}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/bmp"
        hidden
        disabled={disabled}
        onChange={handleInputChange}
      />

      <div className="dropzone__header">
        <span className="dropzone__badge">
          {slotCode} // {slotLabel}
        </span>

        {slot && (
          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              className="neon-btn neon-btn--ghost neon-btn--sm"
              disabled={disabled}
              onClick={(event) => {
                event.stopPropagation();
                handleOpenPicker();
              }}
            >
              <ImagePlus size={13} aria-hidden="true" />
              REPLACE
            </button>
            <button
              type="button"
              className="neon-btn neon-btn--sm"
              disabled={disabled}
              onClick={(event) => {
                event.stopPropagation();
                setLocalError(null);
                onClear();
              }}
            >
              <Trash2 size={13} aria-hidden="true" />
              CLEAR
            </button>
          </div>
        )}
      </div>

      <div className="dropzone__body">
        {isDragging && <div className="dropzone__scan-hint" aria-hidden="true" />}

        {slot ? (
          <img
            src={slot.previewUrl}
            alt={`${slotLabel} preview`}
            className="dropzone__preview-img"
          />
        ) : (
          <>
            <div className="dropzone__icon-wrap" aria-hidden="true">
              <UploadCloud size={24} />
            </div>
            <p className="dropzone__prompt">
              {isDragging ? "RELEASE TO STAGE IMAGE" : `DROP ${slotLabel.toUpperCase()} IMAGE`}
            </p>
            <p className="dropzone__subprompt">
              Click to browse or drag PNG, JPG, WEBP, BMP (max 15 MB)
            </p>
          </>
        )}
      </div>

      <div className="dropzone__footer">
        {localError ? (
          <span style={{ color: "#70D8FF" }}>[ERR] {localError}</span>
        ) : slot ? (
          <>
            <span className="dropzone__filename" title={slot.file.name}>
              {slot.file.name}
            </span>
            <span>
              {slot.width}x{slot.height} px • {formatBytes(slot.file.size)}
            </span>
          </>
        ) : (
          <>
            <span>STATUS: AWAITING INPUT</span>
            <span>READY</span>
          </>
        )}
      </div>
    </div>
  );
}
