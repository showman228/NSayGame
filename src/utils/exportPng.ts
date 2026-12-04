import { toPng } from 'html-to-image';

export async function exportElementAsPng(
  element: HTMLElement,
  fileName: string,
): Promise<void> {
  const bg = getComputedStyle(document.documentElement)
    .getPropertyValue('--bg')
    .trim() || '#121213';

  const dataUrl = await toPng(element, {
    backgroundColor: bg,
    pixelRatio: 2,
    cacheBust: true,
  });

  const link = document.createElement('a');
  link.download = `${fileName}.png`;
  link.href = dataUrl;
  link.click();
}
