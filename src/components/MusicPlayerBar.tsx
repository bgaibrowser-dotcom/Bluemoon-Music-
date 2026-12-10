import React, { useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  Clock,
  Download,
  Heart,
  ListMusic,
  Loader2,
  Maximize2,
  Mic2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Share2,
  Shuffle,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatDuration } from '../lib/audioEngine.ts';
import { ArtworkCover } from './ArtworkCover.tsx';

export const MusicPlayerBar: React.FC = () => {
  const {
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
    togglePlay,
    playSong,
    playNext,
    playPrevious,
    seekTo,
    setVolumeLevel,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    removeFromQueue,
    setSleepTimer,
    favoriteIds,
    toggleFavorite,
    setShareTarget,
    handleAuthorizedDownload,
    navigate,
  } = useApp();

  const [sleepMenuOpen, setSleepMenuOpen] = useState(false);

  if (!currentSong) return null;

  const isFav = favoriteIds.has(currentSong.id);
  const safeDuration = duration > 0 ? duration : currentSong.durationSec;

  return (
    <>
      {/* Slide-over Playback Queue Drawer */}
      {isQueueOpen && (
        <aside className="fixed bottom-20 right-0 md:right-4 z-40 w-full md:w-96 max-h-[65dvh] flex flex-col rounded-t-2xl md:rounded-2xl border border-slate-200 dark:border-violet-500/20 bg-white/95 dark:bg-[#0B1020]/95 backdrop-blur-xl shadow-2xl overflow-hidden">
          <div className="shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-white/10">
            <div>
              <h3 className="text-sm font-semibold font-display">Playback Queue</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-mono-tabular">{queue.length}</span> tracks queued
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsQueueOpen(false)}
              aria-label="Close queue"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 space-y-1">
            {queue.map((item) => {
              const active = item.id === currentSong.id;
              return (
                <div
                  key={item.id}
                  onClick={() => playSong(item, queue)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl cursor-pointer transition-colors ${
                    active
                      ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                      : 'hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0">
                      <ArtworkCover src={item.artworkUrl} alt={item.title} seed={item.id} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{item.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.artist}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <span className="text-[11px] font-mono-tabular text-slate-400">
                      {formatDuration(item.durationSec)}
                    </span>
                    {!active && (
                      <button
                        type="button"
                        onClick={() => removeFromQueue(item.id)}
                        aria-label={`Remove ${item.title} from queue`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      )}

      {/* Full-Screen Now Playing Interface */}
      {isFullscreenPlayerOpen && (
        <div className="fixed inset-0 h-[100dvh] z-50 bg-slate-50 dark:bg-[#060913] text-slate-900 dark:text-white flex flex-col overflow-hidden">
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.18),transparent_60%)]" />
          <header className="relative shrink-0 flex items-center justify-between px-4 md:px-8 py-4 border-b border-slate-200/70 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setIsFullscreenPlayerOpen(false)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium hover:bg-slate-200/60 dark:hover:bg-white/10 min-h-[44px]"
            >
              <ChevronDown className="w-5 h-5" />
              Minimize
            </button>
            <div className="text-center">
              <div className="text-xs text-slate-500 dark:text-slate-400">Now Playing</div>
              <div className="text-sm font-semibold truncate max-w-[200px] sm:max-w-xs">
                {currentSong.album}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setShareTarget({
                    kind: 'song',
                    id: currentSong.id,
                    title: currentSong.title,
                    subtitle: `${currentSong.artist} · ${currentSong.album}`,
                  })
                }
                aria-label="Share current track"
                className="p-2.5 rounded-xl hover:bg-slate-200/60 dark:hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <Share2 className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => handleAuthorizedDownload(currentSong)}
                aria-label="Download current track"
                className="p-2.5 rounded-xl hover:bg-slate-200/60 dark:hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <Download className="w-5 h-5" />
              </button>
            </div>
          </header>

          <main className="relative flex-1 min-h-0 overflow-y-auto overscroll-contain max-w-6xl w-full mx-auto px-4 md:px-8 py-6 pb-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start lg:items-center">
            {/* Left: Artwork + Transport */}
            <div className="lg:col-span-6 flex flex-col items-center">
              <div className="w-64 h-64 sm:w-80 sm:h-80 rounded-3xl overflow-hidden shadow-2xl shadow-violet-950/40 border border-white/10 mb-6">
                <ArtworkCover
                  src={currentSong.artworkUrl}
                  alt={currentSong.title}
                  seed={currentSong.id}
                />
              </div>

              <div className="w-full max-w-md flex items-start justify-between gap-4 mb-4">
                <div className="min-w-0">
                  <h2 className="text-2xl font-bold font-display truncate">{currentSong.title}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 truncate">
                    {currentSong.artist} · {currentSong.language} · {currentSong.genre}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleFavorite(currentSong)}
                  aria-label="Toggle favorite"
                  className={`p-2.5 rounded-full min-h-[44px] min-w-[44px] flex items-center justify-center ${
                    isFav ? 'text-rose-500' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Heart className={`w-6 h-6 ${isFav ? 'fill-current' : ''}`} />
                </button>
              </div>

              {audioError && (
                <div className="w-full max-w-md mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{audioError}</span>
                </div>
              )}

              {/* Seek Bar */}
              <div className="w-full max-w-md mb-5">
                <input
                  type="range"
                  min={0}
                  max={safeDuration}
                  step={0.5}
                  value={Math.min(currentTime, safeDuration)}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  aria-label="Seek track position"
                  className="w-full accent-violet-500 cursor-pointer"
                />
                <div className="flex justify-between text-xs font-mono-tabular text-slate-500 dark:text-slate-400 mt-1">
                  <span>{formatDuration(currentTime)}</span>
                  <span>{formatDuration(safeDuration)}</span>
                </div>
              </div>

              {/* Transport Controls */}
              <div className="flex items-center justify-center gap-4 sm:gap-6 mb-6">
                <button
                  type="button"
                  onClick={toggleShuffle}
                  aria-label="Shuffle"
                  className={`p-2.5 rounded-xl min-h-[44px] min-w-[44px] flex items-center justify-center ${
                    shuffle ? 'text-violet-500' : 'text-slate-400'
                  }`}
                >
                  <Shuffle className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={playPrevious}
                  aria-label="Previous track"
                  className="p-3 rounded-xl hover:bg-slate-200/60 dark:hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  <SkipBack className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="w-16 h-16 rounded-full bg-violet-600 hover:bg-violet-500 text-white flex items-center justify-center shadow-xl shadow-violet-600/30 active:scale-95 transition-transform"
                >
                  {isBuffering ? (
                    <Loader2 className="w-7 h-7 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-7 h-7" />
                  ) : (
                    <Play className="w-7 h-7 ml-1" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={playNext}
                  aria-label="Next track"
                  className="p-3 rounded-xl hover:bg-slate-200/60 dark:hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  <SkipForward className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={cycleRepeat}
                  aria-label="Repeat mode"
                  className={`p-2.5 rounded-xl min-h-[44px] min-w-[44px] flex items-center justify-center ${
                    repeatMode !== 'off' ? 'text-violet-500' : 'text-slate-400'
                  }`}
                >
                  {repeatMode === 'one' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
                </button>
              </div>

              {/* Volume + Sleep Timer */}
              <div className="w-full max-w-md flex items-center justify-between gap-4 pt-3 border-t border-slate-200 dark:border-white/10">
                <div className="flex items-center gap-2 flex-1">
                  <button type="button" onClick={toggleMute} aria-label="Mute toggle">
                    {isMuted || volume === 0 ? (
                      <VolumeX className="w-4 h-4 text-slate-400" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => setVolumeLevel(Number(e.target.value))}
                    aria-label="Volume"
                    className="w-full max-w-[140px] accent-violet-500"
                  />
                </div>

                <div className="flex items-center gap-2">
                  {[15, 30, 60].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSleepTimer(sleepTimerMinutesLeft === m ? null : m)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono-tabular border ${
                        sleepTimerMinutesLeft === m
                          ? 'bg-violet-600 text-white border-violet-500'
                          : 'border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Lyrics & Up Next */}
            <div className="lg:col-span-6 space-y-6">
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-[#0D1324]/80 p-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-semibold font-display flex items-center gap-2">
                    <Mic2 className="w-4 h-4 text-violet-500" />
                    Authorized Lyrics
                  </h3>
                  <span className="text-xs text-slate-500">{currentSong.copyrightOwner}</span>
                </div>
                {currentSong.lyrics ? (
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-slate-700 dark:text-slate-200 max-h-56 overflow-y-auto">
                    {currentSong.lyrics}
                  </pre>
                ) : (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Instrumental or non-lyrical authorized audio track. Enjoy pure listening.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-[#0D1324]/80 p-5">
                <h3 className="text-sm font-semibold font-display mb-3">
                  Up Next ({queue.length} tracks)
                </h3>
                <div className="space-y-1.5 max-h-52 overflow-y-auto">
                  {queue.slice(0, 8).map((q) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => playSong(q, queue)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs ${
                        q.id === currentSong.id
                          ? 'bg-violet-500/15 text-violet-600 dark:text-violet-300 font-semibold'
                          : 'hover:bg-slate-100 dark:hover:bg-white/5'
                      }`}
                    >
                      <span className="truncate">{q.title} — {q.artist}</span>
                      <span className="font-mono-tabular text-slate-400 ml-2">
                        {formatDuration(q.durationSec)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                Shortcuts: Space (Play/Pause) · Left/Right (Seek 10s) · M (Mute) · Shift+N/P (Next/Prev)
              </p>
            </div>
          </main>
        </div>
      )}

      {/* Persistent Bottom Player Bar (Desktop Full / Mobile Compact) */}
      <div
        role="region"
        aria-label="Audio Player"
        className="fixed bottom-14 md:bottom-0 left-0 right-0 z-30 border-t border-slate-200/80 dark:border-violet-500/20 bg-white/95 dark:bg-[#090E1C]/95 backdrop-blur-xl px-3 md:px-6 h-16 md:h-20 flex items-center justify-between gap-3"
      >
        {/* Left: Artwork & Info */}
        <div
          onClick={() => setIsFullscreenPlayerOpen(true)}
          className="flex items-center gap-3 min-w-0 flex-1 md:flex-none md:w-72 cursor-pointer"
        >
          <div className="w-11 h-11 md:w-12 md:h-12 rounded-xl overflow-hidden shrink-0 bg-slate-900">
            <ArtworkCover src={currentSong.artworkUrl} alt={currentSong.title} seed={currentSong.id} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs md:text-sm font-semibold truncate text-slate-900 dark:text-white">
              {currentSong.title}
            </div>
            <div className="text-[11px] md:text-xs text-slate-500 dark:text-slate-400 truncate">
              {audioError ? (
                <span className="text-rose-500">{audioError}</span>
              ) : isBuffering ? (
                <span>Buffering audio...</span>
              ) : (
                <span>{currentSong.artist}</span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(currentSong);
            }}
            aria-label="Favorite current song"
            className={`hidden sm:flex p-2 rounded-lg ${
              isFav ? 'text-rose-500' : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Center: Controls & Seek */}
        <div className="flex flex-col items-center flex-none md:flex-1 max-w-xl">
          <div className="flex items-center gap-2 md:gap-4">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Shuffle"
              className={`hidden md:flex p-1.5 rounded-lg transition-colors ${
                shuffle ? 'text-violet-500' : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Shuffle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={playPrevious}
              aria-label="Previous"
              className="hidden sm:flex p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-10 h-10 rounded-full bg-violet-600 hover:bg-violet-500 text-white flex items-center justify-center shadow-md transition-transform active:scale-95"
            >
              {isBuffering ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={playNext}
              aria-label="Next"
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              aria-label="Repeat mode"
              className={`hidden md:flex p-1.5 rounded-lg transition-colors ${
                repeatMode !== 'off' ? 'text-violet-500' : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {repeatMode === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2.5 w-full mt-1">
            <span className="text-[11px] font-mono-tabular text-slate-500 w-9 text-right">
              {formatDuration(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={safeDuration}
              step={0.5}
              value={Math.min(currentTime, safeDuration)}
              onChange={(e) => seekTo(Number(e.target.value))}
              aria-label="Playback progress"
              className="w-full h-1.5 accent-violet-500 cursor-pointer"
            />
            <span className="text-[11px] font-mono-tabular text-slate-500 w-9">
              {formatDuration(safeDuration)}
            </span>
          </div>
        </div>

        {/* Right: Lyrics, Sleep Timer, Queue, Volume, Expand */}
        <div className="flex items-center gap-1 md:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/lyrics')}
            title="Lyrics"
            aria-label="Open Lyrics page"
            className="hidden lg:flex p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <Mic2 className="w-4 h-4" />
          </button>

          <div className="relative hidden lg:block">
            <button
              type="button"
              onClick={() => setSleepMenuOpen((o) => !o)}
              title="Sleep timer"
              aria-label="Sleep timer"
              className={`p-2 rounded-lg flex items-center gap-1 text-xs ${
                sleepTimerMinutesLeft ? 'text-violet-500' : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Clock className="w-4 h-4" />
              {sleepTimerMinutesLeft && (
                <span className="font-mono-tabular">{sleepTimerMinutesLeft}m</span>
              )}
            </button>
            {sleepMenuOpen && (
              <div className="absolute bottom-12 right-0 w-36 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0E1529] shadow-xl p-1.5 space-y-1">
                {[15, 30, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setSleepTimer(m);
                      setSleepMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-lg text-xs hover:bg-slate-100 dark:hover:bg-white/10"
                  >
                    {m} minutes
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setSleepTimer(null);
                    setSleepMenuOpen(false);
                  }}
                  className="w-full text-left px-3 py-1.5 rounded-lg text-xs text-rose-500 hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  Turn off
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsQueueOpen(!isQueueOpen)}
            title="Playback queue"
            aria-label="Playback queue"
            className={`p-2 rounded-lg ${
              isQueueOpen ? 'text-violet-500' : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ListMusic className="w-4 h-4" />
          </button>

          <div className="hidden xl:flex items-center gap-1.5 ml-1">
            <button
              type="button"
              onClick={toggleMute}
              aria-label="Mute"
              className="p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolumeLevel(Number(e.target.value))}
              aria-label="Volume"
              className="w-20 h-1.5 accent-violet-500 cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsFullscreenPlayerOpen(true)}
            title="Full-screen player"
            aria-label="Open full-screen player"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </>
  );
};
