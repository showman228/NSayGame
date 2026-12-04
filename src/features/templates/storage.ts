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
      const imageUrl = URL.createObjectURL(item.image);
      urls.push(imageUrl);

      let posterUrl = imageUrl;
      if (item.poster) {
        posterUrl = URL.createObjectURL(item.poster);
        urls.push(posterUrl);
      }

      const kind = item.kind ?? (item.image.type === 'image/gif' ? 'gif' : 'image');

      return {
        id: item.id,
        name: item.name,
        imageUrl,
        posterUrl,
        kind,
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
