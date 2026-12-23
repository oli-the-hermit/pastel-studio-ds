import React, { useState } from 'react';
import {
  BrowseLayout, buttonClass, FilterChips, IconChevronDown, IconFolderPlus, FilterToggle, IconButton, IconMusic, ListRow, Menu, SearchField, TitleGrid, TitleTile, Toolbar, ToolbarSpacer,
} from '@pastel-studio/react';
import { covers } from '@pastel-studio/catalog/fixtures';
import type { ComponentDemo } from './types';

const noop = () => {};
type View = 'albums' | 'artists' | 'songs';
const views: { value: View; label: string }[] = [
  { value: 'songs', label: 'Songs' },
  { value: 'albums', label: 'Albums' },
  { value: 'artists', label: 'Artists' },
];
const albums = [
  { id: 'a1', title: 'Polar Nights', subtitle: 'Aurora Collective', image: covers.midnight },
  { id: 'a2', title: 'Orchard', subtitle: 'Velvet Orchard', image: covers.orchard },
  { id: 'a3', title: 'Tidal', subtitle: 'Harbour Moss', image: covers.tidal },
  { id: 'a4', title: 'Paper', subtitle: 'Inkwell', image: covers.paper },
  { id: 'a5', title: 'Neon', subtitle: 'Sodium', image: covers.neon },
  { id: 'a6', title: 'Dune', subtitle: 'Low Sun', image: covers.dune },
];
const sorts = ['Recently added', 'Name', 'Artist', 'Year'];

function Controls({ view, onView, query, onQuery, sort, onSort }: { view: View; onView: (v: View) => void; query: string; onQuery: (q: string) => void; sort: string; onSort: (s: string) => void }) {
  return (
    <Toolbar label="Music">
      <FilterChips ariaLabel="Show" options={views} value={view} onChange={onView} />
      <ToolbarSpacer />
      <Menu
        items={sorts.map((s) => ({ key: s, label: s, onSelect: () => onSort(s) }))}
        align="end"
        ariaLabel="Sort"
        triggerClassName={buttonClass({ size: 'sm' })}
        trigger={<>{sort}<span className="ps-button-trailing"><IconChevronDown size={14} /></span></>}
      />
      <SearchField placeholder="Search music" value={query} onChange={onQuery} />
      <IconButton label="Add a folder" onClick={noop}><IconFolderPlus size={18} /></IconButton>
    </Toolbar>
  );
}

function Covers({ query = '' }: { query?: string }) {
  const shown = albums.filter((a) => a.title.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <TitleGrid aria-label="Albums">
      {shown.map((a) => <TitleTile key={a.id} title={a.title} subtitle={a.subtitle} image={a.image} icon={<IconMusic />} onClick={noop} />)}
    </TitleGrid>
  );
}

function Shelf({ scroll, height, bare }: { scroll?: 'page' | 'inside'; height?: number; bare?: boolean }) {
  const [view, setView] = useState<View>('albums');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(sorts[0]);
  return (
    <div className="docs-gallery-span" style={height ? { height, overflow: 'auto' } : undefined}>
      <BrowseLayout label="Albums" scroll={scroll} bare={bare} toolbar={<Controls view={view} onView={setView} query={query} onQuery={setQuery} sort={sort} onSort={setSort} />}>
        <Covers query={query} />
      </BrowseLayout>
    </div>
  );
}

const Demo = () => <Shelf height={520} />;

export const demo: ComponentDemo = {
  Demo,
  states: {
    Scrolled: <Shelf height={360} />,
  },
  variants: {
    'A shelf': <Shelf />,
    'Scrolls inside': <Shelf scroll="inside" height={360} />,
    'Without cards': <Shelf bare />,
    'Filters beside it': (
      <div className="docs-gallery-span">
        <BrowseLayout
          label="Albums"
          toolbar={<Toolbar label="Albums"><ToolbarSpacer /><SearchField placeholder="Search albums" value="" onChange={noop} /></Toolbar>}
          asideLabel="Filters"
          aside={<div className="docs-demo-row"><FilterToggle label="2020s" pressed onChange={noop} /><FilterToggle label="2010s" pressed={false} onChange={noop} /></div>}
        >
          <Covers />
        </BrowseLayout>
      </div>
    ),
    'A list': (
      <div className="docs-gallery-span">
        <BrowseLayout label="Songs" padding="none" toolbar={<Toolbar label="Songs"><ToolbarSpacer /><SearchField placeholder="Search songs" value="" onChange={noop} /></Toolbar>}>
          {['Polar Nights', 'Orchard', 'Tidal'].map((t) => <ListRow key={t} icon={<IconMusic size={18} />} title={t} description="3:42" onClick={noop} />)}
        </BrowseLayout>
      </div>
    ),
  },
  dos: [
    'Put every control of the page in the toolbar card: the views as chips first, then the tile size, the sort, the search, and the actions last.',
    "Keep the pictures in the content card: a shelf of covers is the page's content, the card only frames it.",
    'Name the content (`label`) after what it shows, "Albums" or "Movies".',
  ],
  donts: [
    "Don't wrap a showcase in it (a hero banner, a title's page, the player): there the pictures are the page and go full bleed.",
    "Don't put a second toolbar inside the content card; a second line of controls belongs in the toolbar card.",
  ],
};
