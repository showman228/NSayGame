import type { ReactNode } from 'react';
import styles from './GameCard.module.css';

interface GameCardProps {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  onClick: () => void;
}

export function GameCard({ title, subtitle, icon, onClick }: GameCardProps) {
  return (
    <button type="button" className={styles.card} onClick={onClick}>
      <div className={styles.iconWrap}>{icon}</div>
      <div className={styles.label}>
        <span className={styles.title}>{title}</span>
        {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
      </div>
    </button>
  );
}
