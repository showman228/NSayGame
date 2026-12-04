import { useCallback, useEffect, useRef, useState } from 'react';
import type { ResolvedTemplate } from '../../types';
import {
  deleteTemplate,
  getTemplate,
  listTemplates,
  resolveTemplate,
  restoreDemoTemplate,
} from './storage';

export function useTemplates() {
  const [templates, setTemplates] = useState<ResolvedTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const revokersRef = useRef<(() => void)[]>([]);

  const clearRevokers = () => {
    revokersRef.current.forEach((fn) => fn());
    revokersRef.current = [];
  };

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const raw = await listTemplates();
      clearRevokers();
      const resolvedList: ResolvedTemplate[] = [];
      for (const tpl of raw) {
        const { resolved, revoke } = resolveTemplate(tpl);
        revokersRef.current.push(revoke);
        resolvedList.push(resolved);
      }
      setTemplates(resolvedList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    return () => {
      clearRevokers();
    };
  }, [refresh]);

  const remove = useCallback(
    async (id: string) => {
      await deleteTemplate(id);
      await refresh();
    },
    [refresh],
  );

  const loadDemo = useCallback(async () => {
    await restoreDemoTemplate();
    await refresh();
  }, [refresh]);

  return { templates, loading, refresh, remove, loadDemo };
}

export function useTemplate(templateId: string | undefined) {
  const [template, setTemplate] = useState<ResolvedTemplate | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let revokeFn: (() => void) | null = null;

    async function load() {
      setLoading(true);
      if (!templateId) {
        setTemplate(null);
        setLoading(false);
        return;
      }
      const raw = await getTemplate(templateId);
      if (!active) return;
      if (!raw) {
        setTemplate(null);
      } else {
        const { resolved, revoke } = resolveTemplate(raw);
        revokeFn = revoke;
        setTemplate(resolved);
      }
      setLoading(false);
    }

    load();
    return () => {
      active = false;
      revokeFn?.();
    };
  }, [templateId]);

  return { template, loading };
}
