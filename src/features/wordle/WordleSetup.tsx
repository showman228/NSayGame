import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button';
import { ALLOWED_WORD_LENGTHS, countByLength } from '../words/parseWords';
import { useWordLists } from '../words/useWordLists';
import styles from './WordleSetup.module.css';

export function WordleSetup() {
  const navigate = useNavigate();
  const { wordLists, loading, remove, restoreDefault } = useWordLists();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedLen, setSelectedLen] = useState<number>(5);

  useEffect(() => {
    if (wordLists.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !wordLists.some((l) => l.id === selectedId)) {
      setSelectedId(wordLists[0].id);
    }
  }, [wordLists, selectedId]);

  const activeList = useMemo(
    () => wordLists.find((l) => l.id === selectedId) ?? null,
    [wordLists, selectedId],
  );

  const counts = useMemo(
    () => (activeList ? countByLength(activeList.words) : { 4: 0, 5: 0, 6: 0, 7: 0, 8: 0 }),
    [activeList],
  );

  useEffect(() => {
    if (!activeList) return;
    if ((counts[selectedLen] ?? 0) === 0) {
      if (counts[5] > 0) {
        setSelectedLen(5);
      } else {
        const firstAvail = ALLOWED_WORD_LENGTHS.find((l) => counts[l] > 0);
        if (firstAvail) setSelectedLen(firstAvail);
      }
    }
  }, [activeList, counts, selectedLen]);

  const canPlay = Boolean(activeList && (counts[selectedLen] ?? 0) > 0);

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Wordle</h1>
          <p className={styles.desc}>
            Выберите словарь и длину слова (4–8 букв, по умолчанию 5) на русском языке.
          </p>
        </div>
        <div className={styles.headerActions}>
          <Link to="/words/new">
            <Button variant="primary">+ Новый словарь</Button>
          </Link>
          <Button variant="ghost" onClick={() => navigate('/')}>
            Меню
          </Button>
        </div>
      </div>

      {loading ? (
        <div className={styles.empty}>Загрузка словарей…</div>
      ) : wordLists.length === 0 ? (
        <div className={styles.empty}>
          <p>Словарей пока нет. Создайте свой или восстановите стандартный русский словарь.</p>
          <div className={styles.emptyActions}>
            <Link to="/words/new">
              <Button variant="primary">Создать словарь</Button>
            </Link>
            <Button variant="secondary" onClick={restoreDefault}>
              Загрузить стандартный словарь
            </Button>
          </div>
        </div>
      ) : (
        <>
          <section className={styles.section}>
            <h2 className={styles.sectionLabel}>1. Выберите словарь</h2>
            <div className={styles.listGrid}>
              {wordLists.map((list) => {
                const isSelected = list.id === selectedId;
                const c = countByLength(list.words);
                return (
                  <div
                    key={list.id}
                    role="button"
                    tabIndex={0}
                    className={`${styles.listCard} ${isSelected ? styles.listCardSelected : ''}`}
                    onClick={() => setSelectedId(list.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(list.id);
                      }
                    }}
                  >
                    <div className={styles.listTop}>
                      <span className={styles.listTitle}>{list.title}</span>
                      <span className={styles.listTotal}>{list.words.length} слов</span>
                    </div>

                    <div className={styles.lenPills}>
                      {ALLOWED_WORD_LENGTHS.map((len) => (
                        <span
                          key={len}
                          className={`${styles.lenPill} ${c[len] === 0 ? styles.lenPillEmpty : ''}`}
                        >
                          {len}: {c[len]}
                        </span>
                      ))}
                    </div>

                    <div
                      className={styles.listFooter}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Link to={`/words/${list.id}`} className={styles.editLink}>
                        Изменить / Экспорт
                      </Link>
                      <button
                        type="button"
                        className={styles.deleteLink}
                        onClick={() => {
                          if (window.confirm(`Удалить словарь «${list.title}»?`)) {
                            remove(list.id);
                          }
                        }}
                      >
                        Удалить
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionLabel}>2. Длина слова</h2>
            <div className={styles.lengthRow}>
              {ALLOWED_WORD_LENGTHS.map((len) => {
                const count = counts[len] ?? 0;
                const disabled = count === 0;
                const active = selectedLen === len && !disabled;
                return (
                  <button
                    key={len}
                    type="button"
                    disabled={disabled}
                    className={`${styles.lenBtn} ${active ? styles.lenBtnActive : ''}`}
                    onClick={() => setSelectedLen(len)}
                  >
                    <span className={styles.lenNum}>{len}</span>
                    <span className={styles.lenCount}>
                      {disabled ? '0 слов' : `${count} сл.`}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className={styles.startBar}>
            <Button
              variant="primary"
              size="lg"
              disabled={!canPlay}
              onClick={() => {
                if (activeList) {
                  navigate(`/play/wordle/${activeList.id}?len=${selectedLen}`);
                }
              }}
            >
              Играть ({selectedLen} {selectedLen === 4 ? 'буквы' : 'букв'})
            </Button>
          </div>
        </>
      )}
    </main>
  );
}
