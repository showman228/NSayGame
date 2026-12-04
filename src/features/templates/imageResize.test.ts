import { describe, expect, it } from 'vitest';
import {
  detectAnimatedFile,
  isAnimatedWebpBytes,
  isApngBytes,
  isGifBytes,
  MAX_ANIMATED_BYTES,
  MediaUploadError,
  validateAnimatedSize,
} from './imageResize';

describe('animated image detection and validation', () => {
  it('detects GIF87a and GIF89a signatures', () => {
    const gif89 = new TextEncoder().encode('GIF89a\x01\x00\x01\x00');
    const gif87 = new TextEncoder().encode('GIF87a\x01\x00\x01\x00');
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    expect(isGifBytes(gif89)).toBe(true);
    expect(isGifBytes(gif87)).toBe(true);
    expect(isGifBytes(png)).toBe(false);
  });

  it('detects renamed GIF file by magic bytes even with wrong MIME type', async () => {
    const gifBytes = new TextEncoder().encode('GIF89a\x01\x00\x01\x00');
    const fakePngBlob = new Blob([gifBytes], { type: 'image/png' });
    expect(await detectAnimatedFile(fakePngBlob)).toBe(true);
  });

  it('detects animated WebP (VP8X with animation flag)', () => {
    // RIFF + size(4) + WEBP + VP8X + chunkSize(4) + flags(0x02)
    const animWebp = new Uint8Array(24);
    animWebp.set(new TextEncoder().encode('RIFF'), 0);
    animWebp.set(new TextEncoder().encode('WEBP'), 8);
    animWebp.set(new TextEncoder().encode('VP8X'), 12);
    animWebp[20] = 0x02; // animation bit

    const staticWebp = new Uint8Array(animWebp);
    staticWebp[20] = 0x00;

    expect(isAnimatedWebpBytes(animWebp)).toBe(true);
    expect(isAnimatedWebpBytes(staticWebp)).toBe(false);
  });

  it('detects APNG via acTL chunk before IDAT', () => {
    // PNG signature (8) + dummy IHDR (4 len + 4 type + 0 data + 4 crc = 12) + acTL (12)
    const apng = new Uint8Array(32);
    apng.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    apng.set(new TextEncoder().encode('IHDR'), 12);
    apng.set(new TextEncoder().encode('acTL'), 24);

    const staticPng = new Uint8Array(32);
    staticPng.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
    staticPng.set(new TextEncoder().encode('IHDR'), 12);
    staticPng.set(new TextEncoder().encode('IDAT'), 24);

    expect(isApngBytes(apng)).toBe(true);
    expect(isApngBytes(staticPng)).toBe(false);
  });

  it('enforces 8 MB size limit on animated files', () => {
    expect(() => validateAnimatedSize(MAX_ANIMATED_BYTES, 'ok.gif')).not.toThrow();
    expect(() => validateAnimatedSize(MAX_ANIMATED_BYTES + 1, 'big.gif')).toThrow(
      MediaUploadError,
    );
  });
});
