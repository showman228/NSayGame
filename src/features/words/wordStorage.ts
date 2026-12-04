import { get, set } from 'idb-keyval';
import type { WordList } from '../../types';
import { buildDefaultWordList } from './defaultRu';

const STORE_KEY = 'nsaygame_wordlists_v1';
const SEEDED_KEY = 'nsaygame_wordlists_seeded_v1';

export async function listWordLists(): Promise<WordList[]> {
  let lists = (await get<WordList[]>(STORE_KEY)) ?? [];

  if (lists.length === 0 && !localStorage.getItem(SEEDED_KEY)) {
    const def = buildDefaultWordList();
    lists = [def];
    await set(STORE_KEY, lists);
    localStorage.setItem(SEEDED_KEY, '1');
  }

  return lists.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getWordList(id: string): Promise<WordList | undefined> {
  const all = await listWordLists();
  return all.find((w) => w.id === id);
}

export async function saveWordList(list: WordList): Promise<void> {
  const all = (await get<WordList[]>(STORE_KEY)) ?? [];
  const idx = all.findIndex((w) => w.id === list.id);
  const next = [...all];
  if (idx >= 0) {
    next[idx] = list;
  } else {
    next.unshift(list);
  }
  await set(STORE_KEY, next);
  localStorage.setItem(SEEDED_KEY, '1');
}

export async function deleteWordList(id: string): Promise<void> {
  const all = (await get<WordList[]>(STORE_KEY)) ?? [];
  const next = all.filter((w) => w.id !== id);
  await set(STORE_KEY, next);
}

export async function restoreDefaultWordList(): Promise<WordList> {
  const def = buildDefaultWordList();
  await saveWordList(def);
  return def;
}
