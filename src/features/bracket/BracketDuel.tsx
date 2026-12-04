import { useCallback, useEffect, useState } from 'react';
import { MediaImage } from '../../components/MediaImage';
import type { ResolvedTemplateItem } from '../../types';
import type { PlayableMatchInfo } from './buildBracket';
import styles from './BracketDuel.module.css';

interface BracketDuelProps {
  info: PlayableMatchInfo;
  animate: boolean;
  canUndo: boolean;
  onPick: (winner: ResolvedTemplateItem) => void;
  onUndo: () => void;
}

export function BracketDuel({ info, animate, canUndo, onPick, onUndo }: BracketDuelProps) {
  const { round, match, matchNumberInRound, totalInRound, completedMatches, totalMatches, isFinal } =
    info;
  const left = match.a!;
  const right = match.b!;

  const [pickedSide, setPickedSide] = useState<'left' | 'right' | null>(null);

  // Reset transition state whenever the active match changes
  useEffect(() => {
    setPickedSide(null);
  }, [match.id]);

  const choose = useCallback(
    (side: 'left' | 'right') => {
      if (pickedSide !== null) return;
      setPickedSide(side);
      const winner = side === 'left' ? left : right;
      setTimeout(() => {
        onPick(winner);
      }, 320);
    },
    [pickedSide, left, right, onPick],
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        choose('left');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        choose('right');
      } else if ((e.key === 'Backspace' || e.key.toLowerCase() === 'z') && canUndo && !pickedSide) {
        e.preventDefault();
        onUndo();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [choose, canUndo, pickedSide, onUndo]);

  return (
    <section className={styles.duelWrap}>
      {/* Round indicator + segmented progress */}
      <div className={styles.progressHeader}>
        <div className={styles.roundRow}>
          {isFinal ? (
            <span className={styles.finalBadge}>★ ФИНАЛ ★</span>
          ) : (
            <span className={styles.roundName}>
              {round.title} · матч {matchNumberInRound} из {totalInRound}
            </span>
          )}
          <span className={styles.totalCount}>
            {completedMatches + 1} / {totalMatches}
          </span>
        </div>
        <div className={styles.progressSegments}>
          {Array.from({ length: totalMatches }).map((_, i) => (
            <div
              key={i}
              className={`${styles.segment} ${
                i < completedMatches
                  ? styles.segmentDone
                  : i === completedMatches
                    ? styles.segmentActive
                    : ''
              }`}
            />
          ))}
        </div>
      </div>

      {/* Tinder-style split card */}
      <div
        key={match.id}
        className={`${styles.card} ${isFinal ? styles.cardFinal : ''}`}
      >
        <button
          type="button"
          className={`${styles.half} ${styles.halfLeft} ${
            pickedSide === 'left'
              ? styles.halfWon
              : pickedSide === 'right'
                ? styles.halfLostLeft
                : ''
          }`}
          onClick={() => choose('left')}
        >
          <MediaImage
            item={left}
            animate={animate}
            badge
            badgeSize="md"
            imgClassName={styles.photo}
          />
          <div className={styles.gradient} />
          {pickedSide === 'left' && <div className={styles.winHeart}>♥</div>}
          <div className={styles.caption}>
            <span className={styles.name}>{left.name}</span>
          </div>
        </button>

        <div className={styles.centerLine}>
          <span className={styles.vsBadge}>VS</span>
        </div>

        <button
          type="button"
          className={`${styles.half} ${styles.halfRight} ${
            pickedSide === 'right'
              ? styles.halfWon
              : pickedSide === 'left'
                ? styles.halfLostRight
                : ''
          }`}
          onClick={() => choose('right')}
        >
          <MediaImage
            item={right}
            animate={animate}
            badge
            badgeSize="md"
            imgClassName={styles.photo}
          />
          <div className={styles.gradient} />
          {pickedSide === 'right' && <div className={styles.winHeart}>♥</div>}
          <div className={styles.caption}>
            <span className={styles.name}>{right.name}</span>
          </div>
        </button>
      </div>

      {/* Tinder-style bottom controls */}
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.circleBtn}
          disabled={pickedSide !== null}
          onClick={() => choose('left')}
          aria-label={`Выбрать ${left.name}`}
          title={`Выбрать ${left.name} (←)`}
        >
          ←
        </button>

        <button
          type="button"
          className={styles.undoBtn}
          disabled={!canUndo || pickedSide !== null}
          onClick={onUndo}
          title="Отменить прошлый выбор (Backspace)"
        >
          ↶ Отменить
        </button>

        <button
          type="button"
          className={`${styles.circleBtn} ${styles.circleBtnRight}`}
          disabled={pickedSide !== null}
          onClick={() => choose('right')}
          aria-label={`Выбрать ${right.name}`}
          title={`Выбрать ${right.name} (→)`}
        >
          →
        </button>
      </div>

      <p className={styles.kbdHint}>
        Нажмите на фото или используйте клавиши ← и → на клавиатуре
      </p>
    </section>
  );
}
