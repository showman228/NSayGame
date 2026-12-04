import { useEffect, useState } from 'react';
import type { ResolvedTemplateItem } from '../types';
import styles from './MediaImage.module.css';

export function useDefaultAnimationEnabled(): boolean {
  const [enabled, setEnabled] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setEnabled(!e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return enabled;
}

interface MediaImageProps {
  item: ResolvedTemplateItem;
  animate: boolean;
  badge?: boolean;
  badgeSize?: 'sm' | 'md';
  className?: string;
  imgClassName?: string;
  draggable?: boolean;
}

export function MediaImage({
  item,
  animate,
  badge = false,
  badgeSize = 'sm',
  className = '',
  imgClassName = '',
  draggable,
}: MediaImageProps) {
  const isGif = item.kind === 'gif';
  const src = isGif && !animate ? item.posterUrl : item.imageUrl;

  if (!badge || !isGif) {
    return (
      <img
        src={src}
        alt={item.name}
        className={`${imgClassName} ${className}`.trim()}
        draggable={draggable}
      />
    );
  }

  return (
    <div className={`${styles.wrap} ${className}`.trim()}>
      <img
        src={src}
        alt={item.name}
        className={`${styles.img} ${imgClassName}`.trim()}
        draggable={draggable}
      />
      <span
        className={`${styles.badge} ${badgeSize === 'md' ? styles.badgeMd : styles.badgeSm}`}
      >
        GIF
      </span>
    </div>
  );
}
