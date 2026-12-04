import type { MediaKind } from '../../types';

export const MAX_VIDEO_BYTES = 20 * 1024 * 1024; // 20 MB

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

const MP4_MAJOR_BRANDS = new Set([
  'isom',
  'iso2',
  'iso3',
  'iso4',
  'iso5',
  'iso6',
  'mp41',
  'mp42',
  'avc1',
  'M4V ',
  'M4VH',
  'M4VP',
  'mmp4',
  'dash',
  'f4v ',
  'MSNV',
  '3gp4',
  '3gp5',
  '3gp6',
  '3gp7',
]);

const IMAGE_FTYP_BRANDS = new Set([
  'avif',
  'avis',
  'heic',
  'heix',
  'hevc',
  'hevx',
  'mif1',
  'msf1',
]);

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
 * Checks raw bytes for MP4 ISO BMFF `ftyp` box signature, excluding still-image brands (AVIF/HEIC).
 */
export function isMp4Bytes(bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  const boxSize =
    ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
  if (boxSize !== 0 && boxSize < 12) return false;

  const isFtyp =
    bytes[4] === 0x66 && // f
    bytes[5] === 0x74 && // t
    bytes[6] === 0x79 && // y
    bytes[7] === 0x70; // p
  if (!isFtyp) return false;

  const majorBrand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (IMAGE_FTYP_BRANDS.has(majorBrand)) return false;
  if (MP4_MAJOR_BRANDS.has(majorBrand)) return true;

  // Check compatible brands inside the ftyp box
  const end = boxSize === 0 ? bytes.length : Math.min(boxSize, bytes.length);
  for (let offset = 16; offset + 4 <= end; offset += 4) {
    const compat = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3],
    );
    if (MP4_MAJOR_BRANDS.has(compat)) return true;
  }

  return false;
}

export async function detectGifFile(file: Blob & { name?: string }): Promise<boolean> {
  if (file.type === 'image/gif' || (file.name && /\.gif$/i.test(file.name))) {
    return true;
  }
  const head = await file.slice(0, 16).arrayBuffer();
  return isGifBytes(new Uint8Array(head));
}

export async function detectVideoFile(file: Blob & { name?: string }): Promise<boolean> {
  const head = await file.slice(0, 64).arrayBuffer();
  const bytes = new Uint8Array(head);
  if (isMp4Bytes(bytes)) return true;
  if (file.type === 'video/mp4') return true;
  if (file.name && /\.mp4$/i.test(file.name)) return true;
  return false;
}

export function validateVideoSize(sizeBytes: number, fileName?: string): void {
  if (sizeBytes > MAX_VIDEO_BYTES) {
    const mb = (sizeBytes / (1024 * 1024)).toFixed(1);
    const maxMb = Math.round(MAX_VIDEO_BYTES / (1024 * 1024));
    const label = fileName ? `«${fileName}»` : 'MP4';
    throw new MediaUploadError(`${label} слишком большой (${mb} МБ), максимум ${maxMb} МБ`);
  }
}

/**
 * Processes an uploaded static image or MP4 video:
 * - GIF files: rejected with a clear error message pointing to MP4.
 * - MP4 videos: validated against 20 MB limit, stored as-is to preserve playback,
 *   plus a lightweight 256x256 static WebP poster extracted from the video.
 * - Static images: center-cropped and resized to 256x256 WebP.
 */
export async function processUpload(file: File, size = 256): Promise<ProcessedUpload> {
  if (await detectGifFile(file)) {
    throw new MediaUploadError(
      `«${file.name}»: формат GIF больше не поддерживается — загрузите MP4 или обычное фото`,
    );
  }

  const isVideo = await detectVideoFile(file);
  if (isVideo) {
    validateVideoSize(file.size, file.name);
    const poster = await extractVideoPoster(file, size, file.name);
    return {
      image: file,
      poster,
      kind: 'video',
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

async function extractVideoPoster(
  file: Blob,
  size = 256,
  fileName?: string,
): Promise<Blob> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  try {
    await new Promise<void>((resolve, reject) => {
      const timeoutId = window.setTimeout(() => {
        cleanup();
        reject(new Error('timeout'));
      }, 8000);

      const onLoadedData = () => {
        cleanup();
        resolve();
      };
      const onError = () => {
        cleanup();
        reject(new Error('decode'));
      };
      const cleanup = () => {
        window.clearTimeout(timeoutId);
        video.removeEventListener('loadeddata', onLoadedData);
        video.removeEventListener('error', onError);
      };

      video.addEventListener('loadeddata', onLoadedData, { once: true });
      video.addEventListener('error', onError, { once: true });
      video.src = url;
      video.load();
    });

    if (!video.videoWidth || !video.videoHeight) {
      throw new Error('empty-dimensions');
    }

    // Seek slightly into the clip to avoid black 0.00s frames when possible
    const targetTime =
      Number.isFinite(video.duration) && video.duration > 0.2 ? 0.1 : 0;
    if (targetTime > 0 && video.currentTime < targetTime) {
      await new Promise<void>((resolve) => {
        const timeoutId = window.setTimeout(() => {
          video.removeEventListener('seeked', onSeeked);
          resolve();
        }, 1200);
        const onSeeked = () => {
          window.clearTimeout(timeoutId);
          resolve();
        };
        video.addEventListener('seeked', onSeeked, { once: true });
        try {
          video.currentTime = targetTime;
        } catch {
          window.clearTimeout(timeoutId);
          video.removeEventListener('seeked', onSeeked);
          resolve();
        }
      });
    }

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }

    const minDim = Math.min(video.videoWidth, video.videoHeight);
    const sx = (video.videoWidth - minDim) / 2;
    const sy = (video.videoHeight - minDim) / 2;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(video, sx, sy, minDim, minDim, 0, 0, size, size);

    const webp = await canvasToBlob(canvas, 'image/webp', 0.85);
    if (webp && webp.type === 'image/webp') {
      return webp;
    }
    const jpeg = await canvasToBlob(canvas, 'image/jpeg', 0.88);
    if (jpeg) {
      return jpeg;
    }
    throw new Error('poster-encode');
  } catch (err) {
    if (err instanceof MediaUploadError) throw err;
    const label = fileName ? `«${fileName}»` : 'MP4';
    throw new MediaUploadError(
      `${label}: не удалось прочитать MP4-видео (проверьте, что используется кодек H.264/MP4)`,
    );
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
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
