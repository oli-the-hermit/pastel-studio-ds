import React, { useState } from 'react';
import { FilterChips, IconBack, IconMore, IconForward, IconInfo, IconPlay, IconSearch, IconSort, IconHome, IconQueue, IconReset } from '@pastel-studio/react';
import { Code, Page, Section } from '../../blocks/Page';
import { Example } from '../../blocks/Example';

const SCREENS = [
  { value: 'music', label: 'Music' }, { value: 'album', label: 'Album' }, { value: 'player', label: 'Player' }, { value: 'streaming', label: 'Streaming' },
  { value: 'series', label: 'Series' }, { value: 'video', label: 'Video' }, { value: 'library', label: 'Library' },
];
const FRAMES = [
  { name: 'Phone', width: 384, height: 780 },
  { name: 'Phone on its side', width: 780, height: 384 },
  { name: 'Tablet', width: 800, height: 1220 },
];

const ICONS: Array<{ icon: React.ReactNode; what: string; why: string }> = [
  { icon: <IconBack size={24} />, what: 'Back', why: 'Always at the same corner, on every phone.' },
  { icon: <IconSearch size={24} />, what: 'Search', why: 'The magnifier needs no word.' },
  { icon: <IconSort size={24} />, what: 'Sort', why: 'Its menu opens with the words.' },
  { icon: <IconPlay size={24} />, what: 'Play', why: 'The largest and only filled button of a screen.' },
  { icon: <IconInfo size={24} />, what: 'Details', why: 'Beside Play on a banner.' },
  { icon: <IconForward size={24} />, what: 'See all', why: 'At the end of its row\'s heading.' },
  { icon: <IconReset size={24} />, what: 'Start over, Watched, Save', why: 'Under Resume, which keeps its words.' },
  { icon: <IconQueue size={24} />, what: 'Queue, Lyrics, Shuffle, Repeat', why: 'In the player, where music apps have them.' },
  { icon: <IconHome size={24} />, what: 'The parts of Streaming', why: 'Phones only; the page\'s title names the open one.' },
  { icon: <IconMore size={24} />, what: 'More', why: 'Holds what a row has no room for.' },
];
const WORDS = [
  { what: 'Music, Streaming, Library', why: 'The bottom bar: a finger has no tooltip, so each icon stands over its word.' },
  { what: 'Songs, Albums, Artists', why: 'Three icons of music would look alike.' },
  { what: 'Resume S1 E4', why: 'The words say which episode.' },
  { what: 'Season 1, Season 2', why: 'A number needs its word.' },
  { what: 'The rows of a menu and of Library', why: 'There is room, and each is read once.' },
];

export function Touch() {
  const [screen, setScreen] = useState('music');
  return (
    <Page
      overline="Foundations"
      title="Phone and tablet"
      lead="Touch mode draws the same components for a finger. No button is under 64px on any side, which is at least 10mm on the phones it was made for."
    >
      <Section title="Turning it on" description={<>Set <Code>data-ps-mode="touch"</Code> on the document's root. Every size comes from tokens, so a screen at a desk keeps its own. <Code>--ps-touch-min</Code> is the 64px, and <Code>--ps-touch-icon</Code> the icon inside.</>}>
        <Example>
          <div className="docs-touch-size"><span className="docs-touch-box">64px</span><p>On a phone, hold a ruler to this square: it should be 10mm or more. A CSS pixel is not the same length on every device; 64 of them make 10mm up to 162 pixels to the inch.</p></div>
        </Example>
      </Section>

      <Section title="The screens" description="Each frame works: tap a tile, open the player, go back.">
        <FilterChips ariaLabel="Screen" options={SCREENS} value={screen} onChange={setScreen} />
        <div className="docs-touch-frames">
          {FRAMES.map((f) => (
            <figure key={f.name} className="docs-touch-frame">
              <iframe key={screen} title={`${f.name}: ${screen}`} src={`${import.meta.env.BASE_URL}touch.html#${screen}`} width={f.width} height={f.height} loading="lazy" />
              <figcaption>{f.name}, {f.width} × {f.height}</figcaption>
            </figure>
          ))}
        </div>
      </Section>

      <Section title="An icon alone" description="Labels that went. Each button keeps its name for a screen reader.">
        <div className="docs-table-wrap">
          <table className="docs-table">
            <thead><tr><th scope="col">Icon</th><th scope="col">Says</th><th scope="col">Why it is enough</th></tr></thead>
            <tbody>{ICONS.map((r) => <tr key={r.what}><td>{r.icon}</td><th scope="row">{r.what}</th><td>{r.why}</td></tr>)}</tbody>
          </table>
        </div>
      </Section>

      <Section title="Words that stay" description="Where an icon alone would be a guess.">
        <div className="docs-table-wrap">
          <table className="docs-table">
            <thead><tr><th scope="col">Words</th><th scope="col">Why</th></tr></thead>
            <tbody>{WORDS.map((r) => <tr key={r.what}><th scope="row">{r.what}</th><td>{r.why}</td></tr>)}</tbody>
          </table>
        </div>
      </Section>

      <Section title="What moved">
        <ul className="docs-list">
          <li>Appearance, settings, help and switching profile are behind the avatar, in a panel on the page's three columns.</li>
          <li>On a phone a track's heart is in the player, and its length shows there too.</li>
          <li>The bar of what plays keeps the track, play and next. Its cover and title open the player, which has the rest.</li>
          <li>Volume is left to the device's own keys.</li>
        </ul>
      </Section>
    </Page>
  );
}
