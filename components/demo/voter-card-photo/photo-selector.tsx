"use client";

import dynamic from "next/dynamic";
import { Camera, Pencil, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { validatePhotoFile } from "./image-processing";

const PhotoCropDialog = dynamic(
  () => import("./photo-crop-dialog").then((module) => module.PhotoCropDialog),
  {
    ssr: false,
    loading: () => (
      <p className="fixed inset-0 z-50 grid place-items-center bg-[#092D23]/80 text-sm font-medium text-[#F6F5F0]">
        Loading portrait editor…
      </p>
    ),
  },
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

  useEffect(
    () => () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    },
    [sourceUrl],
  );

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
      setError(
        caught instanceof Error
          ? caught.message
          : "The photograph could not be opened.",
      );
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
    const canUseCamera =
      window.isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia);
    if (canUseCamera) setCameraOpen(true);
    else captureInputRef.current?.click();
  }

  return (
    <fieldset className="grid gap-2.5" disabled={disabled}>
      <legend className="flex w-full items-baseline justify-between text-[13px] font-medium text-[#15201C]">
        <span>Portrait photograph</span>
        <span className="text-[12px] font-normal text-[#637069]">Optional</span>
      </legend>

      <div
        className={`flex items-center gap-4 rounded-lg border px-3.5 py-3.5 transition-colors duration-150 ${
          dragging
            ? "border-[#14694C] bg-[#14694C]/[0.06]"
            : "border-[#15201C]/14 bg-white"
        }`}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) {
            setDragging(false);
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void prepare(event.dataTransfer.files[0]);
        }}
      >
        {/* 3:4 portrait frame synchronized with the voter card */}
        <div
          className={`relative aspect-[3/4] w-[72px] shrink-0 overflow-hidden rounded-[5px] transition-colors ${
            photoUrl
              ? "border border-[#C4AE7B]/70 bg-[#092D23] shadow-[0_2px_8px_rgba(9,45,35,0.16)]"
              : "border border-dashed border-[#15201C]/24 bg-[#F6F5F0]"
          }`}
        >
          {photoUrl ? (
            // Local object URLs must bypass remote image optimisation.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoUrl}
              alt="Selected portrait photograph"
              className="size-full object-cover object-top transition-opacity duration-200"
            />
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled || processingFile}
              className="grid size-full place-items-center text-[#5A6B63] transition-colors hover:text-[#14694C]"
              aria-label="Choose a portrait photograph"
            >
              <svg
                viewBox="0 0 48 64"
                className="h-[60%] w-[60%] opacity-65"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <circle cx="24" cy="22" r="8.5" />
                <path
                  d="M9 50c1.8-9.5 7.6-14.5 15-14.5S37.2 40.5 39 50"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </div>

        {/* Quiet, compact actions */}
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="space-y-0.5">
            <p className="text-[13px] font-medium text-[#15201C]">
              {photoUrl ? "Portrait ready" : "Add a portrait photo"}
            </p>
            <p className="text-[12px] leading-4 text-[#5D6B64]">
              Stays on this device — JPG, PNG or WebP (max 10 MB).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={processingFile}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[#15201C]/18 bg-[#F6F5F0] px-2.5 text-[12px] font-medium text-[#15201C] transition-colors hover:border-[#14694C]/60 hover:bg-[#14694C]/[0.06] hover:text-[#0F523B] disabled:opacity-50"
            >
              <Upload className="size-3.5" aria-hidden="true" />
              {photoUrl ? "Replace" : "Upload"}
            </button>

            <button
              type="button"
              onClick={takePhoto}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-[#15201C]/14 bg-white px-2.5 text-[12px] font-medium text-[#3D4C45] transition-colors hover:border-[#15201C]/30 hover:text-[#15201C] disabled:opacity-50"
            >
              <Camera className="size-3.5" aria-hidden="true" />
              Camera
            </button>

            {photoUrl ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    void fetch(photoUrl)
                      .then((response) => response.blob())
                      .then(prepare)
                  }
                  className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-[12px] font-medium text-[#3D4C45] transition-colors hover:bg-[#15201C]/[0.05] hover:text-[#15201C]"
                  aria-label="Adjust portrait crop"
                >
                  <Pencil className="size-3.5" aria-hidden="true" />
                  Crop
                </button>
                <button
                  type="button"
                  onClick={onRemove}
                  className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-[12px] font-medium text-[#6B5752] transition-colors hover:bg-[#9e3f2d]/[0.08] hover:text-[#8e3625]"
                  aria-label="Remove portrait photograph"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  Remove
                </button>
              </>
            ) : null}
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(event) => void prepare(event.target.files?.[0])}
            aria-label="Choose portrait photograph"
          />
          <input
            ref={captureInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="user"
            className="sr-only"
            onChange={(event) => void prepare(event.target.files?.[0])}
            aria-label="Take portrait photograph using device camera"
          />
        </div>
      </div>

      {processingFile ? (
        <p role="status" className="text-xs font-medium text-[#14694C]">
          Opening photograph…
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs font-medium text-[#9e3f2d]">
          {error}
        </p>
      ) : null}

      {sourceUrl ? (
        <PhotoCropDialog
          sourceUrl={sourceUrl}
          onCancel={cancelCrop}
          onUse={confirmCrop}
        />
      ) : null}
      {cameraOpen ? (
        <CameraDialog
          onCancel={() => setCameraOpen(false)}
          onUse={(photo) => {
            setCameraOpen(false);
            void prepare(photo);
          }}
        />
      ) : null}
    </fieldset>
  );
}
