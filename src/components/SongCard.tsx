import React from 'react';
import {
  Download,
  Heart,
  ListPlus,
  MoreHorizontal,
  Pause,
  Play,
  Share2,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatDuration } from '../lib/audioEngine.ts';
import type { Song } from '../types/music.ts';
import { ArtworkCover } from './ArtworkCover.tsx';

interface SongCardProps {
  song: Song;
  queueContext?: Song[];
}

export const SongCard: React.FC<SongCardProps> = ({ song, queueContext }) => {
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
    handleAuthorizedDownload,
  } = useApp();

  const isCurrent = currentSong?.id === song.id;
  const isFav = favoriteIds.has(song.id);

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCurrent) {
      togglePlay();
    } else {
      playSong(song, queueContext);
    }
  };

  return (
    <div
      onClick={() => (isCurrent ? togglePlay() : playSong(song, queueContext))}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (isCurrent) togglePlay();
          else playSong(song, queueContext);
        }
      }}
      className={`group relative rounded-2xl p-3.5 transition-all duration-200 cursor-pointer border ${
        isCurrent
          ? 'bg-violet-50/80 dark:bg-[#141B33] border-violet-500/40 shadow-lg shadow-violet-950/20'
          : 'bg-white/80 dark:bg-[#0D1324]/90 border-slate-200/80 dark:border-white/[0.07] hover:bg-slate-50 dark:hover:bg-[#131B31] hover:border-violet-400/30'
      }`}
    >
      <div className="relative aspect-square rounded-xl overflow-hidden mb-3 bg-slate-900">
        <ArtworkCover src={song.artworkUrl} alt={`${song.title} cover`} seed={song.id} />
        <div
          className={`absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent transition-opacity duration-200 flex items-end justify-between p-2.5 ${
            isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          <button
            type="button"
            onClick={handlePlayClick}
            aria-label={isCurrent && isPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
            className="w-11 h-11 rounded-full bg-violet-600 hover:bg-violet-500 text-white flex items-center justify-center shadow-lg transition-transform active:scale-95"
          >
            {isCurrent && isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => toggleFavorite(song)}
              aria-label="Favorite track"
              className={`w-9 h-9 rounded-full backdrop-blur-md flex items-center justify-center transition-colors ${
                isFav
                  ? 'bg-rose-500/90 text-white'
                  : 'bg-black/50 text-white/90 hover:bg-black/70'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => addToQueue(song)}
              aria-label="Add to queue"
              className="w-9 h-9 rounded-full bg-black/50 hover:bg-black/70 text-white/90 backdrop-blur-md flex items-center justify-center transition-colors"
            >
              <ListPlus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="min-w-0">
        <h3
          className={`text-sm font-semibold truncate ${
            isCurrent ? 'text-violet-700 dark:text-violet-300' : 'text-slate-900 dark:text-slate-100'
          }`}
        >
          {song.title}
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">{song.artist}</p>
        <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {song.language} · <span className="font-mono-tabular">{formatDuration(song.durationSec)}</span>
          </span>
          <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setAddToPlaylistSong(song)}
              title="Add to playlist"
              aria-label="Add to playlist"
              className="p-1.5 rounded-lg text-slate-500 hover:text-violet-600 dark:hover:text-violet-300 transition-colors"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleAuthorizedDownload(song)}
              title="Download authorized audio"
              aria-label="Download track"
              className="p-1.5 rounded-lg text-slate-500 hover:text-violet-600 dark:hover:text-violet-300 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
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
              title="Share song"
              aria-label="Share song"
              className="p-1.5 rounded-lg text-slate-500 hover:text-violet-600 dark:hover:text-violet-300 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
