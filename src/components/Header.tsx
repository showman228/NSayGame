import { Link } from 'react-router-dom';
import { Button } from './Button';
import styles from './Header.module.css';

interface HeaderProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export function Header({ theme, onToggleTheme }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to="/" className={styles.brand}>
          <span className={styles.logoDot} />
          <span>NsayGame</span>
        </Link>

        <div className={styles.actions}>
          <Link to="/words/new">
            <Button variant="secondary" size="sm">
              + Словарь
            </Button>
          </Link>
          <Link to="/create">
            <Button variant="secondary" size="sm">
              + Шаблон
            </Button>
          </Link>
          <button
            type="button"
            className={styles.themeBtn}
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            aria-label="Переключить тему"
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </div>
      </div>
    </header>
  );
}
