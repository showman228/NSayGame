import { useCallback, useEffect, useState } from 'react';
import type { WordList } from '../../types';
import {
  deleteWordList,
  getWordList,
  listWordLists,
  restoreDefaultWordList,
} from './wordStorage';

export function useWordLists() {
  const [wordLists, setWordLists] = useState<WordList[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const lists = await listWordLists();
      setWordLists(lists);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const remove = useCallback(
    async (id: string) => {
      await deleteWordList(id);
      await refresh();
    },
    [refresh],
  );

  const restoreDefault = useCallback(async () => {
    await restoreDefaultWordList();
    await refresh();
  }, [refresh]);

  return { wordLists, loading, refresh, remove, restoreDefault };
}

export function useWordList(id: string | undefined) {
  const [wordList, setWordList] = useState<WordList | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      if (!id) {
        setWordList(null);
        setLoading(false);
        return;
      }
      const found = await getWordList(id);
      if (!active) return;
      setWordList(found ?? null);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  return { wordList, loading };
}
