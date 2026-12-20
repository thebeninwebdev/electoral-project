"use client";

import Cropper, { type Area, type Point } from "react-easy-crop";
import { RotateCcw, RotateCw } from "lucide-react";
import { useCallback, useState } from "react";
import { PhotoDialogShell } from "./photo-dialog-shell";
import { processCroppedPhoto } from "./image-processing";

export function PhotoCropDialog({
  sourceUrl,
  onCancel,
  onUse,
}: {
  sourceUrl: string;
  onCancel: () => void;
  onUse: (photo: Blob) => void;
}) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [cropPixels, setCropPixels] = useState<Area | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const cropComplete = useCallback((_area: Area, pixels: Area) => setCropPixels(pixels), []);
  const reset = () => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
  };

  async function confirm() {
    if (!cropPixels || processing) return;
    setProcessing(true);
    setError("");
    try {
      const photo = await processCroppedPhoto(sourceUrl, cropPixels, rotation);
      onUse(photo);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The photograph could not be processed.",
      );
      setProcessing(false);
    }
  }

  return (
    <PhotoDialogShell
      title="Frame your portrait"
      description="Position your face inside the 3:4 frame. Cropping happens locally in your browser."
      onClose={onCancel}
    >
      <div className="p-4 sm:p-6">
        <div className="relative h-[48dvh] min-h-64 max-h-[460px] overflow-hidden rounded-lg bg-[#092D23]">
          <Cropper
            image={sourceUrl}
            crop={crop}
            zoom={zoom}
            rotation={rotation}
            aspect={3 / 4}
            cropShape="rect"
            showGrid
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={cropComplete}
            restrictPosition
            objectFit="contain"
          />
          <div
            className="pointer-events-none absolute left-1/2 top-[38%] z-10 h-[34%] w-[34%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-dashed border-[#C4AE7B]/70"
            aria-hidden="true"
          />
        </div>

        <div className="mt-5 grid gap-4">
          <label
            className="grid gap-2 text-[13px] font-medium text-[#15201C]"
            htmlFor="photo-zoom"
          >
            <span className="flex items-center justify-between">
              <span>Zoom</span>
              <span className="font-mono text-xs text-[#526059]">
                {Math.round(zoom * 100)}%
              </span>
            </span>
            <input
              id="photo-zoom"
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              aria-valuetext={`${Math.round(zoom * 100)} percent`}
              className="accent-[#14694C]"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#15201C]/16 bg-white px-3.5 text-[13px] font-medium text-[#15201C] transition-colors hover:border-[#15201C]/35"
              onClick={() => setRotation((value) => (value + 90) % 360)}
            >
              <RotateCw className="size-3.5" aria-hidden="true" /> Rotate 90°
            </button>
            <button
              type="button"
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#15201C]/16 bg-white px-3.5 text-[13px] font-medium text-[#15201C] transition-colors hover:border-[#15201C]/35"
              onClick={reset}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" /> Reset
            </button>
          </div>
        </div>
        {error ? (
          <p role="alert" className="mt-4 text-sm text-[#9e3f2d]">
            {error}
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-end gap-2.5 border-t border-[#15201C]/10 pt-5">
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-md border border-[#15201C]/18 bg-white px-4 text-sm font-medium text-[#15201C] transition-colors hover:border-[#15201C]/35"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-md bg-[#14694C] px-5 text-sm font-medium text-white transition-colors hover:bg-[#0F553D] disabled:opacity-55"
            onClick={confirm}
            disabled={!cropPixels || processing}
          >
            {processing ? "Processing…" : "Use portrait"}
          </button>
        </div>
      </div>
    </PhotoDialogShell>
  );
}
