import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  CORE_CATALOG,
  DEFAULT_GENRES,
  DEFAULT_LANGUAGES,
  deriveAlbumsFromSongs,
  deriveArtistsFromSongs,
} from '../data/catalog.ts';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  testFirestoreConnection,
} from '../lib/firebase.ts';
import {
  authorizeDownload,
  createPlaylist,
  fetchActiveAds,
  fetchCloudAlbums,
  fetchCloudArtists,
  fetchCloudSongs,
  fetchDownloads,
  fetchFavorites,
  fetchHistory,
  fetchNotifications,
  fetchPlaylists,
  fetchSiteSettings,
  fetchTaxonomies,
  recordDailyAnalyticsEvent,
  recordListeningHistory,
  removeDownloadRecord,
  syncUserAccount,
  toggleFavoriteSong,
} from '../lib/firestoreService.ts';
import { resolvePlayableAudioUrl } from '../lib/audioEngine.ts';
import type {
  AdvertisementSlot,
  Album,
  AppRoute,
  Artist,
  DownloadRecord,
  HistoryItem,
  NotificationItem,
  Playlist,
  RepeatMode,
  SiteSettings,
  Song,
  TaxonomyItem,
  UserAccount,
} from '../types/music.ts';

interface ToastState {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface PersistedPlayerState {
  songId: string;
  currentTime: number;
  volume: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
}

const DEFAULT_SETTINGS: SiteSettings = {
  siteTitle: 'BLUEMOON MUSIC',
  tagline: 'Your Music. Your Mood. Your World.',
  contactEmail: 'blumoonckenterprises@gmail.com',
  location: 'Hojai, Assam, India',
  defaultTheme: 'dark',
  adsenseClientId: '',
  adsEnabled: true,
  footerCopyright: 'Copyright © 2026 BLUEMOON MUSIC. All Rights Reserved.',
  instagramUrl: 'https://instagram.com',
  youtubeUrl: 'https://youtube.com',
  xUrl: 'https://x.com',
};

const ALL_ROUTES = new Set<AppRoute>([
  '/',
  '/explore',
  '/trending',
  '/new-releases',
  '/popular',
  '/assamese',
  '/hindi',
  '/english',
  '/bengali',
  '/other-indian',
  '/international',
  '/artists',
  '/albums',
  '/genres',
  '/devotional',
  '/instrumental',
  '/relaxing',
  '/podcasts',
  '/radio',
  '/search',
  '/library',
  '/playlists',
  '/favorites',
  '/recent',
  '/downloads',
  '/lyrics',
  '/profile',
  '/notifications',
  '/plans',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
  '/copyright',
  '/help',
  '/feedback',
  '/admin',
]);

function normalizePathname(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return ALL_ROUTES.has(clean as AppRoute) ? (clean as AppRoute) : '/';
}

interface AppContextValue {
  route: AppRoute;
  navigate: (nextRoute: AppRoute, opts?: { search?: string; entityId?: string | null }) => void;
  selectedEntityId: string | null;
  setSelectedEntityId: (id: string | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  theme: 'dark' | 'light';
  toggleTheme: () => void;

  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  userProfile: UserAccount | null;
  isAdmin: boolean;
  isPremiumUser: boolean;
  needsEmailVerification: boolean;
  refreshUserProfile: () => Promise<void>;

  songs: Song[];
  allSongsAdmin: Song[];
  artists: Artist[];
  albums: Album[];
  genres: TaxonomyItem[];
  languages: TaxonomyItem[];
  playlists: Playlist[];
  favoriteIds: Set<string>;
  history: HistoryItem[];
  downloads: DownloadRecord[];
  notifications: NotificationItem[];
  advertisements: AdvertisementSlot[];
  siteSettings: SiteSettings;
  reloadCatalogData: () => Promise<void>;

  // Audio player
  currentSong: Song | null;
  queue: Song[];
  isPlaying: boolean;
  isBuffering: boolean;
  audioError: string | null;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  sleepTimerMinutesLeft: number | null;
  isFullscreenPlayerOpen: boolean;
  setIsFullscreenPlayerOpen: (open: boolean) => void;
  isQueueOpen: boolean;
  setIsQueueOpen: (open: boolean) => void;
  playSong: (song: Song, queueList?: Song[]) => void;
  togglePlay: () => void;
  playNext: () => void;
  playPrevious: () => void;
  seekTo: (seconds: number) => void;
  setVolumeLevel: (val: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (song: Song) => void;
  removeFromQueue: (songId: string) => void;
  setSleepTimer: (minutes: number | null) => void;

  // User Actions
  toggleFavorite: (song: Song) => Promise<void>;
  handleAuthorizedDownload: (song: Song) => Promise<void>;
  handleRemoveDownload: (songId: string) => Promise<void>;
  createUserPlaylist: (title: string, description: string, isPublic: boolean) => Promise<Playlist | null>;

  // Modals & Toasts
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  shareTarget: { kind: 'song' | 'album' | 'playlist'; id: string; title: string; subtitle: string } | null;
  setShareTarget: (target: { kind: 'song' | 'album' | 'playlist'; id: string; title: string; subtitle: string } | null) => void;
  addToPlaylistSong: Song | null;
  setAddToPlaylistSong: (song: Song | null) => void;
  reportSongTarget: Song | null;
  setReportSongTarget: (song: Song | null) => void;
  toasts: ToastState[];
  pushToast: (message: string, tone?: ToastState['tone']) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>(() => normalizePathname(window.location.pathname));
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('album') || params.get('artist') || params.get('playlist') || params.get('song');
  });
  const [searchQuery, setSearchQuery] = useState('');

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('bluemoon_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('bluemoon_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Auth & User
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserAccount | null>(null);

  // Data
  const [cloudSongs, setCloudSongs] = useState<Song[]>([]);
  const [cloudArtists, setCloudArtists] = useState<Artist[]>([]);
  const [cloudAlbums, setCloudAlbums] = useState<Album[]>([]);
  const [genres, setGenres] = useState<TaxonomyItem[]>(DEFAULT_GENRES);
  const [languages, setLanguages] = useState<TaxonomyItem[]>(DEFAULT_LANGUAGES);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [downloads, setDownloads] = useState<DownloadRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [advertisements, setAdvertisements] = useState<AdvertisementSlot[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);

  // Modals & Toasts
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<AppContextValue['shareTarget']>(null);
  const [addToPlaylistSong, setAddToPlaylistSong] = useState<Song | null>(null);
  const [reportSongTarget, setReportSongTarget] = useState<Song | null>(null);
  const [toasts, setToasts] = useState<ToastState[]>([]);

  const pushToast = useCallback((message: string, tone: ToastState['tone'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const isAdmin = useMemo(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return false;
    if (firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) return true;
    return userProfile?.role === 'admin';
  }, [firebaseUser, userProfile]);

  const isPremiumUser = useMemo(() => {
    return (
      userProfile?.subscriptionStatus === 'active' &&
      (userProfile.subscriptionPlan === 'premium_monthly' ||
        userProfile.subscriptionPlan === 'premium_yearly')
    );
  }, [userProfile]);

  const needsEmailVerification = Boolean(firebaseUser && !firebaseUser.emailVerified);

  // Merge CORE_CATALOG (720 tracks) with Firestore overrides/additions
  const allSongsAdmin = useMemo(() => {
    const merged = new Map<string, Song>();
    for (const s of CORE_CATALOG) merged.set(s.id, s);
    for (const cs of cloudSongs) merged.set(cs.id, cs);
    return Array.from(merged.values());
  }, [cloudSongs]);

  const songs = useMemo(
    () => allSongsAdmin.filter((s) => s.isActive && s.licenseStatus !== 'pending_review'),
    [allSongsAdmin],
  );

  const artists = useMemo(() => {
    const derived = deriveArtistsFromSongs(songs);
    const map = new Map(derived.map((a) => [a.id, a]));
    for (const ca of cloudArtists) map.set(ca.id, ca);
    return Array.from(map.values());
  }, [songs, cloudArtists]);

  const albums = useMemo(() => {
    const derived = deriveAlbumsFromSongs(songs);
    const map = new Map(derived.map((a) => [a.id, a]));
    for (const ca of cloudAlbums) map.set(ca.id, ca);
    return Array.from(map.values());
  }, [songs, cloudAlbums]);

  const reloadCatalogData = useCallback(async () => {
    try {
      const uid = firebaseUser?.emailVerified ? firebaseUser.uid : undefined;
      const adminFlag = Boolean(
        firebaseUser?.emailVerified &&
          (firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL ||
            userProfile?.role === 'admin'),
      );

      const [cSongs, cArtists, cAlbums, cGenres, cLangs, cPlaylists, cAds, cNotifs, cSettings] =
        await Promise.all([
          fetchCloudSongs(adminFlag).catch(() => []),
          fetchCloudArtists().catch(() => []),
          fetchCloudAlbums().catch(() => []),
          fetchTaxonomies('genres').catch(() => []),
          fetchTaxonomies('languages').catch(() => []),
          fetchPlaylists(uid, adminFlag).catch(() => []),
          fetchActiveAds(adminFlag).catch(() => []),
          fetchNotifications(uid, adminFlag).catch(() => []),
          fetchSiteSettings().catch(() => null),
        ]);

      setCloudSongs(cSongs);
      setCloudArtists(cArtists);
      setCloudAlbums(cAlbums);
      if (cGenres.length > 0) setGenres(cGenres);
      if (cLangs.length > 0) setLanguages(cLangs);
      setPlaylists(cPlaylists);
      setAdvertisements(cAds);
      setNotifications(cNotifs);
      if (cSettings) setSiteSettings(cSettings);

      if (uid) {
        const [favs, hist, dls] = await Promise.all([
          fetchFavorites(uid).catch(() => []),
          fetchHistory(uid).catch(() => []),
          fetchDownloads(uid).catch(() => []),
        ]);
        setFavoriteIds(new Set(favs));
        setHistory(hist);
        setDownloads(dls);
      } else {
        setFavoriteIds(new Set());
        setHistory([]);
        setDownloads([]);
      }
    } catch (err) {
      console.error('Catalog refresh warning:', err);
    }
  }, [firebaseUser, userProfile?.role]);

  const refreshUserProfile = useCallback(async () => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setUserProfile(null);
      return;
    }
    const acct = await syncUserAccount({
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      displayName: firebaseUser.displayName || 'Listener',
      photoURL: firebaseUser.photoURL || '',
    });
    setUserProfile(acct);
  }, [firebaseUser]);

  // Boot Firestore check + Auth listener
  useEffect(() => {
    testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user && user.emailVerified) {
        try {
          const acct = await syncUserAccount({
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || 'Listener',
            photoURL: user.photoURL || '',
          });
          setUserProfile(acct);
          recordDailyAnalyticsEvent('visit');
        } catch (err) {
          console.error('User sync failed:', err);
        }
      } else {
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (authReady) {
      reloadCatalogData();
    }
  }, [authReady, firebaseUser?.uid, reloadCatalogData]);

  // History API routing
  const navigate = useCallback(
    (nextRoute: AppRoute, opts?: { search?: string; entityId?: string | null }) => {
      setRoute(nextRoute);
      if (opts?.search !== undefined) setSearchQuery(opts.search);
      if (opts?.entityId !== undefined) setSelectedEntityId(opts.entityId);
      else setSelectedEntityId(null);

      const url = opts?.entityId ? `${nextRoute}?id=${encodeURIComponent(opts.entityId)}` : nextRoute;
      window.history.pushState({ route: nextRoute, entityId: opts?.entityId ?? null }, '', url);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizePathname(window.location.pathname));
      const params = new URLSearchParams(window.location.search);
      setSelectedEntityId(params.get('id') || params.get('album') || params.get('playlist') || params.get('song'));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // ================= REAL HTML5 AUDIO PLAYER =================
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const persistedRaw = useMemo<PersistedPlayerState | null>(() => {
    try {
      const raw = localStorage.getItem('bluemoon_player_state');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  const [currentSong, setCurrentSong] = useState<Song | null>(() => {
    if (persistedRaw?.songId) {
      return CORE_CATALOG.find((s) => s.id === persistedRaw.songId) || CORE_CATALOG[0];
    }
    return CORE_CATALOG[0];
  });
  const [queue, setQueue] = useState<Song[]>(() => CORE_CATALOG.slice(0, 20));
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(() => persistedRaw?.volume ?? 0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(() => persistedRaw?.shuffle ?? false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>(() => persistedRaw?.repeatMode ?? 'all');
  const [sleepTimerMinutesLeft, setSleepTimerMinutesLeft] = useState<number | null>(null);
  const [isFullscreenPlayerOpen, setIsFullscreenPlayerOpen] = useState(false);
  const [isQueueOpen, setIsQueueOpen] = useState(false);

  // Sync deep-link ?song= on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedSongId = params.get('song');
    if (sharedSongId) {
      const found = songs.find((s) => s.id === sharedSongId);
      if (found) setCurrentSong(found);
    }
  }, [songs]);

  // Persist player preferences
  useEffect(() => {
    if (!currentSong) return;
    try {
      const payload: PersistedPlayerState = {
        songId: currentSong.id,
        currentTime,
        volume,
        shuffle,
        repeatMode,
      };
      localStorage.setItem('bluemoon_player_state', JSON.stringify(payload));
    } catch {
      // ignore storage quota
    }
  }, [currentSong, currentTime, volume, shuffle, repeatMode]);

  const loadAndPlayAudio = useCallback(
    async (song: Song, autoPlay: boolean) => {
      const audio = audioRef.current;
      if (!audio) return;

      setAudioError(null);
      setIsPlaying(false); // Never show playing until audio actually starts!
      setCurrentTime(0);

      const resolved = resolvePlayableAudioUrl({
        songId: song.id,
        audioUrl: song.audioUrl,
        language: song.language,
        genre: song.genre,
        category: song.category,
        durationSec: song.durationSec,
      });

      if (!resolved.ok) {
        audio.removeAttribute('src');
        audio.load();
        setIsBuffering(false);
        setAudioError(resolved.error);
        pushToast(resolved.error, 'error');
        return;
      }

      setIsBuffering(autoPlay);
      audio.src = resolved.url;
      audio.volume = isMuted ? 0 : volume;
      audio.load();

      if (autoPlay) {
        try {
          await audio.play();
          // Record history if signed in & verified
          if (firebaseUser?.emailVerified) {
            recordListeningHistory(firebaseUser.uid, song).catch(() => {});
            recordDailyAnalyticsEvent('session');
            setHistory((prev) => [
              {
                id: `local_${Date.now()}`,
                songId: song.id,
                title: song.title,
                artist: song.artist,
                playedAt: new Date().toISOString(),
              },
              ...prev.slice(0, 49),
            ]);
          }
        } catch (err) {
          setIsPlaying(false);
          setIsBuffering(false);
          const msg =
            err instanceof Error && err.name === 'NotAllowedError'
              ? 'Browser blocked autoplay. Click Play to start audio.'
              : 'Unable to play this audio source. Format or stream unavailable.';
          setAudioError(msg);
        }
      }
    },
    [firebaseUser, isMuted, pushToast, volume],
  );

  const playSong = useCallback(
    (song: Song, queueList?: Song[]) => {
      if (queueList && queueList.length > 0) {
        setQueue(queueList.slice(0, 100));
      } else {
        setQueue((prev) => (prev.some((q) => q.id === song.id) ? prev : [song, ...prev].slice(0, 100)));
      }
      setCurrentSong(song);
      loadAndPlayAudio(song, true);
    },
    [loadAndPlayAudio],
  );

  const playNext = useCallback(() => {
    if (queue.length === 0) return;
    if (repeatMode === 'one' && currentSong) {
      loadAndPlayAudio(currentSong, true);
      return;
    }
    const idx = currentSong ? queue.findIndex((s) => s.id === currentSong.id) : -1;
    let nextIdx = 0;
    if (shuffle && queue.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * queue.length);
      } while (nextIdx === idx);
    } else if (idx >= 0 && idx + 1 < queue.length) {
      nextIdx = idx + 1;
    } else if (repeatMode === 'all') {
      nextIdx = 0;
    } else {
      setIsPlaying(false);
      return;
    }
    const nextSong = queue[nextIdx];
    setCurrentSong(nextSong);
    loadAndPlayAudio(nextSong, true);
  }, [currentSong, loadAndPlayAudio, queue, repeatMode, shuffle]);

  const playPrevious = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 4) {
      audio.currentTime = 0;
      return;
    }
    if (queue.length === 0) return;
    const idx = currentSong ? queue.findIndex((s) => s.id === currentSong.id) : 0;
    const prevIdx = idx > 0 ? idx - 1 : queue.length - 1;
    const prevSong = queue[prevIdx];
    setCurrentSong(prevSong);
    loadAndPlayAudio(prevSong, true);
  }, [currentSong, loadAndPlayAudio, queue]);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;

    if (isPlaying) {
      audio.pause();
      return;
    }

    if (!audio.src) {
      await loadAndPlayAudio(currentSong, true);
      return;
    }

    try {
      setAudioError(null);
      await audio.play();
    } catch {
      setIsPlaying(false);
      setAudioError('Playback failed. Please try another track or verify stream URL.');
    }
  }, [currentSong, isPlaying, loadAndPlayAudio]);

  const seekTo = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(seconds)) return;
    audio.currentTime = Math.max(0, Math.min(audio.duration || seconds, seconds));
    setCurrentTime(audio.currentTime);
  }, []);

  const setVolumeLevel = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolume(clamped);
    setIsMuted(clamped === 0);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.volume = next ? 0 : volume;
      }
      return next;
    });
  }, [volume]);

  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);
  const cycleRepeat = useCallback(
    () => setRepeatMode((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off')),
    [],
  );

  const addToQueue = useCallback(
    (song: Song) => {
      setQueue((prev) => {
        if (prev.some((s) => s.id === song.id)) return prev;
        return [...prev, song];
      });
      pushToast(`Added "${song.title}" to queue`, 'success');
    },
    [pushToast],
  );

  const removeFromQueue = useCallback((songId: string) => {
    setQueue((prev) => prev.filter((s) => s.id !== songId));
  }, []);

  const setSleepTimer = useCallback(
    (minutes: number | null) => {
      setSleepTimerMinutesLeft(minutes);
      if (minutes) {
        pushToast(`Sleep timer set for ${minutes} min`, 'info');
      } else {
        pushToast('Sleep timer cleared', 'info');
      }
    },
    [pushToast],
  );

  // Sleep timer countdown
  useEffect(() => {
    if (sleepTimerMinutesLeft === null) return;
    const timer = window.setInterval(() => {
      setSleepTimerMinutesLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          audioRef.current?.pause();
          pushToast('Sleep timer ended — playback paused', 'info');
          return null;
        }
        return prev - 1;
      });
    }, 60000);
    return () => window.clearInterval(timer);
  }, [sleepTimerMinutesLeft, pushToast]);

  // Media Session API
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentSong) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentSong.title,
      artist: currentSong.artist,
      album: currentSong.album,
      artwork: currentSong.artworkUrl
        ? [{ src: currentSong.artworkUrl, sizes: '512x512', type: 'image/jpeg' }]
        : [],
    });
    navigator.mediaSession.setActionHandler('play', () => togglePlay());
    navigator.mediaSession.setActionHandler('pause', () => togglePlay());
    navigator.mediaSession.setActionHandler('previoustrack', () => playPrevious());
    navigator.mediaSession.setActionHandler('nexttrack', () => playNext());
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (details.seekTime !== undefined) seekTo(details.seekTime);
    });
  }, [currentSong, playNext, playPrevious, seekTo, togglePlay]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        seekTo((audioRef.current?.currentTime || 0) + 10);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        seekTo((audioRef.current?.currentTime || 0) - 10);
      } else if (e.code === 'KeyM') {
        toggleMute();
      } else if (e.code === 'KeyN' && e.shiftKey) {
        playNext();
      } else if (e.code === 'KeyP' && e.shiftKey) {
        playPrevious();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [playNext, playPrevious, seekTo, toggleMute, togglePlay]);

  // User Actions
  const toggleFavorite = useCallback(
    async (song: Song) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        setAuthModalOpen(true);
        pushToast('Sign in with a verified account to save Favorites.', 'info');
        return;
      }
      const exists = favoriteIds.has(song.id);
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (exists) next.delete(song.id);
        else next.add(song.id);
        return next;
      });
      try {
        await toggleFavoriteSong(firebaseUser.uid, song.id, !exists);
        pushToast(exists ? `Removed "${song.title}" from Favorites` : `Saved "${song.title}" to Favorites`, 'success');
      } catch {
        pushToast('Could not update Favorites.', 'error');
      }
    },
    [favoriteIds, firebaseUser, pushToast],
  );

  const handleAuthorizedDownload = useCallback(
    async (song: Song) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        setAuthModalOpen(true);
        pushToast('Please sign in to download authorized tracks.', 'info');
        return;
      }
      if (song.licenseStatus === 'pending_review') {
        pushToast('Download blocked: track license verification is pending.', 'error');
        return;
      }
      const resolved = resolvePlayableAudioUrl({
        songId: song.id,
        audioUrl: song.audioUrl,
        language: song.language,
        genre: song.genre,
        category: song.category,
        durationSec: song.durationSec,
      });
      if (!resolved.ok) {
        pushToast(resolved.error, 'error');
        return;
      }
      try {
        await authorizeDownload(firebaseUser.uid, song);
        setDownloads((prev) => [
          {
            songId: song.id,
            licenseStatus: song.licenseStatus as DownloadRecord['licenseStatus'],
            downloadedAt: new Date().toISOString(),
          },
          ...prev.filter((d) => d.songId !== song.id),
        ]);
        // Trigger file download if synthesized WAV or direct CORS-compatible link
        const a = document.createElement('a');
        a.href = resolved.url;
        a.download = `${song.title.replace(/[^a-z0-9]+/gi, '_')}.wav`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        pushToast(`Authorized download saved for "${song.title}"`, 'success');
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Download failed.', 'error');
      }
    },
    [firebaseUser, pushToast],
  );

  const handleRemoveDownload = useCallback(
    async (songId: string) => {
      if (!firebaseUser) return;
      await removeDownloadRecord(firebaseUser.uid, songId);
      setDownloads((prev) => prev.filter((d) => d.songId !== songId));
      pushToast('Removed from offline downloads', 'info');
    },
    [firebaseUser, pushToast],
  );

  const createUserPlaylist = useCallback(
    async (title: string, description: string, isPublic: boolean): Promise<Playlist | null> => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        setAuthModalOpen(true);
        pushToast('Sign in to create playlists.', 'info');
        return null;
      }
      const pl = await createPlaylist({
        ownerId: firebaseUser.uid,
        ownerName: userProfile?.displayName || firebaseUser.displayName || 'Listener',
        title,
        description,
        isPublic,
      });
      setPlaylists((prev) => [pl, ...prev]);
      pushToast(`Playlist "${title}" created`, 'success');
      return pl;
    },
    [firebaseUser, pushToast, userProfile?.displayName],
  );

  const value: AppContextValue = {
    route,
    navigate,
    selectedEntityId,
    setSelectedEntityId,
    searchQuery,
    setSearchQuery,
    theme,
    toggleTheme,
    authReady,
    firebaseUser,
    userProfile,
    isAdmin,
    isPremiumUser,
    needsEmailVerification,
    refreshUserProfile,
    songs,
    allSongsAdmin,
    artists,
    albums,
    genres,
    languages,
    playlists,
    favoriteIds,
    history,
    downloads,
    notifications,
    advertisements,
    siteSettings,
    reloadCatalogData,
    currentSong,
    queue,
    isPlaying,
    isBuffering,
    audioError,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    sleepTimerMinutesLeft,
    isFullscreenPlayerOpen,
    setIsFullscreenPlayerOpen,
    isQueueOpen,
    setIsQueueOpen,
    playSong,
    togglePlay,
    playNext,
    playPrevious,
    seekTo,
    setVolumeLevel,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    addToQueue,
    removeFromQueue,
    setSleepTimer,
    toggleFavorite,
    handleAuthorizedDownload,
    handleRemoveDownload,
    createUserPlaylist,
    authModalOpen,
    setAuthModalOpen,
    shareTarget,
    setShareTarget,
    addToPlaylistSong,
    setAddToPlaylistSong,
    reportSongTarget,
    setReportSongTarget,
    toasts,
    pushToast,
  };

  return (
    <AppContext.Provider value={value}>
      <audio
        ref={audioRef}
        preload="metadata"
        onLoadStart={() => setIsBuffering(true)}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onLoadedMetadata={() => {
          const d = audioRef.current?.duration;
          if (d && Number.isFinite(d)) setDuration(d);
        }}
        onPlaying={() => {
          setIsBuffering(false);
          setIsPlaying(true);
          setAudioError(null);
        }}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
        }}
        onEnded={() => {
          setIsPlaying(false);
          playNext();
        }}
        onError={() => {
          setIsPlaying(false);
          setIsBuffering(false);
          const mediaErr = audioRef.current?.error;
          const reason =
            mediaErr?.code === 4
              ? 'Unsupported audio format or inaccessible stream.'
              : mediaErr?.code === 2
                ? 'Network error while buffering audio stream.'
                : 'Audio playback failed for this URL.';
          setAudioError(reason);
        }}
      />
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
