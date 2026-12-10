import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Disc,
  Flame,
  Headphones,
  Mic2,
  Play,
  Radio,
  Search as SearchIcon,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { AdBanner } from '../components/AdBanner.tsx';
import { ArtworkCover } from '../components/ArtworkCover.tsx';
import { SongCard } from '../components/SongCard.tsx';
import { SongRow } from '../components/SongRow.tsx';
import { useApp } from '../context/AppContext.tsx';
import { HERO_BANNER_IMAGE } from '../data/catalog.ts';
import type { AppRoute, Song } from '../types/music.ts';

const PAGE_SIZE = 24;

interface CatalogViewConfig {
  title: string;
  subtitle: string;
  filter: (s: Song) => boolean;
  sort?: (a: Song, b: Song) => number;
}

const VIEW_MAP: Partial<Record<AppRoute, CatalogViewConfig>> = {
  '/explore': {
    title: 'Explore Music',
    subtitle: 'Browse the complete authorized catalog across Assamese, Hindi, English, Bengali, and global traditions.',
    filter: () => true,
  },
  '/trending': {
    title: 'Trending Songs',
    subtitle: 'Most replayed tracks across BLUEMOON MUSIC right now.',
    filter: (s) => s.isTrending,
    sort: (a, b) => b.playCount - a.playCount,
  },
  '/new-releases': {
    title: 'New Releases',
    subtitle: 'Fresh 2026 authorized singles, albums, and studio sessions.',
    filter: (s) => s.releaseDate.startsWith('2026'),
    sort: (a, b) => b.releaseDate.localeCompare(a.releaseDate),
  },
  '/popular': {
    title: 'Popular Songs',
    subtitle: 'All-time listener favorites ranked by total verified plays.',
    filter: () => true,
    sort: (a, b) => b.playCount - a.playCount,
  },
  '/assamese': {
    title: 'Assamese Music',
    subtitle: 'Bihu rhythms, Borgeet heritage, and modern acoustic music from Assam.',
    filter: (s) => s.language.toLowerCase() === 'assamese',
  },
  '/hindi': {
    title: 'Hindi Music',
    subtitle: 'Hindustani ragas, acoustic ballads, and contemporary Hindi indie.',
    filter: (s) => s.language.toLowerCase() === 'hindi',
  },
  '/english': {
    title: 'English Music',
    subtitle: 'Electronic nocturnes, indie folk, and vocal releases.',
    filter: (s) => s.language.toLowerCase() === 'english' && s.category !== 'Podcasts',
  },
  '/bengali': {
    title: 'Bengali Music',
    subtitle: 'Baul folk traditions and contemplative Bengali acoustic tracks.',
    filter: (s) => s.language.toLowerCase() === 'bengali',
  },
  '/other-indian': {
    title: 'Other Indian Languages',
    subtitle: 'Carnatic, Punjabi, Marathi, Bodo, Karbi, and regional open-licensed sound.',
    filter: (s) => s.language.toLowerCase() === 'other indian',
  },
  '/international': {
    title: 'International Music',
    subtitle: 'Kyoto strings, West African kora, Celtic harp, and Nordic ambient.',
    filter: (s) => s.language.toLowerCase() === 'international',
  },
  '/devotional': {
    title: 'Devotional Music',
    subtitle: 'Morning mantras, Borgeet, bhajans, and sacred acoustic reflections.',
    filter: (s) => s.category === 'Devotional' || s.genre.toLowerCase().includes('devotional'),
  },
  '/instrumental': {
    title: 'Instrumental Music',
    subtitle: 'Pure solo sitar, bansuri, piano, violin, and acoustic studies.',
    filter: (s) => s.category === 'Instrumental',
  },
  '/relaxing': {
    title: 'Relaxing Music',
    subtitle: 'Ambient sleep beds, rain textures, and calm lo-fi study streams.',
    filter: (s) => s.category === 'Relaxing',
  },
  '/podcasts': {
    title: 'Podcasts',
    subtitle: 'Original cultural stories, creator interviews, and soundcraft talks.',
    filter: (s) => s.category === 'Podcasts',
  },
  '/radio': {
    title: 'BLUEMOON Radio',
    subtitle: 'Continuous curated stations for folk, midnight raga, and global chill.',
    filter: (s) => s.category === 'Radio',
  },
};

export const DiscoveryPages: React.FC = () => {
  const {
    route,
    navigate,
    songs,
    artists,
    albums,
    genres,
    playlists,
    playSong,
    searchQuery,
    setSearchQuery,
    selectedEntityId,
    setSelectedEntityId,
    currentSong,
    setShareTarget,
  } = useApp();

  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [langFilter, setLangFilter] = useState('All');
  const [genreFilter, setGenreFilter] = useState('All');

  // Reset pagination when route changes
  const config = VIEW_MAP[route];

  const filteredSongs = useMemo(() => {
    if (!config) return [];
    let list = songs.filter(config.filter);
    if (langFilter !== 'All') {
      list = list.filter((s) => s.language.toLowerCase() === langFilter.toLowerCase());
    }
    if (genreFilter !== 'All') {
      list = list.filter((s) => s.genre.toLowerCase() === genreFilter.toLowerCase());
    }
    if (config.sort) {
      list = [...list].sort(config.sort);
    }
    return list;
  }, [config, songs, langFilter, genreFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSongs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedSongs = filteredSongs.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // ================= HOME PAGE =================
  if (route === '/') {
    const featured = songs.filter((s) => s.isFeatured).slice(0, 6);
    const trending = [...songs].filter((s) => s.isTrending).sort((a, b) => b.playCount - a.playCount).slice(0, 8);
    const assamesePicks = songs.filter((s) => s.language === 'Assamese').slice(0, 6);
    const newReleases = songs.filter((s) => s.releaseDate.startsWith('2026')).slice(0, 6);

    return (
      <div className="space-y-10">
        {/* Hero Banner */}
        <section className="relative rounded-3xl overflow-hidden border border-slate-200/80 dark:border-violet-500/20 bg-[#0A0F1F] text-white min-h-[320px] md:min-h-[360px] flex items-end">
          <img
            src={HERO_BANNER_IMAGE}
            alt="BLUEMOON MUSIC midnight studio stage"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060913] via-[#060913]/65 to-transparent" />
          <div className="relative p-6 md:p-10 max-w-3xl">
            <p className="text-xs font-medium text-violet-300 mb-2">
              BLUEMOON CK ENTERPRISES · Hojai, Assam, India
            </p>
            <h1 className="text-3xl md:text-5xl font-bold font-display tracking-tight leading-tight">
              Your Music. Your Mood. Your World.
            </h1>
            <p className="text-sm md:text-base text-slate-200 mt-3 max-w-xl leading-relaxed">
              Stream {songs.length}+ authorized Assamese, Hindi, English, Bengali, devotional, and
              instrumental recordings crafted for calm focus and late-night discovery.
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => featured[0] && playSong(featured[0], featured)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold shadow-lg shadow-violet-900/40 transition-colors whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                Play Featured Mix
              </button>
              <button
                type="button"
                onClick={() => navigate('/explore')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md text-white text-sm font-semibold border border-white/15 transition-colors whitespace-nowrap"
              >
                <Compass className="w-4 h-4" />
                Explore {songs.length} Tracks
              </button>
            </div>
          </div>
        </section>

        <AdBanner placement="homepage" />

        {/* Featured Tracks */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold font-display flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-violet-500" />
                Featured Spotlight
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Handpicked authorized releases across regions
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/explore')}
              className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline whitespace-nowrap"
            >
              View All
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {featured.map((s) => (
              <SongCard key={s.id} song={s} queueContext={featured} />
            ))}
          </div>
        </section>

        {/* Assamese & Regional Spotlight */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold font-display">Assamese & Brahmaputra Echoes</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bihu folk, Borgeet, and contemporary voices from Assam
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/assamese')}
              className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline whitespace-nowrap"
            >
              Explore Assamese
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {assamesePicks.map((s) => (
              <SongCard key={s.id} song={s} queueContext={assamesePicks} />
            ))}
          </div>
        </section>

        {/* Trending Table & Quick Language Browse */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-[#0D1324]/80 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold font-display flex items-center gap-2">
                <Flame className="w-5 h-5 text-violet-500" />
                Trending Charts
              </h2>
              <button
                type="button"
                onClick={() => navigate('/trending')}
                className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
              >
                Full Chart
              </button>
            </div>
            <div className="space-y-1">
              {trending.map((s, idx) => (
                <SongRow key={s.id} song={s} index={idx} queueContext={trending} />
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-[#0D1324]/80 p-5">
              <h3 className="text-base font-bold font-display mb-3">Browse Moods & Languages</h3>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['/assamese', 'Assamese'],
                    ['/hindi', 'Hindi'],
                    ['/english', 'English'],
                    ['/bengali', 'Bengali'],
                    ['/devotional', 'Devotional'],
                    ['/instrumental', 'Instrumental'],
                    ['/relaxing', 'Relaxing'],
                    ['/radio', 'Live Radio'],
                  ] as [AppRoute, string][]
                ).map(([r, label]) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => navigate(r)}
                    className="px-3 py-2.5 rounded-xl text-left text-xs font-semibold border border-slate-200 dark:border-white/10 hover:border-violet-500/40 hover:bg-violet-500/10 transition-colors"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {playlists.filter((p) => p.isPublic).length > 0 && (
              <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-[#0D1324]/80 p-5">
                <h3 className="text-base font-bold font-display mb-3">Community Playlists</h3>
                <div className="space-y-2">
                  {playlists
                    .filter((p) => p.isPublic)
                    .slice(0, 4)
                    .map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => navigate('/playlists', { entityId: pl.id })}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:border-violet-500/40 text-left text-xs"
                      >
                        <span className="font-medium truncate">{pl.title}</span>
                        <span className="font-mono-tabular text-slate-400">{pl.songCount}</span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* New Releases */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold font-display">2026 New Releases</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest verified tracks published to the catalog
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/new-releases')}
              className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline whitespace-nowrap"
            >
              See All
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {newReleases.map((s) => (
              <SongCard key={s.id} song={s} queueContext={newReleases} />
            ))}
          </div>
        </section>
      </div>
    );
  }

  // ================= SEARCH PAGE =================
  if (route === '/search') {
    const q = searchQuery.trim().toLowerCase();
    const matches = songs.filter((s) => {
      if (langFilter !== 'All' && s.language.toLowerCase() !== langFilter.toLowerCase()) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q) ||
        s.album.toLowerCase().includes(q) ||
        s.language.toLowerCase().includes(q) ||
        s.genre.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display">Search Catalog</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Search across <span className="font-mono-tabular">{songs.length}</span> verified songs, artists, albums, and languages.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search songs, Assamese artists, ragas, albums, or ID (e.g. BM_0001)..."
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-[#0D1324] border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-violet-500"
            />
          </div>
          <select
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            aria-label="Filter by language"
            className="px-4 py-3 rounded-xl bg-white dark:bg-[#0D1324] border border-slate-200 dark:border-white/10 text-sm"
          >
            <option value="All">All Languages</option>
            <option value="Assamese">Assamese</option>
            <option value="Hindi">Hindi</option>
            <option value="English">English</option>
            <option value="Bengali">Bengali</option>
            <option value="Other Indian">Other Indian</option>
            <option value="International">International</option>
            <option value="Instrumental">Instrumental</option>
          </select>
        </div>

        <div className="text-xs text-slate-500 dark:text-slate-400">
          Showing <span className="font-mono-tabular">{Math.min(matches.length, 60)}</span> of{' '}
          <span className="font-mono-tabular">{matches.length}</span> matching tracks
        </div>

        {matches.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-10 text-center">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              No tracks matched "{searchQuery}". Try another keyword or language filter.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {matches.slice(0, 60).map((s, idx) => (
              <SongRow key={s.id} song={s} index={idx} queueContext={matches.slice(0, 60)} />
            ))}
          </div>
        )}
      </div>
    );
  }

  // ================= ARTISTS PAGE =================
  if (route === '/artists') {
    const selectedArtist = selectedEntityId
      ? artists.find((a) => a.id === selectedEntityId || a.name === selectedEntityId)
      : null;

    if (selectedArtist) {
      const artistSongs = songs.filter((s) => s.artist === selectedArtist.name);
      return (
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => setSelectedEntityId(null)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Artists
          </button>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6 flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="w-28 h-28 rounded-2xl overflow-hidden shrink-0">
              <ArtworkCover src={selectedArtist.artworkUrl} alt={selectedArtist.name} seed={selectedArtist.id} />
            </div>
            <div className="flex-1">
              <div className="text-xs text-violet-500 font-medium mb-1">
                {selectedArtist.primaryLanguage} · {selectedArtist.verified ? 'Verified Creator' : 'Independent'}
              </div>
              <h1 className="text-2xl md:text-3xl font-bold font-display">{selectedArtist.name}</h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 max-w-2xl">
                {selectedArtist.bio}
              </p>
              <button
                type="button"
                onClick={() => artistSongs[0] && playSong(artistSongs[0], artistSongs)}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
              >
                <Play className="w-4 h-4 fill-current" />
                Play All ({artistSongs.length} tracks)
              </button>
            </div>
          </div>

          <div className="space-y-1">
            {artistSongs.map((s, idx) => (
              <SongRow key={s.id} song={s} index={idx} queueContext={artistSongs} />
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display">Artists</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            <span className="font-mono-tabular">{artists.length}</span> independent and heritage creators on BLUEMOON MUSIC
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {artists.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setSelectedEntityId(a.id)}
              className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0D1324] p-4 text-left hover:border-violet-500/40 transition-colors"
            >
              <div className="aspect-square rounded-full overflow-hidden mb-3 bg-slate-900">
                <ArtworkCover src={a.artworkUrl} alt={a.name} seed={a.id} />
              </div>
              <div className="text-sm font-semibold truncate flex items-center gap-1.5">
                <span className="truncate">{a.name}</span>
                {a.verified && <UserCheck className="w-3.5 h-3.5 text-violet-500 shrink-0" />}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {a.primaryLanguage}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ================= ALBUMS PAGE =================
  if (route === '/albums') {
    const selectedAlbum = selectedEntityId
      ? albums.find((a) => a.id === selectedEntityId || a.title === selectedEntityId)
      : null;

    if (selectedAlbum) {
      const albumSongs = songs.filter(
        (s) => s.album === selectedAlbum.title && s.artist === selectedAlbum.artist,
      );
      return (
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => setSelectedEntityId(null)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Albums
          </button>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6 flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="w-32 h-32 rounded-2xl overflow-hidden shrink-0">
              <ArtworkCover src={selectedAlbum.artworkUrl} alt={selectedAlbum.title} seed={selectedAlbum.id} />
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {selectedAlbum.language} · {selectedAlbum.genre} · {selectedAlbum.releaseDate}
              </div>
              <h1 className="text-2xl md:text-3xl font-bold font-display mt-1">{selectedAlbum.title}</h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{selectedAlbum.artist}</p>
              <div className="flex items-center gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => albumSongs[0] && playSong(albumSongs[0], albumSongs)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Play Album
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setShareTarget({
                      kind: 'album',
                      id: selectedAlbum.id,
                      title: selectedAlbum.title,
                      subtitle: selectedAlbum.artist,
                    })
                  }
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold"
                >
                  Share Album
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            {albumSongs.map((s, idx) => (
              <SongRow key={s.id} song={s} index={idx} queueContext={albumSongs} />
            ))}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display">Albums</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            <span className="font-mono-tabular">{albums.length}</span> curated releases across languages and genres
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {albums.map((alb) => (
            <button
              key={alb.id}
              type="button"
              onClick={() => setSelectedEntityId(alb.id)}
              className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0D1324] p-3.5 text-left hover:border-violet-500/40 transition-colors"
            >
              <div className="aspect-square rounded-xl overflow-hidden mb-3 bg-slate-900">
                <ArtworkCover src={alb.artworkUrl} alt={alb.title} seed={alb.id} />
              </div>
              <div className="text-sm font-semibold truncate">{alb.title}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {alb.artist}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 truncate">
                {alb.language} · {alb.releaseDate.slice(0, 4)}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ================= GENRES PAGE =================
  if (route === '/genres') {
    const activeGenre = selectedEntityId || genres[0]?.name || 'Folk & Bihu';
    const genreSongs = songs.filter((s) => s.genre.toLowerCase() === activeGenre.toLowerCase());
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display">Genres</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Select a genre to stream matching tracks
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {genres
            .filter((g) => g.isActive)
            .map((g) => {
              const selected = activeGenre.toLowerCase() === g.name.toLowerCase();
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedEntityId(g.name)}
                  className={`p-4 rounded-2xl border text-left transition-colors ${
                    selected
                      ? 'bg-violet-600 text-white border-violet-500'
                      : 'bg-white dark:bg-[#0D1324] border-slate-200 dark:border-white/10 hover:border-violet-500/40'
                  }`}
                >
                  <div className="text-sm font-semibold">{g.name}</div>
                  <div className={`text-xs mt-1 line-clamp-2 ${selected ? 'text-violet-100' : 'text-slate-500 dark:text-slate-400'}`}>
                    {g.description}
                  </div>
                </button>
              );
            })}
        </div>

        <div className="space-y-1">
          {genreSongs.slice(0, 36).map((s, idx) => (
            <SongRow key={s.id} song={s} index={idx} queueContext={genreSongs.slice(0, 36)} />
          ))}
        </div>
      </div>
    );
  }

  // ================= LYRICS PAGE =================
  if (route === '/lyrics') {
    const lyricalSongs = songs.filter((s) => s.lyrics && s.lyrics.trim().length > 0);
    const activeTrack =
      (currentSong && currentSong.lyrics ? currentSong : lyricalSongs[0]) || currentSong;

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display flex items-center gap-2">
            <Mic2 className="w-6 h-6 text-violet-500" />
            Authorized Lyrics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Displaying verified lyrics for original and Creative Commons vocal releases.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6">
            {activeTrack ? (
              <>
                <div className="flex items-center gap-4 mb-5 pb-4 border-b border-slate-200 dark:border-white/10">
                  <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                    <ArtworkCover src={activeTrack.artworkUrl} alt={activeTrack.title} seed={activeTrack.id} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-bold font-display truncate">{activeTrack.title}</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {activeTrack.artist} · {activeTrack.language} · {activeTrack.copyrightOwner}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => playSong(activeTrack, lyricalSongs.slice(0, 30))}
                    className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shrink-0"
                  >
                    Play Track
                  </button>
                </div>
                {activeTrack.lyrics ? (
                  <pre className="whitespace-pre-wrap font-sans text-base leading-8 text-slate-700 dark:text-slate-200">
                    {activeTrack.lyrics}
                  </pre>
                ) : (
                  <p className="text-sm text-slate-500">
                    No lyrics published for this instrumental track. Select a vocal track from the right panel.
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-slate-500">Select a song to view lyrics.</p>
            )}
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5">
            <h3 className="text-sm font-bold font-display mb-3">
              Tracks with Authorized Lyrics ({lyricalSongs.length})
            </h3>
            <div className="space-y-1 max-h-[460px] overflow-y-auto">
              {lyricalSongs.slice(0, 40).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => playSong(s, lyricalSongs.slice(0, 40))}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs ${
                    activeTrack?.id === s.id
                      ? 'bg-violet-500/15 text-violet-600 dark:text-violet-300 font-semibold'
                      : 'hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  <span className="truncate">{s.title} — {s.artist}</span>
                  <span className="text-slate-400 shrink-0 ml-2">{s.language}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ================= CATALOG DISCOVERY & CATEGORY PAGES =================
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-violet-500 text-xs font-medium mb-1">
            {route === '/radio' ? (
              <Radio className="w-4 h-4" />
            ) : route === '/podcasts' ? (
              <Headphones className="w-4 h-4" />
            ) : (
              <Disc className="w-4 h-4" />
            )}
            <span>
              <span className="font-mono-tabular">{filteredSongs.length}</span> Authorized Tracks
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold font-display">
            {config?.title || 'Music Catalog'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {config?.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {route === '/explore' && (
            <>
              <select
                value={langFilter}
                onChange={(e) => { setLangFilter(e.target.value); setPage(1); }}
                aria-label="Filter language"
                className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-[#0D1324] border border-slate-200 dark:border-white/10"
              >
                <option value="All">All Languages</option>
                <option value="Assamese">Assamese</option>
                <option value="Hindi">Hindi</option>
                <option value="English">English</option>
                <option value="Bengali">Bengali</option>
                <option value="Other Indian">Other Indian</option>
                <option value="International">International</option>
                <option value="Instrumental">Instrumental</option>
              </select>
              <select
                value={genreFilter}
                onChange={(e) => { setGenreFilter(e.target.value); setPage(1); }}
                aria-label="Filter genre"
                className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-[#0D1324] border border-slate-200 dark:border-white/10"
              >
                <option value="All">All Genres</option>
                {genres.map((g) => (
                  <option key={g.id} value={g.name}>{g.name}</option>
                ))}
              </select>
            </>
          )}

          <div className="flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-[#0D1324] border border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1 rounded-lg text-xs font-medium ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-[#1B2440] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1 rounded-lg text-xs font-medium ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-[#1B2440] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              List
            </button>
          </div>

          {filteredSongs.length > 0 && (
            <button
              type="button"
              onClick={() => playSong(filteredSongs[0], filteredSongs.slice(0, 50))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Play All
            </button>
          )}
        </div>
      </div>

      {paginatedSongs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-10 text-center">
          <p className="text-sm text-slate-500">No tracks match the current filters.</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {paginatedSongs.map((s) => (
            <SongCard key={s.id} song={s} queueContext={paginatedSongs} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-[#0D1324]/80 p-3 space-y-1">
          {paginatedSongs.map((s, idx) => (
            <SongRow
              key={s.id}
              song={s}
              index={(safePage - 1) * PAGE_SIZE + idx}
              queueContext={paginatedSongs}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-white/10">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Page <span className="font-mono-tabular">{safePage}</span> of{' '}
            <span className="font-mono-tabular">{totalPages}</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => { setPage((p) => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => { setPage((p) => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium disabled:opacity-40"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
