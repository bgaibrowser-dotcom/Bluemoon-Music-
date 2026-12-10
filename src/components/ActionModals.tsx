import React, { useState } from 'react';
import { Check, Copy, Flag, ListMusic, Plus, Share2, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { addSongToPlaylist, submitCopyrightReport } from '../lib/firestoreService.ts';

export const ActionModals: React.FC = () => {
  const {
    shareTarget,
    setShareTarget,
    addToPlaylistSong,
    setAddToPlaylistSong,
    reportSongTarget,
    setReportSongTarget,
    playlists,
    firebaseUser,
    createUserPlaylist,
    setAuthModalOpen,
    pushToast,
    toasts,
    reloadCatalogData,
  } = useApp();

  const [copied, setCopied] = useState(false);
  const [newPlTitle, setNewPlTitle] = useState('');
  const [newPlPublic, setNewPlPublic] = useState(true);
  const [busy, setBusy] = useState(false);

  const [reportReason, setReportReason] = useState('Unauthorized audio or copyright claim');
  const [reportDetails, setReportDetails] = useState('');

  const shareUrl = shareTarget
    ? `${window.location.origin}/?${shareTarget.kind}=${encodeURIComponent(shareTarget.id)}`
    : '';

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      pushToast('Share link copied to clipboard', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast('Unable to access clipboard automatically.', 'error');
    }
  };

  const handleAddToPlaylist = async (playlistId: string, currentCount: number) => {
    if (!addToPlaylistSong || !firebaseUser?.emailVerified) {
      setAuthModalOpen(true);
      return;
    }
    setBusy(true);
    try {
      await addSongToPlaylist(playlistId, addToPlaylistSong.id, firebaseUser.uid, currentCount);
      await reloadCatalogData();
      pushToast(`Added "${addToPlaylistSong.title}" to playlist`, 'success');
      setAddToPlaylistSong(null);
    } catch {
      pushToast('Failed to add song to playlist.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlTitle.trim() || !addToPlaylistSong || !firebaseUser?.emailVerified) return;
    setBusy(true);
    try {
      const created = await createUserPlaylist(newPlTitle.trim(), 'Personal collection', newPlPublic);
      if (created) {
        await addSongToPlaylist(created.id, addToPlaylistSong.id, firebaseUser.uid, 0);
        await reloadCatalogData();
        setNewPlTitle('');
        setAddToPlaylistSong(null);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportSongTarget) return;
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setAuthModalOpen(true);
      pushToast('Please sign in to submit a copyright or takedown report.', 'info');
      return;
    }
    setBusy(true);
    try {
      await submitCopyrightReport({
        reporterUid: firebaseUser.uid,
        reporterEmail: firebaseUser.email || '',
        songId: reportSongTarget.id,
        songTitle: reportSongTarget.title,
        reason: reportReason,
        details: reportDetails,
      });
      pushToast('Copyright report submitted for Admin review.', 'success');
      setReportDetails('');
      setReportSongTarget(null);
    } catch {
      pushToast('Could not submit report.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const ownPlaylists = playlists.filter((p) => p.ownerId === firebaseUser?.uid);

  return (
    <>
      {/* Share Modal */}
      {shareTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 dark:border-violet-500/25 bg-white dark:bg-[#0D1324] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Share2 className="w-5 h-5 text-violet-500" />
                <h3 className="text-lg font-semibold font-display">Share {shareTarget.kind}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShareTarget(null)}
                aria-label="Close share dialog"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4">
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{shareTarget.title}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{shareTarget.subtitle}</div>
            </div>

            <div className="flex items-center gap-2 mb-5">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 px-3 py-2.5 rounded-xl text-xs font-mono-tabular bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium whitespace-nowrap"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied' : 'Copy Link'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs font-medium">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Listen to ${shareTarget.title} on BLUEMOON MUSIC: ${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 text-center rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
              >
                WhatsApp
              </a>
              <a
                href={`https://x.com/intent/tweet?text=${encodeURIComponent(`Listening to ${shareTarget.title} on BLUEMOON MUSIC`)}&url=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 text-center rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
              >
                Share on X
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 text-center rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
              >
                Facebook
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Add to Playlist Modal */}
      {addToPlaylistSong && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 dark:border-violet-500/25 bg-white dark:bg-[#0D1324] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ListMusic className="w-5 h-5 text-violet-500" />
                <h3 className="text-lg font-semibold font-display">Add to Playlist</h3>
              </div>
              <button
                type="button"
                onClick={() => setAddToPlaylistSong(null)}
                aria-label="Close playlist modal"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Selected track: <strong className="text-slate-900 dark:text-white">{addToPlaylistSong.title}</strong>
            </p>

            {!firebaseUser?.emailVerified ? (
              <div className="p-4 rounded-xl bg-slate-100 dark:bg-white/5 text-sm">
                <p className="text-slate-600 dark:text-slate-300 mb-3">
                  Sign in with a verified account to save tracks into personal or public playlists.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAddToPlaylistSong(null);
                    setAuthModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium"
                >
                  Sign In
                </button>
              </div>
            ) : (
              <>
                <div className="max-h-48 overflow-y-auto space-y-1.5 mb-5">
                  {ownPlaylists.length === 0 ? (
                    <p className="text-xs text-slate-500 py-3 text-center">
                      No personal playlists yet. Create one below.
                    </p>
                  ) : (
                    ownPlaylists.map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        disabled={busy}
                        onClick={() => handleAddToPlaylist(pl.id, pl.songCount)}
                        className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-violet-500/50 text-left text-sm transition-colors"
                      >
                        <span className="font-medium truncate">{pl.title}</span>
                        <span className="text-xs font-mono-tabular text-slate-500">
                          {pl.songCount} tracks
                        </span>
                      </button>
                    ))
                  )}
                </div>

                <form onSubmit={handleCreateAndAdd} className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-3">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Create New Playlist
                  </div>
                  <input
                    type="text"
                    required
                    value={newPlTitle}
                    onChange={(e) => setNewPlTitle(e.target.value)}
                    placeholder="Playlist title (e.g., Hojai Night Drive)"
                    className="w-full px-3 py-2 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
                  />
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                      <input
                        type="checkbox"
                        checked={newPlPublic}
                        onChange={(e) => setNewPlPublic(e.target.checked)}
                        className="rounded border-slate-400 text-violet-600"
                      />
                      Public shareable playlist
                    </label>
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Create & Add
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Copyright Report Modal */}
      {reportSongTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 dark:border-violet-500/25 bg-white dark:bg-[#0D1324] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-amber-500">
                <Flag className="w-5 h-5" />
                <h3 className="text-lg font-semibold font-display text-slate-900 dark:text-white">
                  Copyright & Takedown Report
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReportSongTarget(null)}
                aria-label="Close copyright report dialog"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReportSubmit} className="space-y-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Reporting track: <strong className="text-slate-900 dark:text-white">{reportSongTarget.title}</strong> ({reportSongTarget.id})
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Reason</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
                >
                  <option>Unauthorized audio or copyright claim</option>
                  <option>Incorrect copyright owner attribution</option>
                  <option>Broken or misattributed license metadata</option>
                  <option>DMCA takedown notice</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Details & License Evidence</label>
                <textarea
                  rows={3}
                  required
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Provide rights holder contact and details..."
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportSongTarget(null)}
                  className="px-4 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto px-4 py-3 rounded-xl text-xs font-medium shadow-xl border backdrop-blur-md ${
                t.tone === 'error'
                  ? 'bg-rose-950/90 text-rose-100 border-rose-500/40'
                  : t.tone === 'success'
                    ? 'bg-emerald-950/90 text-emerald-100 border-emerald-500/40'
                    : 'bg-[#121A30]/95 text-slate-100 border-violet-500/30'
              }`}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}
    </>
  );
};
