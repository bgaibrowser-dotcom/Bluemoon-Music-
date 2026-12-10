import React from 'react';
import {
  Download,
  Flag,
  Heart,
  ListMusic,
  ListPlus,
  Pause,
  Play,
  Share2,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatDuration } from '../lib/audioEngine.ts';
import type { Song } from '../types/music.ts';
import { ArtworkCover } from './ArtworkCover.tsx';

interface SongRowProps {
  song: Song;
  index?: number;
  queueContext?: Song[];
}

export const SongRow: React.FC<SongRowProps> = ({ song, index, queueContext }) => {
  const {
    currentSong,
    isPlaying,
    playSong,
    togglePlay,
    favoriteIds,
    toggleFavorite,
    addToQueue,
    setAddToPlaylistSong,
    setShareTarget,
    setReportSongTarget,
    handleAuthorizedDownload,
  } = useApp();

  const isCurrent = currentSong?.id === song.id;
  const isFav = favoriteIds.has(song.id);

  return (
    <div
      onClick={() => (isCurrent ? togglePlay() : playSong(song, queueContext))}
      className={`group flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer border ${
        isCurrent
          ? 'bg-violet-50/90 dark:bg-[#151D36] border-violet-500/35'
          : 'border-transparent hover:bg-slate-100/80 dark:hover:bg-white/[0.04] hover:border-slate-200/70 dark:hover:border-white/[0.06]'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {index !== undefined && (
          <span className="w-6 text-right text-xs font-mono-tabular text-slate-400 shrink-0">
            {index + 1}
          </span>
        )}
        <div className="relative w-11 h-11 rounded-lg overflow-hidden shrink-0 bg-slate-900">
          <ArtworkCover src={song.artworkUrl} alt={song.title} seed={song.id} />
          <div
            className={`absolute inset-0 bg-black/50 flex items-center justify-center transition-opacity ${
              isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
            }`}
          >
            {isCurrent && isPlaying ? (
              <Pause className="w-4 h-4 text-white" />
            ) : (
              <Play className="w-4 h-4 text-white ml-0.5" />
            )}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div
            className={`text-sm font-semibold truncate ${
              isCurrent ? 'text-violet-700 dark:text-violet-300' : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {song.title}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {song.artist} · {song.album}
          </div>
        </div>
      </div>

      <div className="hidden md:block text-xs text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
        {song.language} · {song.genre}
      </div>

      <div
        className="flex items-center gap-1 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => toggleFavorite(song)}
          aria-label="Favorite"
          className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors ${
            isFav ? 'text-rose-500' : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
        </button>
        <button
          type="button"
          onClick={() => addToQueue(song)}
          title="Add to queue"
          aria-label="Add to queue"
          className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ListPlus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setAddToPlaylistSong(song)}
          title="Add to playlist"
          aria-label="Add to playlist"
          className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ListMusic className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => handleAuthorizedDownload(song)}
          title="Authorized download"
          aria-label="Authorized download"
          className="hidden lg:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <Download className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() =>
            setShareTarget({
              kind: 'song',
              id: song.id,
              title: song.title,
              subtitle: `${song.artist} · ${song.album}`,
            })
          }
          title="Share"
          aria-label="Share"
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <Share2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setReportSongTarget(song)}
          title="Report copyright issue"
          aria-label="Report copyright issue"
          className="hidden lg:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 hover:text-amber-500 transition-colors"
        >
          <Flag className="w-3.5 h-3.5" />
        </button>
        <span className="w-12 text-right text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
          {formatDuration(song.durationSec)}
        </span>
      </div>
    </div>
  );
};
