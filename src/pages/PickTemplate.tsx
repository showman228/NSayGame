import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/Button';
import { useTemplates } from '../features/templates/useTemplates';
import type { GameId } from '../types';
import styles from './PickTemplate.module.css';

const GAME_META: Record<'tierlist' | 'bracket', { title: string; desc: string }> = {
  tierlist: {
    title: 'Tier list w/columns',
    desc: 'Выберите шаблон — расставьте фото по тирам S–D и колонкам.',
  },
  bracket: {
    title: 'Bracket',
    desc: 'Выберите шаблон — выбирайте победителей в дуэлях 1 на 1 и дойдите до чемпиона.',
  },
};

export function PickTemplate() {
  const { game } = useParams<{ game: GameId }>();
  const navigate = useNavigate();
  const { templates, loading } = useTemplates();

  if (game === 'wordle') {
    return <Navigate to="/wordle" replace />;
  }

  const gameId: 'tierlist' | 'bracket' = game === 'bracket' ? 'bracket' : 'tierlist';
  const meta = GAME_META[gameId];

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>{meta.title}</h1>
          <p className={styles.desc}>{meta.desc}</p>
        </div>
        <div className={styles.actions}>
          <Link to={`/create?game=${gameId}`}>
            <Button variant="primary">+ Новый шаблон</Button>
          </Link>
          <Button variant="ghost" onClick={() => navigate('/')}>
            Меню
          </Button>
        </div>
      </div>

      {loading ? (
        <div className={styles.empty}>Загрузка шаблонов…</div>
      ) : templates.length === 0 ? (
        <div className={styles.empty}>
          <p>У вас пока нет шаблонов. Создайте первый, чтобы сыграть в {meta.title}.</p>
          <Link to={`/create?game=${gameId}`}>
            <Button variant="primary">Создать шаблон</Button>
          </Link>
        </div>
      ) : (
        <div className={styles.grid}>
          {templates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className={styles.card}
              onClick={() => navigate(`/play/${gameId}/${tpl.id}`)}
            >
              <div className={styles.mosaic}>
                {tpl.items.slice(0, 4).map((item) => (
                  <img
                    key={item.id}
                    src={item.posterUrl}
                    alt={item.name}
                    className={styles.mosaicImg}
                  />
                ))}
              </div>
              <div className={styles.cardBody}>
                <span className={styles.cardTitle}>{tpl.title}</span>
                <span className={styles.cardCount}>
                  {tpl.items.length}
                  {tpl.items.some((it) => it.kind === 'video') ? ' · MP4' : ' фото'}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
