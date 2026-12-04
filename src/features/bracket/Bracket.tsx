import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/Button';
import { MediaImage, useDefaultAnimationEnabled } from '../../components/MediaImage';
import type { ResolvedTemplateItem } from '../../types';
import { exportElementAsPng } from '../../utils/exportPng';
import { useTemplate } from '../templates/useTemplates';
import { BracketBoard } from './BracketBoard';
import { BracketDuel } from './BracketDuel';
import {
  buildBracket,
  getNextPlayableMatch,
  replayBracketHistory,
  shuffleItems,
  type BracketPick,
  type BracketState,
} from './buildBracket';
import styles from './Bracket.module.css';

const CONFETTI_COLORS = ['#f5c518', '#6aaa64', '#ff7f7f', '#7fbfff', '#ffffff'];

export function Bracket() {
  const { templateId } = useParams<{ templateId: string }>();
  const navigate = useNavigate();
  const { template, loading } = useTemplate(templateId);

  const [initialBracket, setInitialBracket] = useState<BracketState | null>(null);
  const [picks, setPicks] = useState<BracketPick[]>([]);
  const [exporting, setExporting] = useState(false);
  const defaultAnimate = useDefaultAnimationEnabled();
  const [animateGifs, setAnimateGifs] = useState(defaultAnimate);
  const resultExportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAnimateGifs(defaultAnimate);
  }, [defaultAnimate]);

  useEffect(() => {
    if (!template) return;
    setInitialBracket(buildBracket(shuffleItems(template.items)));
    setPicks([]);
  }, [template]);

  const bracket = useMemo(() => {
    if (!initialBracket) return null;
    return replayBracketHistory(initialBracket, picks);
  }, [initialBracket, picks]);

  const nextMatch = useMemo(() => {
    if (!bracket) return null;
    return getNextPlayableMatch(bracket);
  }, [bracket]);

  if (loading) {
    return <div className={styles.center}>Загрузка турнира…</div>;
  }

  if (!template || !bracket) {
    return (
      <div className={styles.center}>
        <p>Шаблон не найден.</p>
        <Link to="/pick/bracket">
          <Button variant="primary">Выбрать шаблон</Button>
        </Link>
      </div>
    );
  }

  function handleReset(reshuffle: boolean) {
    if (!template) return;
    const ordered = reshuffle ? shuffleItems(template.items) : template.items;
    setInitialBracket(buildBracket(ordered));
    setPicks([]);
  }

  function handlePickWinner(winner: ResolvedTemplateItem) {
    if (!nextMatch) return;
    setPicks((prev) => [...prev, { matchId: nextMatch.match.id, winner }]);
  }

  function handleUndo() {
    setPicks((prev) => prev.slice(0, -1));
  }

  async function handleExport() {
    if (!resultExportRef.current || exporting || !template) return;
    setExporting(true);
    try {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      await exportElementAsPng(resultExportRef.current, `bracket-${template.title}`);
    } finally {
      setExporting(false);
    }
  }

  const hasGifs = template.items.some((it) => it.kind === 'gif');
  const effectiveAnimate = animateGifs && !exporting;

  return (
    <main className={styles.page}>
      <div className={styles.topBar}>
        <div>
          <h1 className={styles.title}>{template.title}</h1>
          <p className={styles.meta}>
            Bracket · {template.items.length} участников
          </p>
        </div>

        <div className={styles.controls}>
          {hasGifs && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAnimateGifs((v) => !v)}
            >
              {animateGifs ? '⏸ Пауза GIF' : '▶ Анимация GIF'}
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={() => handleReset(true)}>
            Перемешать
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleReset(false)}>
            По порядку
          </Button>
          {bracket.champion && (
            <Button
              variant="primary"
              size="sm"
              disabled={exporting}
              onClick={handleExport}
            >
              {exporting ? 'Сохраняем…' : 'Экспорт PNG'}
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => navigate('/pick/bracket')}>
            Шаблоны
          </Button>
        </div>
      </div>

      {!bracket.champion && nextMatch ? (
        <BracketDuel
          info={nextMatch}
          animate={effectiveAnimate}
          canUndo={picks.length > 0}
          onPick={handlePickWinner}
          onUndo={handleUndo}
        />
      ) : (
        <section className={styles.resultSection}>
          <div ref={resultExportRef} className={styles.exportArea}>
            {/* Winner celebration card */}
            {bracket.champion && (
              <div className={styles.winnerHero}>
                <div className={styles.confettiWrap} aria-hidden="true">
                  {Array.from({ length: 18 }).map((_, i) => (
                    <span
                      key={i}
                      className={styles.confettiPiece}
                      style={{
                        left: `${(i * 19) % 100}%`,
                        backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                        animationDelay: `${(i % 6) * 0.22}s`,
                      }}
                    />
                  ))}
                </div>

                <span className={styles.winnerCrown}>★ ПОБЕДИТЕЛЬ ★</span>
                <MediaImage
                  item={bracket.champion}
                  animate={effectiveAnimate}
                  imgClassName={styles.winnerPhoto}
                />
                <h2 className={styles.winnerTitle}>{bracket.champion.name}</h2>
              </div>
            )}

            {/* Full read-only tournament bracket */}
            <div className={styles.scrollWrap}>
              <BracketBoard bracket={bracket} animate={effectiveAnimate} />
            </div>
          </div>

          <div className={styles.resultActions}>
            <Button variant="primary" size="lg" onClick={() => handleReset(true)}>
              Заново (перемешать)
            </Button>
            <Button
              variant="secondary"
              size="lg"
              disabled={exporting}
              onClick={handleExport}
            >
              {exporting ? 'Сохраняем…' : 'Экспорт PNG'}
            </Button>
            {picks.length > 0 && (
              <Button variant="secondary" size="lg" onClick={handleUndo}>
                ↶ Вернуться к финалу
              </Button>
            )}
            <Button variant="ghost" size="lg" onClick={() => navigate('/pick/bracket')}>
              К шаблонам
            </Button>
          </div>
        </section>
      )}
    </main>
  );
}
