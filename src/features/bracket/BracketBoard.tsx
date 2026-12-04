import { MediaImage } from '../../components/MediaImage';
import type { ResolvedTemplateItem } from '../../types';
import type { BracketState } from './buildBracket';
import styles from './Bracket.module.css';

interface BracketBoardProps {
  bracket: BracketState;
  animate: boolean;
}

export function BracketBoard({ bracket, animate }: BracketBoardProps) {
  const championId = bracket.champion?.id ?? null;

  return (
    <div className={styles.board}>
      <div className={styles.roundsRow}>
        {bracket.rounds.map((round) => (
          <div key={round.index} className={styles.roundCol}>
            <div className={styles.roundHeader}>
              <span>{round.title}</span>
              {round.isPlayIn && <span className={styles.playInTag}>Play-in</span>}
            </div>

            <div className={styles.matchesCol}>
              {round.matches.map((match) => {
                const onChampPath = Boolean(championId && match.winnerId === championId);
                return (
                  <div key={match.id} className={styles.matchWrap}>
                    <div
                      className={`${styles.matchCard} ${
                        onChampPath ? styles.matchChampPath : match.winnerId ? styles.matchDecided : ''
                      }`}
                    >
                      <ReadOnlySlot
                        item={match.a}
                        animate={animate}
                        isWinner={Boolean(match.a && match.winnerId === match.a.id)}
                        isLoser={Boolean(match.a && match.winnerId && match.winnerId !== match.a.id)}
                        isChamp={Boolean(championId && match.a?.id === championId)}
                      />
                      <div className={styles.divider} />
                      <ReadOnlySlot
                        item={match.b}
                        animate={animate}
                        isWinner={Boolean(match.b && match.winnerId === match.b.id)}
                        isLoser={Boolean(match.b && match.winnerId && match.winnerId !== match.b.id)}
                        isChamp={Boolean(championId && match.b?.id === championId)}
                      />
                    </div>
                    {match.nextMatchId && (
                      <div
                        className={`${styles.connector} ${
                          onChampPath ? styles.connectorChamp : match.winnerId ? styles.connectorWon : ''
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {/* Champion column */}
        <div className={styles.championCol}>
          <div className={styles.roundHeader}>Чемпион</div>
          <div className={styles.championCenter}>
            <div className={`${styles.championCard} ${bracket.champion ? styles.championWon : ''}`}>
              {bracket.champion ? (
                <>
                  <span className={styles.crown}>★</span>
                  <MediaImage
                    item={bracket.champion}
                    animate={animate}
                    imgClassName={styles.championImg}
                  />
                  <span className={styles.championName}>{bracket.champion.name}</span>
                </>
              ) : (
                <span className={styles.championPlaceholder}>Финал</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ReadOnlySlot({
  item,
  animate,
  isWinner,
  isLoser,
  isChamp,
}: {
  item: ResolvedTemplateItem | null;
  animate: boolean;
  isWinner: boolean;
  isLoser: boolean;
  isChamp: boolean;
}) {
  return (
    <div
      className={`${styles.slot} ${isChamp ? styles.slotChamp : isWinner ? styles.slotWinner : ''} ${
        isLoser ? styles.slotLoser : ''
      }`}
    >
      {item ? (
        <>
          <MediaImage item={item} animate={animate} imgClassName={styles.slotImg} />
          <span className={styles.slotName}>{item.name}</span>
        </>
      ) : (
        <span className={styles.slotEmpty}>—</span>
      )}
    </div>
  );
}
