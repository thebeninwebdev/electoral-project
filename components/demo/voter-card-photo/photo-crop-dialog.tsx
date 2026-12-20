"use client";

import Cropper, { type Area, type Point } from "react-easy-crop";
import { RotateCcw, RotateCw } from "lucide-react";
import { useCallback, useState } from "react";
import { PhotoDialogShell } from "./photo-dialog-shell";
import { processCroppedPhoto } from "./image-processing";

export function PhotoCropDialog({ sourceUrl, onCancel, onUse }: { sourceUrl: string; onCancel: () => void; onUse: (photo: Blob) => void }) {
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
      setError(caught instanceof Error ? caught.message : "The photograph could not be processed.");
      setProcessing(false);
    }
  }

  return (
    <PhotoDialogShell title="Crop passport photograph" description="Position the portrait inside the 3:4 frame. Processing happens only in this browser." onClose={onCancel}>
      <div className="p-4 sm:p-6">
        <div className="relative h-[52dvh] min-h-72 max-h-[520px] overflow-hidden rounded-lg bg-[#0d1d30]">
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
          <div className="pointer-events-none absolute left-1/2 top-[38%] z-10 h-[34%] w-[34%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-dashed border-white/45" aria-hidden="true" />
        </div>

        <div className="mt-5 grid gap-4">
          <label className="grid gap-2 text-sm font-semibold" htmlFor="photo-zoom">
            Zoom
            <input id="photo-zoom" type="range" min="1" max="3" step="0.01" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} aria-valuetext={`${Math.round(zoom * 100)} percent`} className="accent-emerald-700" />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="portal-secondary gap-2" onClick={() => setRotation((value) => (value + 90) % 360)}><RotateCw className="size-4" aria-hidden="true" /> Rotate 90°</button>
            <button type="button" className="portal-secondary gap-2" onClick={reset}><RotateCcw className="size-4" aria-hidden="true" /> Reset</button>
          </div>
        </div>
        {error ? <p role="alert" className="mt-4 text-sm text-red-700">{error}</p> : null}
        <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-5">
          <button type="button" className="portal-secondary" onClick={onCancel}>Cancel</button>
          <button type="button" className="portal-button" onClick={confirm} disabled={!cropPixels || processing}>{processing ? "Processing photograph…" : "Use Photo"}</button>
        </div>
      </div>
    </PhotoDialogShell>
  );
}
