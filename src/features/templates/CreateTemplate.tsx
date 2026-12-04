import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button';
import type { GameId, MediaKind, Template } from '../../types';
import { cleanFileName, MediaUploadError, processUpload } from './imageResize';
import { getTemplate, saveTemplate } from './storage';
import { MAX_PHOTOS, MIN_PHOTOS, validateTemplate } from './validate';
import styles from './CreateTemplate.module.css';

interface DraftItem {
  id: string;
  name: string;
  image: Blob;
  poster?: Blob;
  kind: MediaKind;
  previewUrl: string;
  posterUrl?: string;
}

export function CreateTemplate() {
  const { templateId } = useParams<{ templateId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [items, setItems] = useState<DraftItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    let active = true;
    if (!templateId) return;

    getTemplate(templateId).then((tpl) => {
      if (!active || !tpl) return;
      setTitle(tpl.title);
      const drafts: DraftItem[] = tpl.items.map((it) => {
        const rawKind = it.kind as string | undefined;
        const isVideo = rawKind === 'video' || it.image.type === 'video/mp4';
        const mediaBlob =
          !isVideo && (rawKind === 'gif' || it.image.type === 'image/gif')
            ? (it.poster ?? it.image)
            : it.image;
        const previewUrl = URL.createObjectURL(mediaBlob);
        urlsRef.current.push(previewUrl);
        let posterUrl: string | undefined;
        if (isVideo && it.poster) {
          posterUrl = URL.createObjectURL(it.poster);
          urlsRef.current.push(posterUrl);
        }
        return {
          id: it.id,
          name: it.name,
          image: mediaBlob,
          poster: isVideo ? it.poster : undefined,
          kind: isVideo ? 'video' : 'image',
          previewUrl,
          posterUrl,
        };
      });
      setItems(drafts);
    });

    return () => {
      active = false;
    };
  }, [templateId]);

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const validation = validateTemplate(title, items);

  async function handleFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList).filter(
      (f) =>
        f.type.startsWith('image/') ||
        f.type === 'video/mp4' ||
        /\.(mp4|gif)$/i.test(f.name),
    );
    if (files.length === 0) return;

    const remaining = MAX_PHOTOS - items.length;
    if (remaining <= 0) {
      setNotice(`Достигнут лимит в ${MAX_PHOTOS} элементов.`);
      return;
    }

    const toProcess = files.slice(0, remaining);
    const messages: string[] = [];
    if (files.length > remaining) {
      messages.push(`Добавлено не больше ${remaining} из ${files.length} файлов (максимум ${MAX_PHOTOS}).`);
    }

    setProcessing(true);
    try {
      const added: DraftItem[] = [];
      for (const file of toProcess) {
        try {
          const processed = await processUpload(file, 256);
          const previewUrl = URL.createObjectURL(processed.image);
          urlsRef.current.push(previewUrl);
          let posterUrl: string | undefined;
          if (processed.poster) {
            posterUrl = URL.createObjectURL(processed.poster);
            urlsRef.current.push(posterUrl);
          }
          added.push({
            id: crypto.randomUUID(),
            name: cleanFileName(file.name) || `Элемент ${items.length + added.length + 1}`,
            image: processed.image,
            poster: processed.poster,
            kind: processed.kind,
            previewUrl,
            posterUrl,
          });
        } catch (err) {
          if (err instanceof MediaUploadError) {
            messages.push(err.message);
          } else {
            messages.push(`Не удалось обработать «${file.name}»`);
          }
        }
      }
      if (added.length > 0) {
        setItems((prev) => [...prev, ...added]);
      }
      setNotice(messages.length > 0 ? messages.join(' · ') : null);
    } finally {
      setProcessing(false);
    }
  }

  function handleNameChange(id: string, name: string) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, name } : it)));
  }

  function handleRemove(id: string) {
    setItems((prev) => prev.filter((it) => it.id !== id));
    setNotice(null);
  }

  async function handleSave() {
    if (!validation.valid || saving) return;
    setSaving(true);
    try {
      const id = templateId ?? crypto.randomUUID();
      const template: Template = {
        id,
        title: title.trim(),
        createdAt: Date.now(),
        items: items.map((it) => ({
          id: it.id,
          name: it.name.trim(),
          image: it.image,
          poster: it.poster,
          kind: it.kind,
        })),
      };
      await saveTemplate(template);
      const returnGame = searchParams.get('game') as GameId | null;
      if (returnGame) {
        navigate(`/play/${returnGame}/${id}`);
      } else {
        navigate('/');
      }
    } finally {
      setSaving(false);
    }
  }

  const countStatusClass =
    validation.countOk && validation.evenOk
      ? styles.badgeOk
      : items.length > 0
        ? styles.badgeWarn
        : styles.badgeNeutral;

  return (
    <main className={styles.page}>
      <div className={styles.topRow}>
        <div>
          <h1 className={styles.heading}>
            {templateId ? 'Редактировать шаблон' : 'Новый шаблон'}
          </h1>
          <p className={styles.sub}>
            Загрузите чётное количество фото или MP4 от {MIN_PHOTOS} до {MAX_PHOTOS} (8, 10, 12, 14 или 16) и подпишите каждый.
          </p>
        </div>
        <Button variant="ghost" onClick={() => navigate(-1)}>
          Назад
        </Button>
      </div>

      <section className={styles.metaBar}>
        <label className={styles.titleField}>
          <span className={styles.fieldLabel}>Название шаблона</span>
          <input
            type="text"
            className={styles.titleInput}
            placeholder="Например: Клубы АПЛ 25/26"
            value={title}
            maxLength={48}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <div className={`${styles.countBadge} ${countStatusClass}`}>
          <span className={styles.countNum}>
            {items.length} / {MAX_PHOTOS}
          </span>
          <span className={styles.countHint}>
            {validation.countOk && validation.evenOk
              ? 'Готово ✓'
              : items.length < MIN_PHOTOS
                ? `Ещё минимум ${MIN_PHOTOS - items.length}`
                : !validation.evenOk
                  ? 'Нужно чётное кол-во'
                  : 'Слишком много'}
          </span>
        </div>
      </section>

      <div
        className={`${styles.dropZone} ${dragging ? styles.dropZoneActive : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files) {
            handleFiles(e.dataTransfer.files);
          }
        }}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,video/mp4,.mp4"
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) {
              handleFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
        <div className={styles.dropIcon}>+</div>
        <div className={styles.dropTitle}>
          {processing
            ? 'Обрабатываем файлы…'
            : 'Перетащите фото или MP4 сюда (или нажмите для выбора)'}
        </div>
        <div className={styles.dropSub}>
          PNG, JPG, WebP, <strong>MP4</strong> — видео воспроизводится в Tier list и Bracket (до 20 МБ на MP4)
        </div>
      </div>

      {notice && <div className={styles.notice}>{notice}</div>}

      {items.length > 0 && (
        <section className={styles.grid}>
          {items.map((item, idx) => {
            const nameInvalid = item.name.trim().replace(/\s+/g, '').length < 2;
            return (
              <div key={item.id} className={styles.photoCard}>
                <div className={styles.photoWrap}>
                  {item.kind === 'video' ? (
                    <video
                      src={item.previewUrl}
                      poster={item.posterUrl}
                      className={styles.photoImg}
                      autoPlay
                      loop
                      muted
                      playsInline
                      disablePictureInPicture
                    />
                  ) : (
                    <img src={item.previewUrl} alt={item.name} className={styles.photoImg} />
                  )}
                  <span className={styles.photoIndex}>{idx + 1}</span>
                  {item.kind === 'video' && <span className={styles.videoBadge}>MP4</span>}
                  <button
                    type="button"
                    className={styles.removeBtn}
                    onClick={() => handleRemove(item.id)}
                    aria-label="Удалить элемент"
                    title="Удалить"
                  >
                    ×
                  </button>
                </div>
                <input
                  type="text"
                  className={`${styles.nameInput} ${nameInvalid ? styles.nameInputError : ''}`}
                  value={item.name}
                  maxLength={24}
                  placeholder="Подпись"
                  onChange={(e) => handleNameChange(item.id, e.target.value)}
                />
              </div>
            );
          })}
        </section>
      )}

      <footer className={styles.footer}>
        <div className={styles.errors}>
          {!validation.valid && validation.errors.length > 0 && (
            <span>{validation.errors[0]}</span>
          )}
        </div>
        <div className={styles.footerActions}>
          <Button variant="secondary" onClick={() => navigate('/')}>
            Отмена
          </Button>
          <Button
            variant="primary"
            size="lg"
            disabled={!validation.valid || saving || processing}
            onClick={handleSave}
          >
            {saving ? 'Сохраняем…' : 'Сохранить шаблон'}
          </Button>
        </div>
      </footer>
    </main>
  );
}
