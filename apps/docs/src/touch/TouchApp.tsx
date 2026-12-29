import React, { useEffect, useRef, useState } from 'react';
import {
  AlbumPage, AppShell, AppShellPage, buildMediaSettings, Button, FilterChips, HeroBanner, IconBack, IconBookmark, IconButton, IconCheck, IconChevronDown, IconClock,
  IconFileVideo, IconFilm, IconHome, IconInfo, IconLayers, IconListPlay, IconMonitor, IconMusic, IconPlay, IconPlaylistAdd, IconQueue, IconReset, IconSearch, IconSeries,
  IconSettings, IconSkip, IconSort, IconTag, IconUser, IconVideoTall, IconHelp, IconLogOut, IconPalette, ListRow, MediaRow, Menu, MusicPlayer, NavRail, NowPlayingBar,
  PlayerControl, SearchField, SectionBar, speedChoices, TitleGrid, TitleHeader, TitleTile, TopBar, TrackList, useLabels, VideoPlayer, iconButtonClass,
  type Album, type MenuItem, type RepeatMode, type Track,
} from '@pastel-studio/react';
import { SimulatedVideo } from '../sim/SimulatedVideo';
import { useSimulatedPlayback } from '../sim/useSimulatedPlayback';
import { albums, films, otherSeries, series, songs, type Film } from './sample';

type Place = 'music' | 'streaming' | 'library';
type MusicView = 'songs' | 'albums' | 'artists';
type Section = 'home' | 'movies' | 'series' | 'clips' | 'verticals';
/** What is open over a place: an album, a series or a film. */
type Opened = { kind: 'album'; album: Album } | { kind: 'series' } | { kind: 'film'; film: Film };

const noop = () => {};
const PLACES = [
  { key: 'music', label: 'Music', icon: <IconMusic /> },
  { key: 'streaming', label: 'Streaming', icon: <IconMonitor /> },
  { key: 'library', label: 'Library', icon: <IconBookmark /> },
];
const SECTIONS: { key: Section; label: string; icon: React.ReactNode }[] = [
  { key: 'home', label: 'Home', icon: <IconHome /> },
  { key: 'movies', label: 'Movies', icon: <IconFilm /> },
  { key: 'series', label: 'Series', icon: <IconSeries /> },
  { key: 'clips', label: 'Clips', icon: <IconFileVideo /> },
  { key: 'verticals', label: 'Verticals', icon: <IconVideoTall /> },
];
const LIBRARY: { title: string; description: string; icon: React.ReactNode }[] = [
  { title: 'Playlists', description: '4 playlists', icon: <IconListPlay /> },
  { title: 'Watchlists', description: '2 lists', icon: <IconMonitor /> },
  { title: 'Collections', description: '3 collections', icon: <IconLayers /> },
  { title: 'Labels', description: '7 labels', icon: <IconTag /> },
  { title: 'Saved', description: '18 titles, 42 songs', icon: <IconBookmark /> },
  { title: 'History', description: 'What you played lately', icon: <IconClock /> },
];
const queueItems: MenuItem[] = [
  { key: 'next', label: 'Play next', icon: <IconSkip />, onSelect: noop },
  { key: 'queue', label: 'Add to the queue', icon: <IconQueue />, onSelect: noop },
  { key: 'playlist', label: 'Add to a playlist', icon: <IconPlaylistAdd />, onSelect: noop },
];
const accountItems: MenuItem[] = [
  { key: 'profile', label: 'Profile', icon: <IconUser />, onSelect: noop },
  { key: 'appearance', label: 'Appearance', icon: <IconPalette />, onSelect: noop },
  { key: 'settings', label: 'Settings', icon: <IconSettings />, onSelect: noop },
  { key: 'help', label: 'Help', icon: <IconHelp />, onSelect: noop },
  { key: 'switch', label: 'Switch profile', icon: <IconLogOut />, onSelect: noop },
];

/** A phone held upright, or anything wider: a tablet, or a phone on its side. */
function useRoom() {
  const [width, setWidth] = useState(() => window.innerWidth);
  useEffect(() => {
    const read = () => setWidth(window.innerWidth);
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, []);
  return { narrow: width < 600, words: width >= 960 };
}

function Video({ title, overline, onBack }: { title: string; overline: string; onBack: () => void }) {
  const labels = useLabels();
  const media = useSimulatedPlayback({ duration: 2580, start: 900 });
  const [captions, setCaptions] = useState(true);
  return (
    <div className="touch-cover touch-video">
      <VideoPlayer
        fill
        media={media}
        variant="movie"
        controls="overlay"
        overline={overline}
        title={title}
        captions={{ active: captions, onToggle: () => setCaptions((on) => !on), text: 'Nobody has watered these in years.' }}
        settings={buildMediaSettings({ speed: { value: media.rate, options: speedChoices(labels), onChange: media.setRate } }, labels)}
        onNext={noop}
        onBack={onBack}
      >
        <SimulatedVideo time={media.currentTime} />
      </VideoPlayer>
    </div>
  );
}

/** The design of Pastel Media Pro on a phone and a tablet, to be tried: every button does what it says, or nothing. */
export function TouchApp({ start }: { start: string }) {
  const { narrow, words } = useRoom();
  const [place, setPlace] = useState<Place>(start === 'library' ? 'library' : ['streaming', 'series', 'video'].includes(start) ? 'streaming' : 'music');
  const [view, setView] = useState<MusicView>(start === 'songs' ? 'songs' : 'albums');
  const [section, setSection] = useState<Section>('home');
  const [opened, setOpened] = useState<Opened | null>(start === 'album' ? { kind: 'album', album: albums[0] } : start === 'series' || start === 'video' ? { kind: 'series' } : null);
  const [player, setPlayer] = useState(start === 'player');
  const [video, setVideo] = useState<{ title: string; overline: string } | null>(start === 'video' ? { title: 'Rain at Last', overline: 'The Night Gardeners · S1 E4' } : null);
  const [search, setSearch] = useState<string | null>(start === 'search' ? 'or' : null);
  const [sort, setSort] = useState('az');
  const [liked, setLiked] = useState<ReadonlySet<string>>(new Set(['a0-t2']));
  const [saved, setSaved] = useState(true);
  const [watched, setWatched] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [queueOpen, setQueueOpen] = useState(false);
  const [queue, setQueue] = useState<Track[]>(albums[0].tracks);
  const [index, setIndex] = useState(1);
  const upNext = useRef<HTMLDivElement>(null);

  const track = queue[index];
  const step = (by: number) => setIndex((i) => (i + by + queue.length) % queue.length);
  const media = useSimulatedPlayback({ duration: track.duration, start: 64, onEnded: () => step(1) });
  const play = (tracks: Track[], t: Track) => {
    if (t.id === track.id) return media.toggle();
    setQueue(tracks);
    setIndex(tracks.findIndex((x) => x.id === t.id));
    media.play();
  };
  const like = (id: string, on: boolean) => setLiked((now) => { const next = new Set(now); if (on) next.add(id); else next.delete(id); return next; });
  useEffect(() => { if (queueOpen) upNext.current?.scrollIntoView({ block: 'start' }); }, [queueOpen]);

  const matches = (text: string) => !search || text.toLowerCase().includes(search.toLowerCase());
  const shownAlbums = albums.filter((a) => matches(`${a.title} ${a.artist}`)).sort((a, b) => (sort === 'az' ? a.title.localeCompare(b.title) : (b.year ?? 0) - (a.year ?? 0)));

  const account = <Menu ariaLabel="Player 1: profile and settings" items={accountItems} align="end" triggerClassName="touch-avatar" trigger={<span aria-hidden="true">P1</span>} />;
  const title = opened ? (opened.kind === 'album' ? 'Album' : opened.kind === 'series' ? 'Series' : 'Film')
    : place === 'streaming' && section !== 'home' ? SECTIONS.find((s) => s.key === section)!.label : PLACES.find((p) => p.key === place)!.label;

  const topBar = search !== null ? (
    <div className="touch-search">
      <IconButton label="Close the search" surface={0} onClick={() => setSearch(null)}><IconBack /></IconButton>
      <SearchField autoFocus={start !== 'search'} value={search} onChange={setSearch} placeholder={place === 'music' ? 'Search music' : 'Search titles'} />
    </div>
  ) : (
    <TopBar
      start={opened && <IconButton label="Back" surface={0} onClick={() => setOpened(null)}><IconBack /></IconButton>}
      title={title}
      tools={
        <>
          {place === 'music' && !opened && (
            <Menu
              ariaLabel="Sort"
              align="end"
              triggerClassName={iconButtonClass({ surface: 0 })}
              trigger={<IconSort />}
              items={[{ key: 'az', label: 'A–Z' }, { key: 'new', label: 'Newest first' }].map((o) => ({ ...o, radio: true, checked: sort === o.key, onSelect: () => setSort(o.key) }))}
            />
          )}
          {!opened && <IconButton label="Search" surface={0} onClick={() => setSearch('')}><IconSearch /></IconButton>}
          {narrow && account}
        </>
      }
    />
  );

  const albumPage = (a: Album) => (
    <AlbumPage
      className="touch-bare"
      album={a}
      playing={media.playing && queue[0].album === a.title}
      onPlayPause={() => play(a.tracks, queue[0].album === a.title ? track : a.tracks[0])}
      shuffle={shuffle}
      onShuffleChange={setShuffle}
      saved={saved}
      onSavedChange={setSaved}
      actions={queueItems}
      currentId={track.id}
      isPlaying={media.playing}
      playOn="click"
      onPlayTrack={(t) => play(a.tracks, t)}
      onPause={media.pause}
      rowActions={() => queueItems}
    />
  );

  const music = (
    <div className="touch-page">
      <FilterChips
        className="touch-chips"
        size="lg"
        ariaLabel="Show"
        value={view}
        onChange={setView}
        options={[{ value: 'songs', label: 'Songs' }, { value: 'albums', label: 'Albums' }, { value: 'artists', label: 'Artists' }]}
      />
      {view === 'songs' && <TrackList ariaLabel="Songs" header={false} columns={{ cover: true }} tracks={songs.filter((t) => matches(`${t.title} ${t.artist}`)).map((t, i) => ({ ...t, number: i + 1 }))} currentId={track.id} playing={media.playing} playOn="click" onPlay={(t) => play(songs, t)} rowActions={() => queueItems} />}
      {view === 'albums' && (
        <TitleGrid aria-label="Albums">
          {shownAlbums.map((a) => <TitleTile key={a.id} title={a.title} subtitle={a.artist} tag={String(a.year)} image={a.cover} onClick={() => setOpened({ kind: 'album', album: a })} />)}
        </TitleGrid>
      )}
      {view === 'artists' && (
        <TitleGrid aria-label="Artists">
          {shownAlbums.map((a) => <TitleTile key={a.id} shape="round" title={a.artist} subtitle="1 album" image={a.cover} onClick={() => setOpened({ kind: 'album', album: a })} />)}
        </TitleGrid>
      )}
    </div>
  );

  const openFilm = (f: Film) => setOpened({ kind: 'film', film: f });
  const filmTile = (f: Film) => <TitleTile key={f.id} shape="poster" title={f.title} subtitle={String(f.year)} image={f.poster} progress={f.progress} onClick={() => openFilm(f)} />;
  const seriesTile = (s: (typeof otherSeries)[number]) => <TitleTile key={s.id} shape="poster" title={s.title} subtitle={s.line} image={s.poster} onClick={() => setOpened({ kind: 'series' })} />;
  const home = (
    <>
      <HeroBanner
        ariaLabel="Suggested"
        items={films.slice(0, 3).map((f) => ({
          id: f.id, overline: 'New in your library', title: f.title, facts: f.facts, summary: f.summary, image: f.wide,
          actions: (
            <>
              <PlayerControl variant="primary" label={`Play ${f.title}`} onClick={() => setVideo({ title: f.title, overline: 'Film' })}><IconPlay /></PlayerControl>
              <IconButton label={`About ${f.title}`} surface={2} onClick={() => openFilm(f)}><IconInfo /></IconButton>
            </>
          ),
        }))}
      />
      <MediaRow title="Continue watching">
        {films.filter((f) => f.progress).map((f) => <TitleTile key={f.id} shape="wide" title={f.title} subtitle={f.facts[1]} image={f.wide} progress={f.progress} onClick={() => setVideo({ title: f.title, overline: 'Film' })} />)}
      </MediaRow>
      <MediaRow title="Recently added films" seeAllAs="icon" onSeeAll={() => setSection('movies')}>{films.map(filmTile)}</MediaRow>
      <MediaRow title="Recently added series" seeAllAs="icon" onSeeAll={() => setSection('series')}>{otherSeries.map(seriesTile)}</MediaRow>
    </>
  );
  const streaming = (
    <div className="touch-page">
      <SectionBar label="Streaming" items={SECTIONS} iconOnly={!words} activeKey={section} onSelect={(key) => setSection(key as Section)} />
      {section === 'home' && !search ? home : (
        <TitleGrid shape="poster" aria-label={title}>
          {section === 'series' ? otherSeries.filter((s) => matches(s.title)).map(seriesTile) : films.filter((f) => matches(f.title)).map(filmTile)}
        </TitleGrid>
      )}
    </div>
  );

  /** What can be done about a film or a series: marks that say on or off by their fill. */
  const keep = (
    <>
      <IconButton label="Start over" surface={0} onClick={noop}><IconReset /></IconButton>
      <IconButton label={watched ? 'Mark as not watched' : 'Mark as watched'} pressed={watched} surface={0} onClick={() => setWatched((on) => !on)}><IconCheck /></IconButton>
      <IconButton label={saved ? 'Remove from Saved' : 'Save'} pressed={saved} surface={0} onClick={() => setSaved((on) => !on)}><IconBookmark /></IconButton>
      <Menu ariaLabel="More actions" align="end" items={queueItems} />
    </>
  );
  const seriesPage = (
    <div className="touch-page">
      <TitleHeader
        title={series.title}
        facts={series.facts}
        summary={series.summary}
        backdrop={series.wide}
        poster={series.poster}
        actions={
          <>
            <Button variant="primary" icon={<IconPlay size={22} />} className="touch-main-action" onClick={() => setVideo({ title: 'Rain at Last', overline: 'The Night Gardeners · S1 E4' })}>Resume S1 E4</Button>
            <div className="touch-tools">{keep}</div>
          </>
        }
      />
      <FilterChips className="touch-chips" size="lg" ariaLabel="Season" value="Season 1" onChange={noop} options={series.seasons.map((s) => ({ value: s, label: s }))} />
      <div className="touch-list" role="list" aria-label="Episodes">
        {series.episodes.map((e) => (
          <div role="listitem" key={e.number}>
            <ListRow
              icon={<IconFileVideo />}
              picture={e.picture}
              pictureShape="square"
              title={`${e.number}. ${e.title}`}
              description={e.watched ? `${e.length} · Watched` : e.progress ? `${e.length} · 28 min left` : e.length}
              actions={<Menu ariaLabel={`Actions for ${e.title}`} align="end" items={queueItems} />}
              onClick={() => setVideo({ title: e.title, overline: `The Night Gardeners · S1 E${e.number}` })}
            />
          </div>
        ))}
      </div>
    </div>
  );
  const filmPage = (f: Film) => (
    <div className="touch-page">
      <TitleHeader
        title={f.title}
        facts={f.facts}
        summary={f.summary}
        backdrop={f.wide}
        poster={f.poster}
        actions={
          <>
            <Button variant="primary" icon={<IconPlay size={22} />} className="touch-main-action" onClick={() => setVideo({ title: f.title, overline: 'Film' })}>{f.progress ? 'Resume at 41:20' : 'Play'}</Button>
            <div className="touch-tools">{keep}</div>
          </>
        }
      />
    </div>
  );
  const library = (
    <div className="touch-page touch-list" role="list">
      {LIBRARY.map((l) => <div role="listitem" key={l.title}><ListRow icon={l.icon} title={l.title} description={l.description} onClick={noop} /></div>)}
    </div>
  );

  const page = opened?.kind === 'album' ? albumPage(opened.album) : opened?.kind === 'series' ? seriesPage : opened?.kind === 'film' ? filmPage(opened.film)
    : place === 'music' ? music : place === 'streaming' ? streaming : library;

  return (
    <div className="touch-app">
      <AppShell
        compact
        navAt={narrow ? 'bottom' : 'side'}
        nav={
          <NavRail
            label="Main"
            items={PLACES}
            activeKey={place}
            variant={narrow ? 'bar' : 'rail'}
            footer={account}
            onSelect={(key) => { setPlace(key as Place); setOpened(null); setSearch(null); setSection('home'); }}
          />
        }
        topBar={topBar}
        bottomBar={
          <NowPlayingBar
            media={media}
            track={track}
            liked={liked.has(track.id)}
            onLikedChange={(on) => like(track.id, on)}
            onPrevious={() => step(-1)}
            onNext={() => step(1)}
            onExpand={() => setPlayer(true)}
            trackExpands
          />
        }
      >
        <AppShellPage active key={`${place}-${section}-${opened ? opened.kind : ''}`}>{page}</AppShellPage>
      </AppShell>
      {player && (
        <div className="touch-cover">
          <TopBar start={<IconButton label="Close the player" surface={0} onClick={() => setPlayer(false)}><IconChevronDown /></IconButton>} title="Now playing" />
          <div className="touch-player">
            <MusicPlayer
              media={media}
              track={track}
              onPrevious={() => step(-1)}
              onNext={() => step(1)}
              shuffle={shuffle}
              onShuffleChange={setShuffle}
              repeat={repeat}
              onRepeatChange={setRepeat}
              liked={liked.has(track.id)}
              onLikedChange={(on) => like(track.id, on)}
              queueOpen={queueOpen}
              onQueueToggle={() => setQueueOpen((o) => !o)}
              onLyricsToggle={noop}
              soundSettings={[{ key: 'timer', label: 'Sleep timer', icon: <IconClock />, onSelect: noop }]}
              actions={queueItems}
            />
            {queueOpen && (
              <div ref={upNext} className="touch-queue">
                <TrackList ariaLabel="Up next" header={false} columns={{ cover: true }} tracks={queue} currentId={track.id} playing={media.playing} playOn="click" onPlay={(t) => play(queue, t)} rowActions={() => queueItems} />
              </div>
            )}
          </div>
        </div>
      )}
      {video && <Video {...video} onBack={() => setVideo(null)} />}
    </div>
  );
}
