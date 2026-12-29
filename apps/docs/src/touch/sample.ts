import type { Album, Track } from '@pastel-studio/react';
import { album as midnight, covers, playlist } from '@pastel-studio/catalog/fixtures';

// Invented titles and drawn pictures, as in the rest of the documentation.

/** A drawn picture. Raw colors are content here, like a photo's. */
const picture = (w: number, h: number, bg: string, body: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${bg}"/>${body}</svg>`)}`;

const drawings: ((w: number, h: number) => string)[] = [
  (w, h) => picture(w, h, '#1F4E5F', `<path d="M${w / 2} ${h * 0.18} L${w * 0.86} ${h * 0.84} H${w * 0.14} Z" fill="#F2C879"/><circle cx="${w / 2}" cy="${h * 0.62}" r="${h * 0.06}" fill="#1F4E5F"/>`),
  (w, h) => picture(w, h, '#5C2A52', [0.3, 0.2, 0.1].map((r) => `<circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) * r * 1.3}" fill="none" stroke="#F29B8A" stroke-width="8"/>`).join('')),
  (w, h) => picture(w, h, '#2F4A33', [0.34, 0.6, 0.46, 0.7, 0.28].map((t, i) => `<rect x="${w * (0.14 + i * 0.155)}" y="${h * (0.86 - t)}" width="${w * 0.1}" height="${h * t}" rx="${w * 0.05}" fill="#D9E27A"/>`).join('')),
  (w, h) => picture(w, h, '#1E1B4B', `<circle cx="${w * 0.7}" cy="${h * 0.28}" r="${Math.min(w, h) * 0.13}" fill="#FF79C6"/><path d="M0 ${h * 0.72} L${w * 0.36} ${h * 0.54} L${w * 0.66} ${h * 0.76} L${w} ${h * 0.58} V${h} H0 Z" fill="#FF79C6"/>`),
  (w, h) => picture(w, h, '#6B4E2A', `<circle cx="${w * 0.36}" cy="${h * 0.44}" r="${Math.min(w, h) * 0.24}" fill="#F3E3C2"/><path d="M0 ${h * 0.78} Q${w / 2} ${h * 0.6} ${w} ${h * 0.8} V${h} H0 Z" fill="#33241A"/>`),
];
const poster = (i: number) => drawings[i % drawings.length](200, 300);
const wide = (i: number) => drawings[i % drawings.length](320, 180);

export interface Film { id: string; title: string; year: number; facts: string[]; summary: string; poster: string; wide: string; progress?: number }
const film = (i: number, title: string, year: number, length: string, genre: string, summary: string, progress?: number): Film =>
  ({ id: `f${i}`, title, year, facts: [String(year), length, genre], summary, poster: poster(i), wide: wide(i), progress });

export const films: Film[] = [
  film(0, 'The Cartographer\'s Daughter', 2017, '1 h 48 min', 'Drama', 'A mapmaker\'s daughter follows an unfinished chart to a town that no survey records.'),
  film(1, 'Midnight at the Salt Office', 2020, '1 h 32 min', 'Mystery', 'One night, one ledger, and a figure that will not add up.', 0.45),
  film(2, 'Paper Satellites', 2022, '1 h 41 min', 'Science fiction', 'Two brothers build a radio and hear an answer.'),
  film(3, 'A Very Small Parade', 2015, '1 h 24 min', 'Comedy', 'A village of nine people insists on its yearly parade.', 0.7),
  film(4, 'The Long Harbour', 2019, '2 h 5 min', 'Drama', 'A ferry pilot takes the same crossing for the last time.'),
];

export interface Episode { number: number; title: string; length: string; summary: string; picture: string; watched?: boolean; progress?: number }
export const series = {
  title: 'The Night Gardeners',
  facts: ['2021', '2 seasons', 'Drama'],
  summary: 'After dark, a small crew looks after the city\'s forgotten gardens, and what is buried in them.',
  poster: poster(2),
  wide: wide(2),
  seasons: ['Season 1', 'Season 2'],
  episodes: ['First Frost', 'The Glasshouse', 'Root and Branch', 'Rain at Last', 'A Key Under Moss', 'Harvest'].map((title, i): Episode => ({
    number: i + 1, title, length: `${42 + i} min`, summary: 'What happens in it, in a line.', picture: wide(i), watched: i < 3, progress: i === 3 ? 0.35 : undefined,
  })),
};
export const otherSeries = [
  { id: 's0', title: series.title, line: '12 episodes', poster: series.poster },
  { id: 's1', title: 'Station Nine Kitchen', line: '5 episodes', poster: poster(1) },
  { id: 's2', title: 'Low Water', line: '8 episodes', poster: poster(4) },
];

const names: [string, string, number, string][] = [
  ['Midnight Static', 'Glass Harbor', 2026, covers.midnight],
  ['Orchard', 'Velvet Orchard', 2021, covers.orchard],
  ['Tidal', 'Harbour Moss', 2024, covers.tidal],
  ['Paper', 'Inkwell', 2018, covers.paper],
  ['Neon', 'Sodium', 2023, covers.neon],
  ['Sandline', 'Low Sun', 2016, covers.dune],
];
export const albums: Album[] = names.map(([title, artist, year, cover], i) => ({
  ...midnight, id: `a${i}`, title, artist, year, cover,
  tracks: midnight.tracks.map((t): Track => ({ ...t, id: `a${i}-${t.id}`, artist, album: title, cover, year })),
}));
export const songs: Track[] = [...albums.flatMap((a) => a.tracks.slice(0, 2)), ...playlist];
