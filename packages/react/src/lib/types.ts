/** A track, as the music components read it. */
export interface Track {
  id: string;
  title: string;
  artist: string;
  album?: string;
  /** Seconds. */
  duration: number;
  /** An image URL for its cover. */
  cover?: string;
  year?: number;
  explicit?: boolean;
  /** Its number on its album (on its disc, for an album of several). */
  number?: number;
  /** The disc it is on, counted from 1, for an album of several. */
  disc?: number;
  /** When it was added to a playlist (ISO date). */
  addedAt?: string;
  /** Why it can't be played, in a few words: "Can't find this file". Lists dim it and say why. */
  unavailable?: string;
}

/** An album, EP, single or playlist. */
export interface Album {
  id: string;
  title: string;
  artist: string;
  kind: 'Album' | 'EP' | 'Single' | 'Playlist' | 'Compilation';
  year?: number;
  cover?: string;
  /** Covers to show as a mosaic when there is no `cover`: a playlist's first albums. */
  covers?: string[];
  tracks: Track[];
  /** Discs with a name of their own, by number: a set's "Paris 1937". */
  discNames?: Readonly<Record<number, string>>;
  description?: string;
  label?: string;
  releaseDate?: string;
  copyright?: string;
}
