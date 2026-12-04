import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/Button';
import type { WordList } from '../../types';
import { downloadTextFile, serializeWordsMd, serializeWordsTxt } from './exportWords';
import {
  ALLOWED_WORD_LENGTHS,
  countByLength,
  formatRejectReason,
  parseWords,
  type RejectedWord,
} from './parseWords';
import { getWordList, saveWordList } from './wordStorage';
import styles from './WordListEditor.module.css';

export function WordListEditor() {
  const { wordListId } = useParams<{ wordListId?: string }>();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [words, setWords] = useState<string[]>([]);
  const [createdAt, setCreatedAt] = useState<number>(() => Date.now());
  const [inputText, setInputText] = useState('');
  const [rejected, setRejected] = useState<RejectedWord[]>([]);
  const [filterLen, setFilterLen] = useState<number | 'all'>('all');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    if (!wordListId) return;

    getWordList(wordListId).then((list) => {
      if (!active || !list) return;
      setTitle(list.title);
      setWords(list.words);
      setCreatedAt(list.createdAt);
    });

    return () => {
      active = false;
    };
  }, [wordListId]);

  const counts = useMemo(() => countByLength(words), [words]);

  const visibleWords = useMemo(() => {
    if (filterLen === 'all') return words;
    return words.filter((w) => w.length === filterLen);
  }, [words, filterLen]);

  function addRawText(raw: string, isMarkdown = false) {
    if (!raw.trim()) return;
    const { added, rejected: rej } = parseWords(raw, words, { isMarkdown });
    if (added.length > 0) {
      setWords((prev) => [...added, ...prev]);
      setStatusMsg(`Добавлено слов: ${added.length}`);
    } else {
      setStatusMsg(null);
    }
    setRejected(rej);
  }

  function handleAddClick() {
    addRawText(inputText, false);
    setInputText('');
  }

  function handleRemoveWord(word: string) {
    setWords((prev) => prev.filter((w) => w !== word));
  }

  function handleClearAll() {
    if (words.length === 0) return;
    if (window.confirm('Удалить все слова из этого словаря?')) {
      setWords([]);
      setRejected([]);
    }
  }

  async function handleImportFile(file: File) {
    const text = await file.text();
    const isMd = file.name.toLowerCase().endsWith('.md');
    addRawText(text, isMd);
    if (!title.trim()) {
      const base = file.name.replace(/\.(txt|md)$/i, '').trim();
      if (base) setTitle(base.slice(0, 48));
    }
  }

  function handleExport(format: 'txt' | 'md') {
    const safeName = (title.trim() || 'wordlist').replace(/[^\p{L}\p{N}_-]+/gu, '_');
    if (format === 'txt') {
      downloadTextFile(serializeWordsTxt(words), `${safeName}.txt`, 'text/plain;charset=utf-8');
    } else {
      downloadTextFile(
        serializeWordsMd(title || 'Словарь', words),
        `${safeName}.md`,
        'text/markdown;charset=utf-8',
      );
    }
  }

  const canSave = title.trim().length > 0 && words.length > 0;

  async function persistList(): Promise<string | null> {
    if (!canSave || saving) return null;
    setSaving(true);
    try {
      const id = wordListId ?? crypto.randomUUID();
      const record: WordList = {
        id,
        title: title.trim(),
        createdAt,
        updatedAt: Date.now(),
        words,
      };
      await saveWordList(record);
      return id;
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveAndBack() {
    const id = await persistList();
    if (id) navigate('/wordle');
  }

  async function handleSaveAndPlay() {
    const id = await persistList();
    if (id) {
      // Pick default length 5 if available, otherwise first available length
      const defaultLen =
        counts[5] > 0
          ? 5
          : ALLOWED_WORD_LENGTHS.find((l) => counts[l] > 0) ?? 5;
      navigate(`/play/wordle/${id}?len=${defaultLen}`);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.topRow}>
        <div>
          <h1 className={styles.heading}>
            {wordListId ? 'Редактировать словарь' : 'Новый словарь Wordle'}
          </h1>
          <p className={styles.sub}>
            Добавляйте русские слова от 4 до 8 букв через пробел или Enter — менять словарь можно в любое время.
          </p>
        </div>
        <Button variant="ghost" onClick={() => navigate(-1)}>
          Назад
        </Button>
      </div>

      <section className={styles.titleRow}>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Название словаря</span>
          <input
            type="text"
            className={styles.titleInput}
            placeholder="Например: Футбол, Города или Мои слова"
            value={title}
            maxLength={48}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <div className={styles.fileActions}>
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,text/plain,text/markdown"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                handleImportFile(file);
                e.target.value = '';
              }
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            Импорт .txt / .md
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={words.length === 0}
            onClick={() => handleExport('txt')}
          >
            Экспорт .txt
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={words.length === 0}
            onClick={() => handleExport('md')}
          >
            Экспорт .md
          </Button>
        </div>
      </section>

      <section className={styles.inputBox}>
        <textarea
          className={styles.textarea}
          rows={4}
          placeholder="Введите или вставьте слова через пробел или Enter… Например:&#10;арбуз лампа дорога&#10;книга"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              handleAddClick();
            }
          }}
        />
        <div className={styles.inputFooter}>
          <span className={styles.inputHint}>
            Разделитель — пробел или Enter · Ё заменяется на Е · дубли отсеиваются · Ctrl/⌘+Enter для добавления
          </span>
          <Button
            variant="primary"
            size="sm"
            disabled={!inputText.trim()}
            onClick={handleAddClick}
          >
            + Добавить слова
          </Button>
        </div>
      </section>

      {statusMsg && <div className={styles.okBanner}>{statusMsg}</div>}

      {rejected.length > 0 && (
        <div className={styles.warnBanner}>
          <strong>Пропущено ({rejected.length}):</strong>{' '}
          {rejected
            .slice(0, 12)
            .map((r) => `«${r.raw}» (${formatRejectReason(r.reason)})`)
            .join(', ')}
          {rejected.length > 12 ? ` и ещё ${rejected.length - 12}` : ''}
        </div>
      )}

      <section className={styles.listSection}>
        <div className={styles.filterBar}>
          <div className={styles.filterTabs}>
            <button
              type="button"
              className={`${styles.filterTab} ${filterLen === 'all' ? styles.filterTabActive : ''}`}
              onClick={() => setFilterLen('all')}
            >
              Все ({words.length})
            </button>
            {ALLOWED_WORD_LENGTHS.map((len) => (
              <button
                key={len}
                type="button"
                className={`${styles.filterTab} ${filterLen === len ? styles.filterTabActive : ''}`}
                onClick={() => setFilterLen(len)}
              >
                {len} б. ({counts[len]})
              </button>
            ))}
          </div>

          {words.length > 0 && (
            <button type="button" className={styles.clearBtn} onClick={handleClearAll}>
              Очистить все
            </button>
          )}
        </div>

        {visibleWords.length === 0 ? (
          <div className={styles.emptyWords}>
            {words.length === 0
              ? 'Список пуст — добавьте слова выше или импортируйте .txt / .md файл.'
              : `Нет слов длиной ${filterLen} букв.`}
          </div>
        ) : (
          <div className={styles.chipsWrap}>
            {visibleWords.map((word) => (
              <span key={word} className={styles.chip}>
                <span>{word}</span>
                <button
                  type="button"
                  className={styles.chipRemove}
                  onClick={() => handleRemoveWord(word)}
                  aria-label={`Удалить ${word}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </section>

      <footer className={styles.footer}>
        <span className={styles.footerInfo}>
          {!title.trim()
            ? 'Укажите название словаря'
            : words.length === 0
              ? 'Добавьте хотя бы одно слово (4–8 букв)'
              : `Всего слов: ${words.length}`}
        </span>
        <div className={styles.footerActions}>
          <Button variant="secondary" disabled={!canSave || saving} onClick={handleSaveAndBack}>
            Сохранить
          </Button>
          <Button variant="primary" size="lg" disabled={!canSave || saving} onClick={handleSaveAndPlay}>
            {saving ? 'Сохраняем…' : 'Сохранить и играть'}
          </Button>
        </div>
      </footer>
    </main>
  );
}
