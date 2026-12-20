"use client";

import dynamic from "next/dynamic";
import { Camera, ImagePlus, Pencil, ShieldCheck, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { validatePhotoFile } from "./image-processing";

const PhotoCropDialog = dynamic(
  () => import("./photo-crop-dialog").then((module) => module.PhotoCropDialog),
  { ssr: false, loading: () => <p className="fixed inset-0 z-50 grid place-items-center bg-[#071a15]/75 text-sm font-semibold text-white">Loading photograph editor…</p> },
);
const CameraDialog = dynamic(
  () => import("./camera-dialog").then((module) => module.CameraDialog),
  { ssr: false },
);

export function PhotoSelector({
  photoUrl,
  disabled,
  onConfirm,
  onRemove,
}: {
  photoUrl: string;
  disabled?: boolean;
  onConfirm: (photo: Blob) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const captureInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [sourceUrl, setSourceUrl] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [error, setError] = useState("");
  const [processingFile, setProcessingFile] = useState(false);

  useEffect(() => () => {
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
  }, [sourceUrl]);

  async function prepare(file: File | Blob | undefined) {
    if (!file) return;
    setProcessingFile(true);
    setError("");
    try {
      await validatePhotoFile(file);
      const nextUrl = URL.createObjectURL(file);
      setSourceUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return nextUrl;
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The photograph could not be opened.");
    } finally {
      setProcessingFile(false);
      if (inputRef.current) inputRef.current.value = "";
      if (captureInputRef.current) captureInputRef.current.value = "";
    }
  }

  function cancelCrop() {
    setSourceUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return "";
    });
  }

  function confirmCrop(photo: Blob) {
    onConfirm(photo);
    cancelCrop();
  }

  function takePhoto() {
    const canUseCamera = window.isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia);
    if (canUseCamera) setCameraOpen(true);
    else captureInputRef.current?.click();
  }

  return (
    <fieldset className="grid gap-3" disabled={disabled}>
      <legend className="flex w-full items-center justify-between text-sm font-semibold">
        <span>Passport photograph</span>
        <span className="text-xs font-normal text-slate-500">Optional</span>
      </legend>
      <p className="text-sm leading-6 text-slate-600">Add a photograph to personalise your demo voter card.</p>
      <div
        className={`grid gap-4 rounded-lg border p-4 transition-colors sm:grid-cols-[96px_1fr] ${dragging ? "border-emerald-700 bg-emerald-50" : "border-slate-200 bg-slate-50/70"}`}
        onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false); }}
        onDrop={(event) => { event.preventDefault(); setDragging(false); void prepare(event.dataTransfer.files[0]); }}
      >
        <div className="relative mx-auto aspect-[3/4] w-24 overflow-hidden rounded border border-emerald-900/20 bg-[#e8f3eb]">
          {photoUrl ? (
            // Local object URLs must bypass remote image optimisation.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt="Selected passport photograph" className="size-full object-cover" />
          ) : (
            <div className="grid size-full place-items-center text-emerald-800"><ImagePlus className="size-7" aria-hidden="true" /></div>
          )}
        </div>
        <div className="min-w-0">
          <p className="text-xs leading-5 text-slate-500">JPG, PNG or WebP · maximum 10 MB · fixed 3:4 crop</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="portal-secondary gap-2 px-3" onClick={() => inputRef.current?.click()} disabled={processingFile}>
              <Upload className="size-4" aria-hidden="true" /> {photoUrl ? "Replace" : "Upload Photo"}
            </button>
            <button type="button" className="portal-secondary gap-2 px-3" onClick={takePhoto}>
              <Camera className="size-4" aria-hidden="true" /> Take Photo
            </button>
            {photoUrl ? (
              <>
                <button type="button" className="portal-secondary gap-2 px-3" onClick={() => void fetch(photoUrl).then((response) => response.blob()).then(prepare)}><Pencil className="size-4" aria-hidden="true" /> Edit</button>
                <button type="button" className="portal-secondary gap-2 px-3 text-red-700" onClick={onRemove}><Trash2 className="size-4" aria-hidden="true" /> Remove</button>
              </>
            ) : null}
          </div>
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => void prepare(event.target.files?.[0])} aria-label="Choose passport photograph" />
          <input ref={captureInputRef} type="file" accept="image/jpeg,image/png,image/webp" capture="user" className="sr-only" onChange={(event) => void prepare(event.target.files?.[0])} aria-label="Take passport photograph using device camera" />
        </div>
      </div>
      <p className="flex gap-2 text-xs leading-5 text-slate-600"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-700" aria-hidden="true" /> Your photograph stays on this device and is used only to personalise your demo voter card.</p>
      {processingFile ? <p role="status" className="text-sm text-emerald-800">Opening photograph…</p> : null}
      {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}

      {sourceUrl ? <PhotoCropDialog sourceUrl={sourceUrl} onCancel={cancelCrop} onUse={confirmCrop} /> : null}
      {cameraOpen ? <CameraDialog onCancel={() => setCameraOpen(false)} onUse={(photo) => { setCameraOpen(false); void prepare(photo); }} /> : null}
    </fieldset>
  );
}
