import { useEffect, useRef, useState } from 'react';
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
  alt?: string;
}

function AutoPlayVideo({
  src,
  poster,
  className,
}: {
  src: string;
  poster: string;
  className: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.muted = true;
    const p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {});
    }
  }, [src]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      className={className}
      autoPlay
      loop
      muted
      playsInline
      disablePictureInPicture
      draggable={false}
    />
  );
}

export function MediaImage({
  item,
  animate,
  badge = false,
  badgeSize = 'sm',
  className = '',
  imgClassName = '',
  draggable,
  alt,
}: MediaImageProps) {
  const isVideo = item.kind === 'video';
  const resolvedAlt = alt !== undefined ? alt : item.name;
  const mediaClass = badge
    ? `${styles.img} ${imgClassName}`.trim()
    : `${imgClassName} ${className}`.trim();

  const mediaEl =
    isVideo && animate ? (
      <AutoPlayVideo src={item.imageUrl} poster={item.posterUrl} className={mediaClass} />
    ) : (
      <img
        src={isVideo ? item.posterUrl : item.imageUrl}
        alt={resolvedAlt}
        className={mediaClass}
        draggable={draggable}
      />
    );

  if (!badge || !isVideo) {
    return mediaEl;
  }

  return (
    <div className={`${styles.wrap} ${className}`.trim()}>
      {mediaEl}
      <span
        className={`${styles.badge} ${badgeSize === 'md' ? styles.badgeMd : styles.badgeSm}`}
      >
        MP4
      </span>
    </div>
  );
}
