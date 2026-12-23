import React, { useState } from 'react';
import { PicturePicker, type PictureOption } from '@pastel-studio/react';
import { covers } from '@pastel-studio/catalog/fixtures';
import type { ComponentDemo } from './types';

// A title as it is drawn, see-through: content, like a photo would be.
const wordmark = (ink: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 90"><text x="150" y="62" text-anchor="middle" font-family="Georgia, serif" font-size="54" font-style="italic" fill="${ink}">Orchard</text></svg>`
  )}`;

const posters: PictureOption[] = [
  { value: 'now', label: 'The one shown now', image: covers.orchard, badge: 'Now', caption: 'TMDB · English' },
  { value: 'b', label: 'TMDB, no words, 2000 × 3000', image: covers.dune, caption: 'TMDB · No words' },
  { value: 'c', label: 'TMDB, English, 1400 × 2100', image: covers.tidal, caption: 'TMDB · English' },
  { value: 'd', label: 'A frame at 35 %', image: covers.midnight, caption: 'From the video' },
  { value: 'e', label: 'A frame at 50 %', image: covers.neon, caption: 'From the video' },
];
const logos: PictureOption[] = [
  { value: 'light', label: 'A white logo', image: wordmark('#F1F2EC'), on: 'dark', caption: 'TMDB · English' },
  { value: 'dark', label: 'A black logo', image: wordmark('#1A1C17'), on: 'light', caption: 'TMDB · English' },
];
const noop = () => {};
const span = (node: React.ReactNode) => <div className="docs-gallery-span">{node}</div>;

function Demo() {
  const [value, setValue] = useState<string>('now');
  const [added, setAdded] = useState(false);
  const options = added ? [...posters, { value: 'own', label: 'Your own image', image: covers.paper, caption: 'Your image' }] : posters;
  return (
    <div className="docs-gallery-span">
      <PicturePicker
        options={options}
        value={value}
        onChange={setValue}
        ariaLabel="Poster"
        action={added ? undefined : { label: 'Choose an image…', onClick: () => { setAdded(true); setValue('own'); } }}
      />
      <span className="docs-demo-status" role="status">{options.find((o) => o.value === value)?.label}</span>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    Chosen: span(<PicturePicker options={posters.slice(0, 3)} value="b" onChange={noop} ariaLabel="Poster" />),
    'Nothing chosen': span(<PicturePicker options={posters.slice(0, 3)} value={null} onChange={noop} ariaLabel="Poster" />),
    Loading: span(<PicturePicker options={[posters[0], { value: 'l1', label: 'Being fetched' }, { value: 'l2', label: 'Being fetched' }]} value="now" onChange={noop} ariaLabel="Poster" />),
    'No picture': span(<PicturePicker options={[posters[0], { value: 'n', label: 'It could not be fetched', image: null, caption: 'Not available' }]} value="now" onChange={noop} ariaLabel="Poster" />),
    'With badge and caption': span(<PicturePicker options={[posters[0], { ...posters[1], badge: 'Automatic' }]} value="now" onChange={noop} ariaLabel="Poster" />),
  },
  variants: {
    poster: span(<PicturePicker options={posters.slice(0, 4)} value="c" onChange={noop} ariaLabel="Poster" />),
    wide: span(<PicturePicker shape="wide" options={posters.slice(0, 3)} value="b" onChange={noop} ariaLabel="Backdrop" />),
    logo: span(<PicturePicker shape="logo" options={logos} value="light" onChange={noop} ariaLabel="Logo" />),
    square: span(<PicturePicker shape="square" options={posters.slice(0, 4)} value="b" onChange={noop} ariaLabel="Cover" />),
    'With action': span(<PicturePicker shape="wide" options={posters.slice(0, 2)} value="now" onChange={noop} ariaLabel="Backdrop" action={{ label: 'Choose an image…', onClick: noop }} />),
  },
  dos: [
    'Put every source in one grid (the one shown now, the automatic one, the others), and say where each is from in its caption.',
    'Leave `image` out while a picture is being fetched: its tile pulses in place and nothing jumps when it arrives.',
    'Tell a logo\'s surface with `on`, so a white one is not lost on a light theme.',
  ],
  donts: [
    'Don\'t use it to browse a library: a TitleGrid of TitleTiles opens titles; this chooses one picture.',
    'Don\'t make "Choose an image…" an option: an arrow key would open the file dialog. It is the `action`.',
  ],
};
