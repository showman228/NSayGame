import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button';
import { ALLOWED_WORD_LENGTHS, countByLength } from '../words/parseWords';
import { useWordList } from '../words/useWordLists';
import {
  evaluateGuess,
  MAX_ATTEMPTS,
  mergeKeyStates,
  normalizeWord,
  RU_KEYBOARD,
  type LetterState,
} from './evaluate';
import { loadWordleStats, recordWordleResult, type WordleStats } from './stats';
import styles from './Wordle.module.css';

export function Wordle() {
  const { wordListId } = useParams<{ wordListId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { wordList, loading } = useWordList(wordListId);

  const requestedLen = Number(searchParams.get('len') ?? 5);
  const wordLength = ALLOWED_WORD_LENGTHS.includes(requestedLen as 4 | 5 | 6 | 7 | 8)
    ? requestedLen
    : 5;

  const [targetWord, setTargetWord] = useState('');
  const [playedWords, setPlayedWords] = useState<string[]>([]);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [evaluations, setEvaluations] = useState<LetterState[][]>([]);
  const [currentInput, setCurrentInput] = useState('');
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [shakeRow, setShakeRow] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [stats, setStats] = useState<WordleStats>(() => loadWordleStats(wordLength));
  const [showStats, setShowStats] = useState(false);

  const lengthCounts = useMemo(
    () => (wordList ? countByLength(wordList.words) : { 4: 0, 5: 0, 6: 0, 7: 0, 8: 0 }),
    [wordList],
  );

  const wordsOfLen = useMemo(
    () => (wordList ? wordList.words.filter((w) => w.length === wordLength) : []),
    [wordList, wordLength],
  );

  const startRound = useCallback((poolWords: string[], alreadyPlayed: string[]) => {
    if (poolWords.length === 0) {
      setTargetWord('');
      return;
    }
    const fresh = poolWords.filter((w) => !alreadyPlayed.includes(w));
    const candidates = fresh.length > 0 ? fresh : poolWords;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];

    setTargetWord(picked);
    setPlayedWords(fresh.length > 0 ? [...alreadyPlayed, picked] : [picked]);
    setGuesses([]);
    setEvaluations([]);
    setCurrentInput('');
    setStatus('playing');
    setToast(null);
  }, []);

  useEffect(() => {
    setStats(loadWordleStats(wordLength));
    startRound(wordsOfLen, []);
  }, [wordsOfLen, wordLength, startRound]);

  const keyStates = useMemo(
    () => mergeKeyStates(guesses, evaluations),
    [guesses, evaluations],
  );

  const triggerToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 1800);
  }, []);

  const handleKey = useCallback(
    (key: string) => {
      if (status !== 'playing' || !targetWord) return;

      if (key === 'BACK' || key === 'BACKSPACE') {
        setCurrentInput((prev) => prev.slice(0, -1));
        return;
      }

      if (key === 'ENTER') {
        if (currentInput.length < targetWord.length) {
          setShakeRow(true);
          setTimeout(() => setShakeRow(false), 420);
          triggerToast(`Нужно ${targetWord.length} букв`);
          return;
        }

        const evalRow = evaluateGuess(currentInput, targetWord);
        const nextGuesses = [...guesses, currentInput];
        const nextEvals = [...evaluations, evalRow];

        setGuesses(nextGuesses);
        setEvaluations(nextEvals);
        setCurrentInput('');

        const isWin = evalRow.every((s) => s === 'correct');
        if (isWin) {
          setStatus('won');
          setStats(recordWordleResult(true, nextGuesses.length, wordLength));
          triggerToast('Отгадано!');
        } else if (nextGuesses.length >= MAX_ATTEMPTS) {
          setStatus('lost');
          setStats(recordWordleResult(false, nextGuesses.length, wordLength));
        }
        return;
      }

      const normalizedChar = normalizeWord(key);
      if (/^[А-Я]$/.test(normalizedChar)) {
        if (currentInput.length < targetWord.length) {
          setCurrentInput((prev) => prev + normalizedChar);
        }
      } else if (/^[A-Za-z]$/.test(key)) {
        triggerToast('Переключите раскладку на русскую');
      }
    },
    [status, targetWord, currentInput, guesses, evaluations, wordLength, triggerToast],
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        handleKey('ENTER');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleKey('BACK');
      } else if (e.key.length === 1 && /\p{L}/u.test(e.key)) {
        handleKey(e.key);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKey]);

  if (loading) {
    return <div className={styles.center}>Загрузка Wordle…</div>;
  }

  if (!wordList) {
    return (
      <div className={styles.center}>
        <p>Словарь не найден.</p>
        <Link to="/wordle">
          <Button variant="primary">Выбрать словарь</Button>
        </Link>
      </div>
    );
  }

  if (wordsOfLen.length === 0) {
    return (
      <div className={styles.center}>
        <p>
          В словаре «{wordList.title}» нет слов длиной {wordLength} букв.
        </p>
        <div className={styles.controls}>
          <Link to={`/words/${wordList.id}`}>
            <Button variant="primary">Добавить слова</Button>
          </Link>
          <Button variant="secondary" onClick={() => navigate('/wordle')}>
            Сменить длину
          </Button>
        </div>
      </div>
    );
  }

  const tileSizeClass =
    wordLength >= 8 ? styles.tileSm : styles.tileMd;

  return (
    <main className={styles.page}>
      <div className={styles.topBar}>
        <div>
          <h1 className={styles.title}>{wordList.title}</h1>
          <p className={styles.meta}>
            Wordle · {wordLength} {wordLength === 4 ? 'буквы' : 'букв'} · попытка{' '}
            {Math.min(guesses.length + 1, MAX_ATTEMPTS)} / {MAX_ATTEMPTS}
          </p>
        </div>
        <div className={styles.controls}>
          <div className={styles.lenSwitch} role="group" aria-label="Длина слова">
            {ALLOWED_WORD_LENGTHS.map((len) => {
              const disabled = (lengthCounts[len] ?? 0) === 0;
              return (
                <button
                  key={len}
                  type="button"
                  disabled={disabled}
                  className={`${styles.lenChip} ${len === wordLength ? styles.lenChipActive : ''}`}
                  onClick={() => setSearchParams({ len: String(len) })}
                  title={disabled ? 'Нет слов этой длины' : `${lengthCounts[len]} слов`}
                >
                  {len}
                </button>
              );
            })}
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowStats((v) => !v)}
          >
            Статистика
          </Button>
          <Link to={`/words/${wordList.id}`}>
            <Button variant="secondary" size="sm">
              Словарь
            </Button>
          </Link>
          <Button variant="ghost" size="sm" onClick={() => navigate('/wordle')}>
            Назад
          </Button>
        </div>
      </div>

      {toast && <div className={styles.toast}>{toast}</div>}

      {showStats && (
        <section className={styles.statsPanel}>
          <div className={styles.statsHeader}>
            Статистика ({wordLength} {wordLength === 4 ? 'буквы' : 'букв'})
          </div>
          <div className={styles.statsSummary}>
            <div className={styles.statBox}>
              <span className={styles.statVal}>{stats.played}</span>
              <span className={styles.statLbl}>Игр</span>
            </div>
            <div className={styles.statBox}>
              <span className={styles.statVal}>
                {stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0}%
              </span>
              <span className={styles.statLbl}>Побед</span>
            </div>
            <div className={styles.statBox}>
              <span className={styles.statVal}>{stats.currentStreak}</span>
              <span className={styles.statLbl}>Серия</span>
            </div>
            <div className={styles.statBox}>
              <span className={styles.statVal}>{stats.maxStreak}</span>
              <span className={styles.statLbl}>Рекорд</span>
            </div>
          </div>

          <div className={styles.distList}>
            {stats.distribution.map((count, i) => {
              const maxDist = Math.max(1, ...stats.distribution);
              const pct = Math.max(8, Math.round((count / maxDist) * 100));
              return (
                <div key={i} className={styles.distRow}>
                  <span className={styles.distIdx}>{i + 1}</span>
                  <div className={styles.distBarWrap}>
                    <div className={styles.distBar} style={{ width: `${pct}%` }}>
                      {count}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className={styles.board}>
        {Array.from({ length: MAX_ATTEMPTS }).map((_, rowIdx) => {
          const isSubmitted = rowIdx < guesses.length;
          const isCurrent = rowIdx === guesses.length && status === 'playing';
          const rowWord = isSubmitted
            ? guesses[rowIdx]
            : isCurrent
              ? currentInput
              : '';

          return (
            <div
              key={rowIdx}
              className={`${styles.row} ${isCurrent && shakeRow ? styles.rowShake : ''}`}
            >
              {Array.from({ length: wordLength }).map((__, colIdx) => {
                const char = rowWord[colIdx] ?? '';
                const state: LetterState = isSubmitted
                  ? evaluations[rowIdx]?.[colIdx] ?? 'empty'
                  : 'empty';

                return (
                  <div
                    key={colIdx}
                    className={`${styles.tile} ${tileSizeClass} ${
                      isSubmitted ? styles.tileRevealed : ''
                    } ${char && !isSubmitted ? styles.tileFilled : ''} ${
                      state !== 'empty' ? styles[`state_${state}`] : ''
                    }`}
                    style={
                      isSubmitted
                        ? { transitionDelay: `${colIdx * 70}ms` }
                        : undefined
                    }
                  >
                    {char}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {status !== 'playing' && (
        <section className={styles.resultBanner}>
          <div>
            <div className={status === 'won' ? styles.resultWin : styles.resultLoss}>
              {status === 'won'
                ? `Победа за ${guesses.length} ${guesses.length === 1 ? 'попытку' : guesses.length < 5 ? 'попытки' : 'попыток'}!`
                : 'Попытки закончились'}
            </div>
            <div className={styles.answerText}>
              Загаданное слово: <strong>{targetWord}</strong>
            </div>
          </div>
          <div className={styles.resultActions}>
            <Button
              variant="primary"
              onClick={() => startRound(wordsOfLen, playedWords)}
            >
              Ещё слово
            </Button>
            <Button variant="secondary" onClick={() => navigate('/wordle')}>
              Сменить словарь
            </Button>
          </div>
        </section>
      )}

      <section className={styles.keyboard} aria-label="Клавиатура">
        {RU_KEYBOARD.map((row, rIdx) => (
          <div key={rIdx} className={styles.kbRow}>
            {row.map((key) => {
              const isAction = key === 'ENTER' || key === 'BACK';
              const state = !isAction ? keyStates[key] : undefined;
              return (
                <button
                  key={key}
                  type="button"
                  className={`${styles.key} ${isAction ? styles.keyWide : ''} ${
                    state ? styles[`key_${state}`] : ''
                  }`}
                  onClick={() => handleKey(key)}
                >
                  {key === 'BACK' ? '⌫' : key === 'ENTER' ? 'ВВОД' : key}
                </button>
              );
            })}
          </div>
        ))}
      </section>
    </main>
  );
}
