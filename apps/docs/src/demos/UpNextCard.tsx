import React, { useEffect, useState } from 'react';
import { IconFileVideo, UpNextCard } from '@pastel-studio/react';
import { covers } from '@pastel-studio/catalog/fixtures';
import type { ComponentDemo } from './types';

const noop = () => {};
const next = { title: 'High Water', overline: 'Season 1 · Episode 3', image: covers.tidal, onPlay: noop, onCancel: noop };

function Demo() {
  const [left, setLeft] = useState(10);
  useEffect(() => {
    const id = window.setInterval(() => setLeft((s) => (s <= 0 ? 10 : s - 1)), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <UpNextCard {...next} seconds={left} onPlay={() => setLeft(10)} onCancel={() => setLeft(10)} />;
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    'Counting down': <UpNextCard {...next} seconds={6} />,
    Asking: <UpNextCard {...next} question="Are you still watching?" labels={{ playNow: 'Keep watching', cancel: 'Stop' }} />,
    Waiting: <UpNextCard {...next} />,
  },
  variants: {
    'No picture': <UpNextCard {...next} image={undefined} icon={<IconFileVideo size={28} />} seconds={6} />,
  },
  dos: [
    'Put it in the player\'s `corner`, and show it where the credits start, or for the last seconds.',
    'Ask after a few episodes in a row that nobody touched anything.',
  ],
  donts: [
    'Don\'t count while the video is paused.',
  ],
};
