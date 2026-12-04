import { get, set } from 'idb-keyval';
import type { ResolvedTemplate, Template } from '../../types';
import { buildDemoTemplate } from './demoTemplate';

const STORE_KEY = 'nsaygame_templates_v1';
const SEEDED_KEY = 'nsaygame_seeded_v1';

export async function listTemplates(): Promise<Template[]> {
  let templates = (await get<Template[]>(STORE_KEY)) ?? [];

  if (templates.length === 0 && !localStorage.getItem(SEEDED_KEY)) {
    const demo = buildDemoTemplate();
    templates = [demo];
    await set(STORE_KEY, templates);
    localStorage.setItem(SEEDED_KEY, '1');
  }

  return templates.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getTemplate(id: string): Promise<Template | undefined> {
  const all = await listTemplates();
  return all.find((t) => t.id === id);
}

export async function saveTemplate(template: Template): Promise<void> {
  const all = (await get<Template[]>(STORE_KEY)) ?? [];
  const index = all.findIndex((t) => t.id === template.id);
  const next = [...all];
  if (index >= 0) {
    next[index] = template;
  } else {
    next.unshift(template);
  }
  await set(STORE_KEY, next);
  localStorage.setItem(SEEDED_KEY, '1');
}

export async function deleteTemplate(id: string): Promise<void> {
  const all = (await get<Template[]>(STORE_KEY)) ?? [];
  const next = all.filter((t) => t.id !== id);
  await set(STORE_KEY, next);
}

export async function restoreDemoTemplate(): Promise<Template> {
  const demo = buildDemoTemplate();
  await saveTemplate(demo);
  return demo;
}

const VIDEO_POSTER_FALLBACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Crect width='120' height='120' fill='%231c1c1e'/%3E%3Cpolygon points='48,38 84,60 48,82' fill='%239ca3af'/%3E%3C/svg%3E";

export function resolveTemplate(template: Template): {
  resolved: ResolvedTemplate;
  revoke: () => void;
} {
  const urls: string[] = [];
  const resolved: ResolvedTemplate = {
    id: template.id,
    title: template.title,
    createdAt: template.createdAt,
    items: template.items.map((item) => {
      const rawKind = item.kind as string | undefined;
      const isVideo = rawKind === 'video' || item.image.type === 'video/mp4';

      if (isVideo) {
        const imageUrl = URL.createObjectURL(item.image);
        urls.push(imageUrl);
        let posterUrl = VIDEO_POSTER_FALLBACK;
        if (item.poster) {
          posterUrl = URL.createObjectURL(item.poster);
          urls.push(posterUrl);
        }
        return {
          id: item.id,
          name: item.name,
          imageUrl,
          posterUrl,
          kind: 'video',
        };
      }

      // Legacy GIF items from older templates render safely as static images
      const staticBlob =
        rawKind === 'gif' || item.image.type === 'image/gif'
          ? (item.poster ?? item.image)
          : item.image;
      const imageUrl = URL.createObjectURL(staticBlob);
      urls.push(imageUrl);

      let posterUrl = imageUrl;
      if (item.poster && item.poster !== staticBlob) {
        posterUrl = URL.createObjectURL(item.poster);
        urls.push(posterUrl);
      }

      return {
        id: item.id,
        name: item.name,
        imageUrl,
        posterUrl,
        kind: 'image',
      };
    }),
  };

  return {
    resolved,
    revoke: () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    },
  };
}
