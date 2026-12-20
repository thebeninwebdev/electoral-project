"use client";

import { Camera, RefreshCw, SwitchCamera } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { PhotoDialogShell } from "./photo-dialog-shell";

function cameraMessage(error: unknown) {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError") {
      return "Camera access was denied. You can still upload a photograph from this device.";
    }
    if (error.name === "NotFoundError") {
      return "No camera was found. You can still upload a photograph.";
    }
    if (error.name === "NotReadableError") {
      return "The camera is already in use by another application.";
    }
  }
  return "The camera could not be started. You can still upload a photograph.";
}

export function CameraDialog({
  onCancel,
  onUse,
}: {
  onCancel: () => void;
  onUse: (photo: Blob) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [status, setStatus] = useState("Starting camera…");
  const [error, setError] = useState("");
  const [captured, setCaptured] = useState<Blob | null>(null);
  const [capturedUrl, setCapturedUrl] = useState("");

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const startCamera = useCallback(
    async (mode: "user" | "environment") => {
      stopCamera();
      setError("");
      setStatus("Starting camera…");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStatus("Camera ready");
      } catch (caught) {
        setError(cameraMessage(caught));
        setStatus("");
      }
    },
    [stopCamera],
  );

  useEffect(() => {
    const startTimer = window.setTimeout(() => void startCamera("user"), 0);
    return () => {
      window.clearTimeout(startTimer);
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  useEffect(
    () => () => {
      if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    },
    [capturedUrl],
  );

  async function capture() {
    const video = videoRef.current;
    if (!video?.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return;
    if (facingMode === "user") {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0);
    const photo = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.92),
    );
    stopCamera();
    if (!photo) {
      setError("The photograph could not be captured. Please try again.");
      return;
    }
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCaptured(photo);
    setCapturedUrl(URL.createObjectURL(photo));
  }

  async function retake() {
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCaptured(null);
    setCapturedUrl("");
    await startCamera(facingMode);
  }

  async function switchCamera() {
    const next = facingMode === "user" ? "environment" : "user";
    setFacingMode(next);
    setCaptured(null);
    if (capturedUrl) URL.revokeObjectURL(capturedUrl);
    setCapturedUrl("");
    await startCamera(next);
  }

  const close = () => {
    stopCamera();
    onCancel();
  };

  return (
    <PhotoDialogShell
      title="Take portrait photograph"
      description="Camera access is active only inside this dialog. The captured image remains on your device."
      onClose={close}
    >
      <div className="p-4 sm:p-6">
        <div className="relative mx-auto aspect-[3/4] max-h-[54dvh] overflow-hidden rounded-lg bg-[#092D23]">
          {capturedUrl ? (
            // Local object URL never reaches the Next.js image optimizer.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={capturedUrl}
              alt="Captured photograph preview"
              className="size-full object-cover"
            />
          ) : (
            <video
              ref={videoRef}
              muted
              playsInline
              className={`size-full object-cover ${facingMode === "user" ? "-scale-x-100" : ""}`}
              aria-label="Live camera preview"
            />
          )}
          <div
            className="pointer-events-none absolute inset-[8%] rounded-[48%_48%_42%_42%] border border-dashed border-[#C4AE7B]/65"
            aria-hidden="true"
          />
        </div>
        <p className="mt-3 text-center text-sm text-[#526059]" role="status">
          {status}
        </p>
        {error ? (
          <p
            className="mt-3 rounded-md border border-[#C4AE7B]/60 bg-[#FAF6EC] px-3 py-2 text-sm text-[#4A3F25]"
            role="alert"
          >
            {error}
          </p>
        ) : null}
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          {captured ? (
            <>
              <button
                type="button"
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-[#15201C]/18 bg-white px-4 text-sm font-medium text-[#15201C] transition-colors hover:border-[#15201C]/35"
                onClick={retake}
              >
                <RefreshCw className="size-4" aria-hidden="true" /> Retake
              </button>
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-md bg-[#14694C] px-5 text-sm font-medium text-white transition-colors hover:bg-[#0F553D]"
                onClick={() => onUse(captured)}
              >
                Use portrait
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[#14694C] px-5 text-sm font-medium text-white transition-colors hover:bg-[#0F553D] disabled:opacity-55"
                onClick={capture}
                disabled={Boolean(error) || status !== "Camera ready"}
              >
                <Camera className="size-4" aria-hidden="true" /> Capture
              </button>
              <button
                type="button"
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-[#15201C]/18 bg-white px-4 text-sm font-medium text-[#15201C] transition-colors hover:border-[#15201C]/35"
                onClick={switchCamera}
              >
                <SwitchCamera className="size-4" aria-hidden="true" /> Switch
              </button>
            </>
          )}
          <button
            type="button"
            className="inline-flex min-h-11 items-center rounded-md border border-[#15201C]/18 bg-white px-4 text-sm font-medium text-[#15201C] transition-colors hover:border-[#15201C]/35"
            onClick={close}
          >
            Cancel
          </button>
        </div>
      </div>
    </PhotoDialogShell>
  );
}
