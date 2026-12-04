import { describe, expect, it } from 'vitest';
import {
  detectGifFile,
  detectVideoFile,
  isGifBytes,
  isMp4Bytes,
  MAX_VIDEO_BYTES,
  MediaUploadError,
  processUpload,
  validateVideoSize,
} from './imageResize';

function makeFtypBytes(
  majorBrand: string,
  compatBrands: string[] = [],
): Uint8Array<ArrayBuffer> {
  const size = 16 + compatBrands.length * 4;
  const bytes = new Uint8Array(size);
  bytes[0] = (size >>> 24) & 0xff;
  bytes[1] = (size >>> 16) & 0xff;
  bytes[2] = (size >>> 8) & 0xff;
  bytes[3] = size & 0xff;
  bytes.set(new TextEncoder().encode('ftyp'), 4);
  bytes.set(new TextEncoder().encode(majorBrand), 8);
  compatBrands.forEach((b, i) => {
    bytes.set(new TextEncoder().encode(b), 16 + i * 4);
  });
  return bytes;
}

describe('MP4 detection, GIF rejection, and size validation', () => {
  it('detects standard MP4 ISO BMFF ftyp signatures', () => {
    expect(isMp4Bytes(makeFtypBytes('isom', ['iso2', 'avc1', 'mp41']))).toBe(true);
    expect(isMp4Bytes(makeFtypBytes('mp42', ['isom']))).toBe(true);
    expect(isMp4Bytes(makeFtypBytes('M4V '))).toBe(true);
  });

  it('does not misclassify AVIF, HEIC, PNG, or GIF as MP4', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const gif = new TextEncoder().encode('GIF89a\x01\x00\x01\x00\x00\x00');

    expect(isMp4Bytes(makeFtypBytes('avif', ['mif1']))).toBe(false);
    expect(isMp4Bytes(makeFtypBytes('heic', ['mif1']))).toBe(false);
    expect(isMp4Bytes(png)).toBe(false);
    expect(isMp4Bytes(gif)).toBe(false);
  });

  it('detects MP4 by magic bytes even with empty or generic MIME type', async () => {
    const mp4Bytes = makeFtypBytes('mp42', ['mp41']);
    const blob = new Blob([mp4Bytes], { type: 'application/octet-stream' });
    expect(await detectVideoFile(blob)).toBe(true);
  });

  it('detects GIF signatures and rejects GIF uploads with MediaUploadError', async () => {
    const gifBytes = new TextEncoder().encode('GIF89a\x01\x00\x01\x00');
    expect(isGifBytes(gifBytes)).toBe(true);

    const gifFile = new File([gifBytes], 'anim.gif', { type: 'image/gif' });
    expect(await detectGifFile(gifFile)).toBe(true);
    await expect(processUpload(gifFile)).rejects.toThrow(MediaUploadError);
  });

  it('enforces 20 MB size limit on MP4 files', () => {
    expect(() => validateVideoSize(MAX_VIDEO_BYTES, 'ok.mp4')).not.toThrow();
    expect(() => validateVideoSize(MAX_VIDEO_BYTES + 1, 'big.mp4')).toThrow(
      MediaUploadError,
    );
  });
});
