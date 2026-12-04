import type { MediaKind } from '../../types';

export const MAX_ANIMATED_BYTES = 8 * 1024 * 1024; // 8 MB

export class MediaUploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MediaUploadError';
  }
}

export interface ProcessedUpload {
  image: Blob;
  poster?: Blob;
  kind: MediaKind;
}

/**
 * Checks raw bytes for GIF87a / GIF89a signature.
 */
export function isGifBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 6) return false;
  return (
    bytes[0] === 0x47 && // G
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x38 && // 8
    (bytes[4] === 0x37 || bytes[4] === 0x39) && // 7 or 9
    bytes[5] === 0x61 // a
  );
}

/**
 * Checks raw bytes for animated WebP (RIFF....WEBPVP8X with animation flag 0x02 at byte 20, or ANIM chunk).
 */
export function isAnimatedWebpBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 21) return false;
  const isRiff =
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
  const isWebp =
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  if (!isRiff || !isWebp) return false;

  const isVp8x =
    bytes[12] === 0x56 && bytes[13] === 0x50 && bytes[14] === 0x38 && bytes[15] === 0x58;
  if (isVp8x && (bytes[20] & 0x02) !== 0) {
    return true;
  }
  return false;
}

/**
 * Checks raw bytes for APNG (PNG signature + `acTL` chunk before `IDAT`).
 */
export function isApngBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 24) return false;
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47 ||
    bytes[4] !== 0x0d ||
    bytes[5] !== 0x0a ||
    bytes[6] !== 0x1a ||
    bytes[7] !== 0x0a
  ) {
    return false;
  }

  let offset = 8;
  while (offset + 8 <= bytes.length) {
    const length =
      ((bytes[offset] << 24) |
        (bytes[offset + 1] << 16) |
        (bytes[offset + 2] << 8) |
        bytes[offset + 3]) >>>
      0;
    const type = String.fromCharCode(
      bytes[offset + 4],
      bytes[offset + 5],
      bytes[offset + 6],
      bytes[offset + 7],
    );
    if (type === 'acTL') return true;
    if (type === 'IDAT' || type === 'IEND') return false;
    offset += 12 + length;
  }
  return false;
}

export async function detectAnimatedFile(file: Blob): Promise<boolean> {
  // Read first 4KB (covers GIF header, WebP VP8X, and PNG pre-IDAT chunks)
  const headSlice = file.slice(0, 4096);
  const buffer = await headSlice.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (isGifBytes(bytes)) return true;
  if (isAnimatedWebpBytes(bytes)) return true;
  if (isApngBytes(bytes)) return true;
  if (file.type === 'image/gif') return true;
  return false;
}

export function validateAnimatedSize(sizeBytes: number, fileName?: string): void {
  if (sizeBytes > MAX_ANIMATED_BYTES) {
    const mb = (sizeBytes / (1024 * 1024)).toFixed(1);
    const maxMb = Math.round(MAX_ANIMATED_BYTES / (1024 * 1024));
    const label = fileName ? `«${fileName}»` : 'GIF';
    throw new MediaUploadError(`${label} слишком большой (${mb} МБ), максимум ${maxMb} МБ`);
  }
}

/**
 * Processes an uploaded image or animated GIF/WebP/APNG:
 * - Animated files: validated against 8 MB limit, stored as-is to preserve animation,
 *   plus a lightweight 256x256 static WebP poster of the first frame.
 * - Static images: center-cropped and resized to 256x256 WebP.
 */
export async function processUpload(file: File, size = 256): Promise<ProcessedUpload> {
  const animated = await detectAnimatedFile(file);

  if (animated) {
    validateAnimatedSize(file.size, file.name);
    let poster: Blob | undefined;
    try {
      poster = await renderSquareFrame(file, size);
    } catch {
      poster = undefined;
    }
    return {
      image: file,
      poster,
      kind: 'gif',
    };
  }

  const resized = await renderSquareFrame(file, size);
  return {
    image: resized,
    kind: 'image',
  };
}

export async function resizeToSquareWebP(file: File, size = 256): Promise<Blob> {
  return renderSquareFrame(file, size);
}

async function renderSquareFrame(file: Blob, size = 256): Promise<Blob> {
  const bitmap = await loadImage(file);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const minDim = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - minDim) / 2;
  const sy = (bitmap.height - minDim) / 2;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, sx, sy, minDim, minDim, 0, 0, size, size);

  if ('close' in bitmap && typeof bitmap.close === 'function') {
    bitmap.close();
  }

  const webp = await canvasToBlob(canvas, 'image/webp', 0.85);
  if (webp && webp.type === 'image/webp') {
    return webp;
  }
  const jpeg = await canvasToBlob(canvas, 'image/jpeg', 0.88);
  if (jpeg) {
    return jpeg;
  }
  return file;
}

function loadImage(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

export function cleanFileName(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^/.]+$/, '');
  return withoutExt.replace(/[_-]+/g, ' ').trim().slice(0, 24);
}
