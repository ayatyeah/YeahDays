/** YeahMusic: песни, музыка для учёбы, подкасты и свои файлы — всё играет один плеер. */
export type TrackKind = "song" | "study" | "episode" | "file";
export interface Track {
  id: string;
  title: string;
  artist: string;
  /** Адрес звука. У своих файлов — пусто: адрес живёт, пока открыта страница (files.ts). */
  src: string;
  cover?: string;
  duration?: number;
  kind: TrackKind;
  /** Откуда играет: адрес страницы сборника. */
  from?: string;
}
export interface Collection {
  id: string;
  title: string;
  subtitle: string;
  cover: string;
  kind: "music" | "podcast" | "story";
  tracks: Track[];
}
export type CollectionCard = Omit<Collection, "tracks"> & { count: number; duration: number };
/** Внешний подкаст из каталога Apple. */
export interface Show { id: number; title: string; author: string; cover: string; episodes: number }
export interface Clip { id: string; title: string; artist: string }
