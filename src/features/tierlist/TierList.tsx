import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/Button';
import { MediaImage, useDefaultAnimationEnabled } from '../../components/MediaImage';
import type { ResolvedTemplateItem } from '../../types';
import { exportElementAsPng } from '../../utils/exportPng';
import { useTemplate } from '../templates/useTemplates';
import styles from './TierList.module.css';

interface TierRow {
  id: string;
  label: string;
  color: string;
}

interface TierColumn {
  id: string;
  title: string;
}

const DEFAULT_TIERS: TierRow[] = [
  { id: 'tier-s', label: 'S', color: '#ff7f7f' },
  { id: 'tier-a', label: 'A', color: '#ffbf7f' },
  { id: 'tier-b', label: 'B', color: '#ffdf7f' },
  { id: 'tier-c', label: 'C', color: '#ffff7f' },
  { id: 'tier-d', label: 'D', color: '#bfff7f' },
];

const EXTRA_COLORS = ['#7fbfff', '#bf7fff', '#ff7fbf', '#7fffff', '#d4d4d8'];

const DEFAULT_COLUMNS: TierColumn[] = [
  { id: 'col-1', title: 'Колонка 1' },
  { id: 'col-2', title: 'Колонка 2' },
];

const POOL_CONTAINER = 'pool';

function cellId(tierId: string, colId: string) {
  return `cell::${tierId}::${colId}`;
}

export function TierList() {
  const { templateId } = useParams<{ templateId: string }>();
  const navigate = useNavigate();
  const { template, loading } = useTemplate(templateId);

  const [tiers, setTiers] = useState<TierRow[]>(DEFAULT_TIERS);
  const [columns, setColumns] = useState<TierColumn[]>(DEFAULT_COLUMNS);
  // Map of containerId -> array of itemIds
  const [placements, setPlacements] = useState<Record<string, string[]>>({
    [POOL_CONTAINER]: [],
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [exporting, setExporting] = useState(false);
  const defaultAnimate = useDefaultAnimationEnabled();
  const [animateGifs, setAnimateGifs] = useState(defaultAnimate);

  useEffect(() => {
    setAnimateGifs(defaultAnimate);
  }, [defaultAnimate]);

  const tableRef = useRef<HTMLDivElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 5 } }),
  );

  useEffect(() => {
    if (!template) return;
    setPlacements({
      [POOL_CONTAINER]: template.items.map((it) => it.id),
    });
  }, [template]);

  const itemMap = useMemo(() => {
    const map = new Map<string, ResolvedTemplateItem>();
    template?.items.forEach((it) => map.set(it.id, it));
    return map;
  }, [template]);

  if (loading) {
    return <div className={styles.center}>Загрузка тир-листа…</div>;
  }

  if (!template) {
    return (
      <div className={styles.center}>
        <p>Шаблон не найден.</p>
        <Link to="/pick/tierlist">
          <Button variant="primary">Выбрать шаблон</Button>
        </Link>
      </div>
    );
  }

  function moveItem(itemId: string, targetContainer: string) {
    setPlacements((prev) => {
      const next: Record<string, string[]> = {};
      for (const [key, ids] of Object.entries(prev)) {
        next[key] = ids.filter((id) => id !== itemId);
      }
      const targetList = next[targetContainer] ? [...next[targetContainer]] : [];
      if (!targetList.includes(itemId)) {
        targetList.push(itemId);
      }
      next[targetContainer] = targetList;
      return next;
    });
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;
    moveItem(String(active.id), String(over.id));
  }

  function handleAddTier() {
    const color = EXTRA_COLORS[tiers.length % EXTRA_COLORS.length];
    setTiers((prev) => [
      ...prev,
      { id: `tier-${Date.now()}`, label: 'NEW', color },
    ]);
  }

  function handleRemoveTier(tierId: string) {
    if (tiers.length <= 1) return;
    setTiers((prev) => prev.filter((t) => t.id !== tierId));
    setPlacements((prev) => {
      const returned: string[] = [];
      const next: Record<string, string[]> = {};
      for (const [key, ids] of Object.entries(prev)) {
        if (key.startsWith(`cell::${tierId}::`)) {
          returned.push(...ids);
        } else {
          next[key] = ids;
        }
      }
      next[POOL_CONTAINER] = [...(next[POOL_CONTAINER] ?? []), ...returned];
      return next;
    });
  }

  function handleAddColumn() {
    if (columns.length >= 4) return;
    setColumns((prev) => [
      ...prev,
      { id: `col-${Date.now()}`, title: `Колонка ${prev.length + 1}` },
    ]);
  }

  function handleRemoveColumn(colId: string) {
    if (columns.length <= 1) return;
    setColumns((prev) => prev.filter((c) => c.id !== colId));
    setPlacements((prev) => {
      const returned: string[] = [];
      const next: Record<string, string[]> = {};
      for (const [key, ids] of Object.entries(prev)) {
        if (key.endsWith(`::${colId}`)) {
          returned.push(...ids);
        } else {
          next[key] = ids;
        }
      }
      next[POOL_CONTAINER] = [...(next[POOL_CONTAINER] ?? []), ...returned];
      return next;
    });
  }

  function handleReset() {
    if (!template) return;
    setPlacements({
      [POOL_CONTAINER]: template.items.map((it) => it.id),
    });
  }

  async function handleExport() {
    if (!tableRef.current || exporting || !template) return;
    setExporting(true);
    try {
      // Let React switch GIFs to static poster frames before PNG capture
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      await exportElementAsPng(tableRef.current, `tierlist-${template.title}`);
    } finally {
      setExporting(false);
    }
  }

  const hasGifs = template.items.some((it) => it.kind === 'gif');
  const effectiveAnimate = animateGifs && !exporting;
  const activeItem = activeId ? itemMap.get(activeId) ?? null : null;
  const poolIds = placements[POOL_CONTAINER] ?? [];

  return (
    <main className={styles.page}>
      <div className={styles.topBar}>
        <div>
          <h1 className={styles.title}>{template.title}</h1>
          <p className={styles.meta}>
            Tier list с колонками · перетащите фото в нужные ячейки (двойной клик вернёт в пул)
          </p>
        </div>

        <div className={styles.controls}>
          <Button variant="secondary" size="sm" onClick={handleAddTier}>
            + Тир
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={columns.length >= 4}
            onClick={handleAddColumn}
          >
            + Колонка
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowLabels((v) => !v)}
          >
            {showLabels ? 'Скрыть имена' : 'Показать имена'}
          </Button>
          {hasGifs && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAnimateGifs((v) => !v)}
            >
              {animateGifs ? '⏸ Пауза GIF' : '▶ Анимация GIF'}
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={handleReset}>
            Сбросить
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={exporting}
            onClick={handleExport}
          >
            {exporting ? 'Сохраняем…' : 'Экспорт PNG'}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => navigate('/pick/tierlist')}>
            Шаблоны
          </Button>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className={styles.tableScroll}>
          <div ref={tableRef} className={styles.board}>
            {/* Column Headers */}
            <div
              className={styles.headerRow}
              style={{
                gridTemplateColumns: `92px repeat(${columns.length}, minmax(180px, 1fr))`,
              }}
            >
              <div className={styles.cornerCell}>ТИР</div>
              {columns.map((col) => (
                <div key={col.id} className={styles.colHeaderCell}>
                  <input
                    type="text"
                    className={styles.colTitleInput}
                    value={col.title}
                    maxLength={24}
                    onChange={(e) =>
                      setColumns((prev) =>
                        prev.map((c) =>
                          c.id === col.id ? { ...c, title: e.target.value } : c,
                        ),
                      )
                    }
                  />
                  {columns.length > 1 && (
                    <button
                      type="button"
                      className={styles.miniRemove}
                      onClick={() => handleRemoveColumn(col.id)}
                      title="Удалить колонку"
                      aria-label="Удалить колонку"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Tier Rows */}
            {tiers.map((tier) => (
              <div
                key={tier.id}
                className={styles.tierRow}
                style={{
                  gridTemplateColumns: `92px repeat(${columns.length}, minmax(180px, 1fr))`,
                }}
              >
                <div
                  className={styles.tierBadge}
                  style={{ backgroundColor: tier.color }}
                >
                  <input
                    type="text"
                    className={styles.tierLabelInput}
                    value={tier.label}
                    maxLength={8}
                    onChange={(e) =>
                      setTiers((prev) =>
                        prev.map((t) =>
                          t.id === tier.id ? { ...t, label: e.target.value } : t,
                        ),
                      )
                    }
                  />
                  <div className={styles.tierTools}>
                    <input
                      type="color"
                      className={styles.colorPicker}
                      value={tier.color}
                      title="Цвет тира"
                      onChange={(e) =>
                        setTiers((prev) =>
                          prev.map((t) =>
                            t.id === tier.id ? { ...t, color: e.target.value } : t,
                          ),
                        )
                      }
                    />
                    {tiers.length > 1 && (
                      <button
                        type="button"
                        className={styles.tierDeleteBtn}
                        onClick={() => handleRemoveTier(tier.id)}
                        title="Удалить тир"
                        aria-label="Удалить тир"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>

                {columns.map((col) => {
                  const cid = cellId(tier.id, col.id);
                  const ids = placements[cid] ?? [];
                  return (
                    <DropZone key={cid} id={cid} className={styles.cell}>
                      {ids.map((id) => {
                        const item = itemMap.get(id);
                        if (!item) return null;
                        return (
                          <DraggableTile
                            key={id}
                            item={item}
                            animate={effectiveAnimate}
                            showLabel={showLabels}
                            onDoubleClick={() => moveItem(id, POOL_CONTAINER)}
                          />
                        );
                      })}
                    </DropZone>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Unplaced Pool */}
        <section className={styles.poolSection}>
          <div className={styles.poolHeader}>
            <span>Пул фото ({poolIds.length})</span>
          </div>
          <DropZone id={POOL_CONTAINER} className={styles.poolDrop}>
            {poolIds.length === 0 ? (
              <span className={styles.poolEmpty}>Все фото распределены по таблице!</span>
            ) : (
              poolIds.map((id) => {
                const item = itemMap.get(id);
                if (!item) return null;
                return (
                  <DraggableTile
                    key={id}
                    item={item}
                    animate={effectiveAnimate}
                    showLabel={showLabels}
                  />
                );
              })
            )}
          </DropZone>
        </section>

        <DragOverlay>
          {activeItem ? (
            <div className={`${styles.tile} ${styles.tileOverlay}`}>
              <div className={styles.tileMedia}>
                <MediaImage
                  item={activeItem}
                  animate={effectiveAnimate}
                  badge
                  imgClassName={styles.tileImg}
                  draggable={false}
                />
              </div>
              {showLabels && (
                <span className={styles.tileName}>{activeItem.name}</span>
              )}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </main>
  );
}

function DropZone({
  id,
  className,
  children,
}: {
  id: string;
  className: string;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className={`${className} ${isOver ? styles.dropOver : ''}`}
    >
      {children}
    </div>
  );
}

function DraggableTile({
  item,
  animate,
  showLabel,
  onDoubleClick,
}: {
  item: ResolvedTemplateItem;
  animate: boolean;
  showLabel: boolean;
  onDoubleClick?: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: item.id,
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onDoubleClick={onDoubleClick}
      className={`${styles.tile} ${isDragging ? styles.tileDragging : ''}`}
      title={item.name}
    >
      <div className={styles.tileMedia}>
        <MediaImage
          item={item}
          animate={animate}
          badge
          imgClassName={styles.tileImg}
          draggable={false}
        />
      </div>
      {showLabel && <span className={styles.tileName}>{item.name}</span>}
    </div>
  );
}
