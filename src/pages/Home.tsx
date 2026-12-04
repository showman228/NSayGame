import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { GameCard } from '../components/GameCard';
import { IconBracket, IconTier, IconWordle } from '../components/GameIcons';
import { useTemplates } from '../features/templates/useTemplates';
import { ALLOWED_WORD_LENGTHS, countByLength } from '../features/words/parseWords';
import { useWordLists } from '../features/words/useWordLists';
import styles from './Home.module.css';

export function Home() {
  const navigate = useNavigate();
  const { templates, loading: loadingTpl, remove: removeTpl, loadDemo } = useTemplates();
  const {
    wordLists,
    loading: loadingWords,
    remove: removeWords,
    restoreDefault,
  } = useWordLists();

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.gamesGrid}>
          <GameCard
            title="Wordle"
            icon={<IconWordle />}
            onClick={() => navigate('/wordle')}
          />
          <GameCard
            title="Tier list"
            subtitle="w/columns"
            icon={<IconTier />}
            onClick={() => navigate('/pick/tierlist')}
          />
          <GameCard
            title="Bracket"
            icon={<IconBracket />}
            onClick={() => navigate('/pick/bracket')}
          />
        </div>
      </section>

      {/* Photo Templates Section */}
      <section className={styles.templatesSection}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Фото-шаблоны (Tier list и Bracket)</h2>
          <div className={styles.sectionActions}>
            {templates.length === 0 && !loadingTpl && (
              <Button variant="ghost" size="sm" onClick={loadDemo}>
                Загрузить демо
              </Button>
            )}
            <Link to="/create">
              <Button variant="secondary" size="sm">
                + Создать
              </Button>
            </Link>
          </div>
        </div>

        {loadingTpl ? (
          <div className={styles.empty}>Загрузка шаблонов…</div>
        ) : templates.length === 0 ? (
          <div className={styles.empty}>
            <p>Пока нет фото-шаблонов. Загрузите от 8 до 16 фото (чётное число), чтобы начать.</p>
            <Link to="/create">
              <Button variant="primary">Создать первый шаблон</Button>
            </Link>
          </div>
        ) : (
          <div className={styles.templateList}>
            {templates.map((tpl) => (
              <article key={tpl.id} className={styles.tplCard}>
                <div className={styles.tplTop}>
                  <img
                    src={tpl.items[0]?.posterUrl}
                    alt={tpl.title}
                    className={styles.tplThumb}
                  />
                  <div className={styles.tplInfo}>
                    <h3 className={styles.tplTitle}>{tpl.title}</h3>
                    <span className={styles.tplMeta}>
                      {tpl.items.length} фото
                      {tpl.items.some((it) => it.kind === 'video') ? ' · MP4' : ''}
                    </span>
                  </div>
                </div>

                <div className={styles.tplQuickPlayTwo}>
                  <button
                    type="button"
                    className={styles.pillBtn}
                    onClick={() => navigate(`/play/tierlist/${tpl.id}`)}
                  >
                    Tier list
                  </button>
                  <button
                    type="button"
                    className={styles.pillBtn}
                    onClick={() => navigate(`/play/bracket/${tpl.id}`)}
                  >
                    Bracket
                  </button>
                </div>

                <div className={styles.tplFooter}>
                  <Link to={`/edit/${tpl.id}`} className={styles.textLink}>
                    Изменить
                  </Link>
                  <button
                    type="button"
                    className={styles.deleteLink}
                    onClick={() => {
                      if (window.confirm(`Удалить шаблон «${tpl.title}»?`)) {
                        removeTpl(tpl.id);
                      }
                    }}
                  >
                    Удалить
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Word Lists Section */}
      <section className={styles.templatesSection}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Мои словари (Wordle)</h2>
          <div className={styles.sectionActions}>
            {wordLists.length === 0 && !loadingWords && (
              <Button variant="ghost" size="sm" onClick={restoreDefault}>
                Стандартный словарь
              </Button>
            )}
            <Link to="/words/new">
              <Button variant="secondary" size="sm">
                + Создать словарь
              </Button>
            </Link>
          </div>
        </div>

        {loadingWords ? (
          <div className={styles.empty}>Загрузка словарей…</div>
        ) : wordLists.length === 0 ? (
          <div className={styles.empty}>
            <p>Словарей пока нет. Создайте свой список слов от 4 до 8 букв.</p>
            <Link to="/words/new">
              <Button variant="primary">Создать словарь</Button>
            </Link>
          </div>
        ) : (
          <div className={styles.templateList}>
            {wordLists.map((list) => {
              const counts = countByLength(list.words);
              const defaultLen =
                counts[5] > 0
                  ? 5
                  : ALLOWED_WORD_LENGTHS.find((l) => counts[l] > 0) ?? 5;
              return (
                <article key={list.id} className={styles.tplCard}>
                  <div className={styles.tplInfo}>
                    <h3 className={styles.tplTitle}>{list.title}</h3>
                    <span className={styles.tplMeta}>
                      {list.words.length} слов ·{' '}
                      {ALLOWED_WORD_LENGTHS.filter((l) => counts[l] > 0)
                        .map((l) => `${l}б`)
                        .join(', ')}
                    </span>
                  </div>

                  <div className={styles.tplQuickPlayTwo}>
                    <button
                      type="button"
                      className={styles.pillBtn}
                      onClick={() => navigate(`/play/wordle/${list.id}?len=${defaultLen}`)}
                    >
                      Играть ({defaultLen}б)
                    </button>
                    <button
                      type="button"
                      className={styles.pillBtn}
                      onClick={() => navigate(`/words/${list.id}`)}
                    >
                      Редактировать
                    </button>
                  </div>

                  <div className={styles.tplFooter}>
                    <Link to={`/words/${list.id}`} className={styles.textLink}>
                      Экспорт .txt / .md
                    </Link>
                    <button
                      type="button"
                      className={styles.deleteLink}
                      onClick={() => {
                        if (window.confirm(`Удалить словарь «${list.title}»?`)) {
                          removeWords(list.id);
                        }
                      }}
                    >
                      Удалить
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
