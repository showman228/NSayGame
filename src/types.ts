export type GameId = 'wordle' | 'tierlist' | 'bracket';

export type MediaKind = 'image' | 'video';

export interface TemplateItem {
  id: string;
  name: string;
  image: Blob;
  poster?: Blob;
  kind?: MediaKind;
}

export interface Template {
  id: string;
  title: string;
  createdAt: number;
  items: TemplateItem[];
}

export interface ResolvedTemplateItem {
  id: string;
  name: string;
  imageUrl: string;
  posterUrl: string;
  kind: MediaKind;
}

export interface ResolvedTemplate {
  id: string;
  title: string;
  createdAt: number;
  items: ResolvedTemplateItem[];
}

export interface WordList {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  words: string[];
}

