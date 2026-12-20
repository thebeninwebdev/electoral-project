export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_DECODED_PIXELS = 40_000_000;
const MAX_DIMENSION = 12_000;

export type CropPixels = { x: number; y: number; width: number; height: number };

function friendlyDecodeError() {
  return new Error("We couldn't open this photograph. Please try another image.");
}

async function imageIsAnimated(file: Blob): Promise<boolean> {
  const bytes = new Uint8Array(await file.slice(0, Math.min(file.size, 256_000)).arrayBuffer());
  const text = new TextDecoder("latin1").decode(bytes);
  return text.includes("acTL") || text.includes("ANIM");
}

export async function validatePhotoFile(file: File | Blob): Promise<void> {
  if (file.size > MAX_PHOTO_BYTES) throw new Error("Your photograph must be smaller than 10 MB.");
  if (!ACCEPTED_PHOTO_TYPES.includes(file.type as (typeof ACCEPTED_PHOTO_TYPES)[number])) {
    throw new Error("Please choose a JPG, PNG or WebP photograph.");
  }
  if (await imageIsAnimated(file)) throw new Error("Animated photographs are not supported. Choose a still JPG, PNG or WebP image.");

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const pixels = bitmap.width * bitmap.height;
    if (bitmap.width < 120 || bitmap.height < 160) {
      throw new Error("This photograph is too small. Choose an image at least 120 × 160 pixels.");
    }
    if (bitmap.width > MAX_DIMENSION || bitmap.height > MAX_DIMENSION || pixels > MAX_DECODED_PIXELS) {
      throw new Error("This photograph has unusually large dimensions. Choose a smaller image.");
    }
  } catch (error) {
    if (error instanceof Error && (error.message.includes("too small") || error.message.includes("large dimensions"))) throw error;
    throw friendlyDecodeError();
  } finally {
    bitmap?.close();
  }
}

export async function decodeObjectUrl(url: string): Promise<void> {
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  await image.decode();
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(friendlyDecodeError());
    image.src = url;
  });
}

function rotatedBounds(width: number, height: number, radians: number) {
  return {
    width: Math.abs(Math.cos(radians) * width) + Math.abs(Math.sin(radians) * height),
    height: Math.abs(Math.sin(radians) * width) + Math.abs(Math.cos(radians) * height),
  };
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function processCroppedPhoto(
  sourceUrl: string,
  crop: CropPixels,
  rotation: number,
): Promise<Blob> {
  const image = await loadImage(sourceUrl);
  const radians = (rotation * Math.PI) / 180;
  const bounds = rotatedBounds(image.naturalWidth, image.naturalHeight, radians);
  const rotationCanvas = document.createElement("canvas");
  rotationCanvas.width = Math.ceil(bounds.width);
  rotationCanvas.height = Math.ceil(bounds.height);
  const rotationContext = rotationCanvas.getContext("2d", { alpha: false });
  if (!rotationContext) throw new Error("Photograph processing is unavailable in this browser.");
  rotationContext.fillStyle = "#e8f3eb";
  rotationContext.fillRect(0, 0, rotationCanvas.width, rotationCanvas.height);
  rotationContext.translate(rotationCanvas.width / 2, rotationCanvas.height / 2);
  rotationContext.rotate(radians);
  rotationContext.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);

  const output = document.createElement("canvas");
  output.width = 450;
  output.height = 600;
  const context = output.getContext("2d", { alpha: false });
  if (!context) throw new Error("Photograph processing is unavailable in this browser.");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    rotationCanvas,
    Math.max(0, Math.round(crop.x)),
    Math.max(0, Math.round(crop.y)),
    Math.max(1, Math.round(crop.width)),
    Math.max(1, Math.round(crop.height)),
    0,
    0,
    output.width,
    output.height,
  );

  let result = await canvasBlob(output, "image/webp", 0.82);
  if (!result || result.type !== "image/webp") result = await canvasBlob(output, "image/jpeg", 0.86);
  if (!result) throw new Error("The cropped photograph could not be created.");
  if (result.size > 150_000) {
    const compressed = await canvasBlob(output, result.type, 0.74);
    if (compressed) result = compressed;
  }
  if (result.size > 190_000) {
    const compressed = await canvasBlob(output, result.type, 0.66);
    if (compressed) result = compressed;
  }
  return result;
}
