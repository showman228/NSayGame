import type { Template } from '../../types';

interface ClubSeed {
  name: string;
  abbr: string;
  bg: string;
  accent: string;
}

const DEMO_CLUBS: ClubSeed[] = [
  { name: 'Арсенал', abbr: 'ARS', bg: '#EF0107', accent: '#FFFFFF' },
  { name: 'Челси', abbr: 'CHE', bg: '#034694', accent: '#DBA111' },
  { name: 'Ливерпуль', abbr: 'LIV', bg: '#C8102E', accent: '#00B2A9' },
  { name: 'Сити', abbr: 'MCI', bg: '#6CABDD', accent: '#1C2C5B' },
  { name: 'Юнайтед', abbr: 'MUN', bg: '#DA291C', accent: '#FBE122' },
  { name: 'Тоттенхэм', abbr: 'TOT', bg: '#132257', accent: '#FFFFFF' },
  { name: 'Ньюкасл', abbr: 'NEW', bg: '#241F20', accent: '#FFFFFF' },
  { name: 'Астон Вилла', abbr: 'AVL', bg: '#670E36', accent: '#95BFE5' },
];

function createBadgeSvgBlob(club: ClubSeed): Blob {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${club.bg}"/>
      <stop offset="100%" stop-color="#111113"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" rx="28" fill="url(#g)"/>
  <path d="M128 32 L206 62 V134 C206 184 168 214 128 228 C88 214 50 184 50 134 V62 Z" fill="${club.bg}" stroke="${club.accent}" stroke-width="8"/>
  <text x="128" y="142" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="44" fill="${club.accent}" letter-spacing="2">${club.abbr}</text>
</svg>`;
  return new Blob([svg], { type: 'image/svg+xml' });
}

export function buildDemoTemplate(): Template {
  return {
    id: 'demo-pl-25-26',
    title: 'АПЛ 25/26 (демо)',
    createdAt: Date.now(),
    items: DEMO_CLUBS.map((club, idx) => ({
      id: `demo-club-${idx + 1}`,
      name: club.name,
      image: createBadgeSvgBlob(club),
    })),
  };
}
