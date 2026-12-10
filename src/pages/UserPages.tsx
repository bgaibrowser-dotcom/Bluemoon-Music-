import React, { useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Crown,
  Download,
  Heart,
  History,
  Library,
  ListMusic,
  LogOut,
  Play,
  Plus,
  Share2,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { SongRow } from '../components/SongRow.tsx';
import { useApp } from '../context/AppContext.tsx';
import { logOutUser } from '../lib/firebase.ts';
import {
  deletePlaylist,
  fetchPayments,
  fetchPlaylistItems,
  removeSongFromPlaylist,
  submitPaymentRequest,
  updatePlaylistMeta,
  updateUserProfileSettings,
} from '../lib/firestoreService.ts';
import type { PaymentRecord, PlaylistItem, Song } from '../types/music.ts';

export const UserPages: React.FC = () => {
  const {
    route,
    navigate,
    songs,
    playlists,
    favoriteIds,
    history,
    downloads,
    notifications,
    firebaseUser,
    userProfile,
    isAdmin,
    isPremiumUser,
    setAuthModalOpen,
    createUserPlaylist,
    playSong,
    handleRemoveDownload,
    setShareTarget,
    selectedEntityId,
    setSelectedEntityId,
    reloadCatalogData,
    refreshUserProfile,
    pushToast,
  } = useApp();

  // Playlist Detail State
  const [playlistItems, setPlaylistItems] = useState<PlaylistItem[]>([]);
  const [newPlTitle, setNewPlTitle] = useState('');
  const [newPlDesc, setNewPlDesc] = useState('');
  const [newPlPublic, setNewPlPublic] = useState(true);

  // Profile State
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [photoURL, setPhotoURL] = useState(userProfile?.photoURL || '');
  const [notifyNewReleases, setNotifyNewReleases] = useState(userProfile?.notifyNewReleases ?? true);
  const [notifyFeatured, setNotifyFeatured] = useState(userProfile?.notifyFeatured ?? true);
  const [notifyAnnouncements, setNotifyAnnouncements] = useState(userProfile?.notifyAnnouncements ?? true);

  // Plans / Payment Verification State
  const [selectedPlan, setSelectedPlan] = useState<'premium_monthly' | 'premium_yearly'>('premium_monthly');
  const [txnRef, setTxnRef] = useState('');
  const [gateway, setGateway] = useState('UPI (Manual Verification)');
  const [userPayments, setUserPayments] = useState<PaymentRecord[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setDisplayName(userProfile.displayName);
      setPhotoURL(userProfile.photoURL || '');
      setNotifyNewReleases(userProfile.notifyNewReleases);
      setNotifyFeatured(userProfile.notifyFeatured);
      setNotifyAnnouncements(userProfile.notifyAnnouncements);
    }
  }, [userProfile]);

  useEffect(() => {
    if (route === '/playlists' && selectedEntityId) {
      fetchPlaylistItems(selectedEntityId)
        .then(setPlaylistItems)
        .catch(() => setPlaylistItems([]));
    }
  }, [route, selectedEntityId]);

  useEffect(() => {
    if (route === '/plans' && firebaseUser?.emailVerified) {
      fetchPayments(firebaseUser.uid, false)
        .then(setUserPayments)
        .catch(() => setUserPayments([]));
    }
  }, [route, firebaseUser]);

  const songById = new Map<string, Song>(songs.map((s) => [s.id, s]));
  const favoriteSongs = songs.filter((s) => favoriteIds.has(s.id));
  const recentSongs = history
    .map((h) => songById.get(h.songId))
    .filter((s): s is Song => Boolean(s));
  const downloadedSongs = downloads
    .map((d) => ({ record: d, song: songById.get(d.songId) }))
    .filter((item): item is { record: typeof item.record; song: Song } => Boolean(item.song));

  const requireVerifiedSignIn = (title: string, desc: string) => (
    <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-8 text-center max-w-lg mx-auto my-8">
      <h1 className="text-2xl font-bold font-display mb-2">{title}</h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">{desc}</p>
      <button
        type="button"
        onClick={() => setAuthModalOpen(true)}
        className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold"
      >
        Sign In / Create Account
      </button>
    </div>
  );

  // ================= MY LIBRARY =================
  if (route === '/library') {
    if (!firebaseUser?.emailVerified) {
      return requireVerifiedSignIn(
        'My Library',
        'Sign in to sync your personal playlists, favorite songs, recently played history, and authorized downloads.',
      );
    }
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display flex items-center gap-2">
            <Library className="w-6 h-6 text-violet-500" />
            My Library
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Your synced playlists, saved favorites, history, and offline tracks
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { route: '/playlists' as const, label: 'My Playlists', count: playlists.filter((p) => p.ownerId === firebaseUser.uid).length, icon: ListMusic },
            { route: '/favorites' as const, label: 'Favorites', count: favoriteSongs.length, icon: Heart },
            { route: '/recent' as const, label: 'Recently Played', count: recentSongs.length, icon: History },
            { route: '/downloads' as const, label: 'Downloaded Music', count: downloadedSongs.length, icon: Download },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.route}
                type="button"
                onClick={() => navigate(card.route)}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5 text-left hover:border-violet-500/40 transition-colors"
              >
                <Icon className="w-5 h-5 text-violet-500 mb-3" />
                <div className="text-2xl font-bold font-mono-tabular">{card.count}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{card.label}</div>
              </button>
            );
          })}
        </div>

        {favoriteSongs.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-lg font-bold font-display">Saved Favorites</h2>
            {favoriteSongs.slice(0, 6).map((s, idx) => (
              <SongRow key={s.id} song={s} index={idx} queueContext={favoriteSongs} />
            ))}
          </section>
        )}
      </div>
    );
  }

  // ================= MY PLAYLISTS =================
  if (route === '/playlists') {
    const selectedPl = selectedEntityId ? playlists.find((p) => p.id === selectedEntityId) : null;

    if (selectedPl) {
      const plSongs = playlistItems
        .map((it) => ({ item: it, song: songById.get(it.songId) }))
        .filter((x): x is { item: PlaylistItem; song: Song } => Boolean(x.song));
      const isOwner = firebaseUser?.uid === selectedPl.ownerId;

      return (
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => setSelectedEntityId(null)}
            className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
          >
            ← All Playlists
          </button>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {selectedPl.isPublic ? 'Public Playlist' : 'Private Playlist'} · Curated by {selectedPl.ownerName}
              </div>
              <h1 className="text-2xl md:text-3xl font-bold font-display mt-1">{selectedPl.title}</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{selectedPl.description}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {plSongs.length > 0 && (
                <button
                  type="button"
                  onClick={() => playSong(plSongs[0].song, plSongs.map((x) => x.song))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Play Playlist
                </button>
              )}
              {selectedPl.isPublic && (
                <button
                  type="button"
                  onClick={() =>
                    setShareTarget({
                      kind: 'playlist',
                      id: selectedPl.id,
                      title: selectedPl.title,
                      subtitle: `${selectedPl.songCount} tracks · BLUEMOON MUSIC`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Share
                </button>
              )}
              {isOwner && (
                <>
                  <button
                    type="button"
                    onClick={async () => {
                      await updatePlaylistMeta(selectedPl.id, { isPublic: !selectedPl.isPublic });
                      await reloadCatalogData();
                      pushToast(`Playlist visibility updated`, 'success');
                    }}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-medium"
                  >
                    Make {selectedPl.isPublic ? 'Private' : 'Public'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deletePlaylist(selectedPl.id);
                      await reloadCatalogData();
                      setSelectedEntityId(null);
                      pushToast('Playlist deleted', 'info');
                    }}
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                    aria-label="Delete playlist"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {plSongs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-8 text-center text-sm text-slate-500">
              This playlist has no tracks yet. Click the menu button on any song card to add tracks here.
            </div>
          ) : (
            <div className="space-y-1">
              {plSongs.map(({ item, song }, idx) => (
                <div key={item.id} className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <SongRow song={song} index={idx} queueContext={plSongs.map((x) => x.song)} />
                  </div>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={async () => {
                        await removeSongFromPlaylist(selectedPl.id, item.id, selectedPl.songCount);
                        setPlaylistItems((prev) => prev.filter((p) => p.id !== item.id));
                        await reloadCatalogData();
                        pushToast('Removed track from playlist', 'info');
                      }}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-500"
                      aria-label="Remove from playlist"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    const ownPls = playlists.filter((p) => p.ownerId === firebaseUser?.uid);
    const publicPls = playlists.filter((p) => p.isPublic && p.ownerId !== firebaseUser?.uid);

    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display">My Playlists</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Create personal or public shareable playlists synced to your account.
          </p>
        </div>

        {firebaseUser?.emailVerified ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newPlTitle.trim()) return;
              setBusy(true);
              try {
                await createUserPlaylist(newPlTitle.trim(), newPlDesc.trim(), newPlPublic);
                setNewPlTitle('');
                setNewPlDesc('');
              } finally {
                setBusy(false);
              }
            }}
            className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-4">
              <label className="block text-xs font-medium mb-1">Playlist Title</label>
              <input
                type="text"
                required
                value={newPlTitle}
                onChange={(e) => setNewPlTitle(e.target.value)}
                placeholder="e.g., Assamese Monsoon Mix"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-xs font-medium mb-1">Description</label>
              <input
                type="text"
                value={newPlDesc}
                onChange={(e) => setNewPlDesc(e.target.value)}
                placeholder="Optional mood or notes"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
              />
            </div>
            <div className="md:col-span-2 flex items-center h-10">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={newPlPublic}
                  onChange={(e) => setNewPlPublic(e.target.checked)}
                />
                Public link
              </label>
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                Create
              </button>
            </div>
          </form>
        ) : (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-5 flex items-center justify-between gap-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Sign in to create and manage your own playlists.
            </p>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold shrink-0"
            >
              Sign In
            </button>
          </div>
        )}

        {ownPls.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-display">Your Playlists</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {ownPls.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => setSelectedEntityId(pl.id)}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5 text-left hover:border-violet-500/40 transition-colors"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {pl.isPublic ? 'Public' : 'Private'} · <span className="font-mono-tabular">{pl.songCount}</span> tracks
                  </div>
                  <div className="text-base font-bold font-display mt-1 truncate">{pl.title}</div>
                  <div className="text-xs text-slate-500 mt-1 truncate">{pl.description || 'Personal playlist'}</div>
                </button>
              ))}
            </div>
          </section>
        )}

        {publicPls.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold font-display">Public Community Playlists</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {publicPls.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => setSelectedEntityId(pl.id)}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5 text-left hover:border-violet-500/40 transition-colors"
                >
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    By {pl.ownerName} · <span className="font-mono-tabular">{pl.songCount}</span> tracks
                  </div>
                  <div className="text-base font-bold font-display mt-1 truncate">{pl.title}</div>
                  <div className="text-xs text-slate-500 mt-1 truncate">{pl.description || 'Public collection'}</div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // ================= FAVORITES =================
  if (route === '/favorites') {
    if (!firebaseUser?.emailVerified) {
      return requireVerifiedSignIn('Favorites', 'Sign in to save and access your favorite songs across devices.');
    }
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold font-display">Favorites</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              <span className="font-mono-tabular">{favoriteSongs.length}</span> loved tracks
            </p>
          </div>
          {favoriteSongs.length > 0 && (
            <button
              type="button"
              onClick={() => playSong(favoriteSongs[0], favoriteSongs)}
              className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
            >
              Play Favorites
            </button>
          )}
        </div>
        {favoriteSongs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-10 text-center text-sm text-slate-500">
            No favorite songs yet. Click the heart icon on any track to save it here.
          </div>
        ) : (
          <div className="space-y-1">
            {favoriteSongs.map((s, idx) => (
              <SongRow key={s.id} song={s} index={idx} queueContext={favoriteSongs} />
            ))}
          </div>
        )}
      </div>
    );
  }

  // ================= RECENTLY PLAYED =================
  if (route === '/recent') {
    if (!firebaseUser?.emailVerified) {
      return requireVerifiedSignIn('Recently Played', 'Sign in to track and resume your listening history.');
    }
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display">Recently Played</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Your last <span className="font-mono-tabular">{recentSongs.length}</span> listening sessions
          </p>
        </div>
        {recentSongs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-10 text-center text-sm text-slate-500">
            Play any track to begin building your listening history.
          </div>
        ) : (
          <div className="space-y-1">
            {recentSongs.map((s, idx) => (
              <SongRow key={`${s.id}_${idx}`} song={s} index={idx} queueContext={recentSongs} />
            ))}
          </div>
        )}
      </div>
    );
  }

  // ================= DOWNLOADED MUSIC =================
  if (route === '/downloads') {
    if (!firebaseUser?.emailVerified) {
      return requireVerifiedSignIn(
        'Downloaded Music',
        'Sign in to download authorized public-domain, Creative Commons, and original BLUEMOON tracks.',
      );
    }
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-display">Downloaded Music (Authorized Only)</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Only tracks with verified Public Domain, Creative Commons, or BLUEMOON Original licenses are eligible for download.
          </p>
        </div>
        {downloadedSongs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-10 text-center text-sm text-slate-500">
            No downloaded tracks recorded yet. Use the download icon on any authorized track.
          </div>
        ) : (
          <div className="space-y-2">
            {downloadedSongs.map(({ record, song }, idx) => (
              <div key={song.id} className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <SongRow song={song} index={idx} queueContext={downloadedSongs.map((d) => d.song)} />
                </div>
                <span className="hidden sm:inline text-[11px] font-mono-tabular text-emerald-500 shrink-0">
                  {record.licenseStatus}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveDownload(song.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-500"
                  aria-label="Remove download record"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ================= USER PROFILE =================
  if (route === '/profile') {
    if (!firebaseUser?.emailVerified || !userProfile) {
      return requireVerifiedSignIn('User Profile', 'Sign in to view and manage your BLUEMOON MUSIC account.');
    }

    return (
      <div className="max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold font-display flex items-center gap-2">
              <User className="w-6 h-6 text-violet-500" />
              User Profile & Settings
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {userProfile.email} · Plan: {userProfile.subscriptionPlan}
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logOutUser();
              pushToast('Signed out', 'info');
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-rose-500/10 hover:text-rose-500"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>

        {isAdmin && (
          <div className="rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-violet-500 shrink-0" />
              <div className="text-xs">
                <div className="font-semibold text-slate-900 dark:text-white">Administrator Privileges Active</div>
                <div className="text-slate-500 dark:text-slate-300">You can manage catalog songs, users, licenses, ads, and payments.</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold shrink-0"
            >
              Open Admin Panel
            </button>
          </div>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await updateUserProfileSettings(firebaseUser.uid, {
                displayName: displayName.trim() || userProfile.displayName,
                photoURL: photoURL.trim(),
                notifyNewReleases,
                notifyFeatured,
                notifyAnnouncements,
              });
              await refreshUserProfile();
              pushToast('Profile settings saved', 'success');
            } catch {
              pushToast('Could not update profile.', 'error');
            } finally {
              setBusy(false);
            }
          }}
          className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">Display Name</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Profile Picture URL (optional HTTPS)</label>
            <input
              type="url"
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Notification Preferences</div>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={notifyNewReleases} onChange={(e) => setNotifyNewReleases(e.target.checked)} />
              New Releases alerts
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={notifyFeatured} onChange={(e) => setNotifyFeatured(e.target.checked)} />
              Featured music & playlists
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={notifyAnnouncements} onChange={(e) => setNotifyAnnouncements(e.target.checked)} />
              Platform announcements
            </label>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
          >
            Save Profile
          </button>
        </form>
      </div>
    );
  }

  // ================= NOTIFICATIONS =================
  if (route === '/notifications') {
    return (
      <div className="max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold font-display flex items-center gap-2">
              <Bell className="w-6 h-6 text-violet-500" />
              Notifications
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Release updates, featured collections, and platform announcements
            </p>
          </div>
          {firebaseUser?.emailVerified && (
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
            >
              Manage Preferences
            </button>
          )}
        </div>

        <div className="space-y-3">
          {notifications.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6">
              <div className="text-sm font-semibold">Welcome to BLUEMOON MUSIC</div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Explore over 720 authorized Assamese, Hindi, English, Bengali, and global tracks. New release alerts posted by the editorial desk appear here.
              </p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5"
              >
                <div className="text-[11px] text-violet-500 font-medium">
                  {n.category.replace('_', ' ')} · <span className="font-mono-tabular">{n.createdAt.slice(0, 10)}</span>
                </div>
                <h3 className="text-base font-semibold mt-1">{n.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // ================= SUBSCRIPTION PLANS =================
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold font-display flex items-center gap-2">
          <Crown className="w-6 h-6 text-violet-500" />
          Subscription Plans
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Free-first streaming at launch. Premium plans require verified payment confirmation before activation.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Free Plan */}
        <div className="rounded-2xl border border-violet-500/40 bg-white dark:bg-[#0D1324] p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-violet-500 mb-1">Active Launch Plan</div>
            <h2 className="text-xl font-bold font-display">Free Listener</h2>
            <div className="text-3xl font-bold font-mono-tabular mt-3">₹0<span className="text-xs font-normal text-slate-500"> / forever</span></div>
            <ul className="mt-5 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> Full 720+ authorized catalog access</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> Personal & public playlists</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> Authorized CC/PD downloads</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> Ad-supported standard streaming</li>
            </ul>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-white/10 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {!isPremiumUser ? 'Your Current Active Plan' : 'Included Base Tier'}
          </div>
        </div>

        {/* Premium Monthly */}
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500 mb-1">For Dedicated Listeners</div>
            <h2 className="text-xl font-bold font-display">Premium Monthly</h2>
            <div className="text-3xl font-bold font-mono-tabular mt-3">₹99<span className="text-xs font-normal text-slate-500"> / month</span></div>
            <ul className="mt-5 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-violet-500 shrink-0" /> Ad-free listening experience</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-violet-500 shrink-0" /> High-bitrate studio stream priority</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-violet-500 shrink-0" /> Supporter badge for independent Assamese artists</li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => setSelectedPlan('premium_monthly')}
            className={`mt-6 w-full py-2.5 rounded-xl text-xs font-semibold ${
              selectedPlan === 'premium_monthly'
                ? 'bg-violet-600 text-white'
                : 'border border-slate-200 dark:border-white/15'
            }`}
          >
            Select Monthly Plan
          </button>
        </div>

        {/* Premium Yearly */}
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500 mb-1">Best Annual Value</div>
            <h2 className="text-xl font-bold font-display">Premium Yearly</h2>
            <div className="text-3xl font-bold font-mono-tabular mt-3">₹899<span className="text-xs font-normal text-slate-500"> / year</span></div>
            <ul className="mt-5 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-violet-500 shrink-0" /> All Monthly benefits for 12 months</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-violet-500 shrink-0" /> Save 24% compared to monthly billing</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-violet-500 shrink-0" /> Priority early access to regional exclusives</li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => setSelectedPlan('premium_yearly')}
            className={`mt-6 w-full py-2.5 rounded-xl text-xs font-semibold ${
              selectedPlan === 'premium_yearly'
                ? 'bg-violet-600 text-white'
                : 'border border-slate-200 dark:border-white/15'
            }`}
          >
            Select Yearly Plan
          </button>
        </div>
      </div>

      {/* Transparent Payment Verification Submission */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6 max-w-2xl">
        <h3 className="text-base font-bold font-display mb-1">
          Submit Payment Verification Request ({selectedPlan === 'premium_monthly' ? '₹99/mo' : '₹899/yr'})
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Payments are verified by the Admin billing desk (or configured Razorpay/UPI gateway) before activating Premium status. No fake instant activation is performed.
        </p>

        {!firebaseUser?.emailVerified ? (
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold"
          >
            Sign In to Submit Request
          </button>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!txnRef.trim()) return;
              setBusy(true);
              try {
                await submitPaymentRequest({
                  userId: firebaseUser.uid,
                  userEmail: firebaseUser.email || '',
                  plan: selectedPlan,
                  amountInr: selectedPlan === 'premium_monthly' ? 99 : 899,
                  gateway,
                  transactionRef: txnRef.trim(),
                });
                const updated = await fetchPayments(firebaseUser.uid, false);
                setUserPayments(updated);
                setTxnRef('');
                pushToast('Payment reference submitted as Pending Verification.', 'success');
              } catch {
                pushToast('Could not submit payment reference.', 'error');
              } finally {
                setBusy(false);
              }
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Payment Method / Gateway</label>
                <select
                  value={gateway}
                  onChange={(e) => setGateway(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
                >
                  <option>UPI (Manual Verification)</option>
                  <option>Razorpay Gateway (Future)</option>
                  <option>Bank Transfer / NEFT</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">UPI / Gateway Transaction Reference ID</label>
                <input
                  type="text"
                  required
                  value={txnRef}
                  onChange={(e) => setTxnRef(e.target.value)}
                  placeholder="e.g., UTR41239847123"
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
            >
              Submit for Verification
            </button>
          </form>
        )}

        {userPayments.length > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-white/10">
            <h4 className="text-xs font-semibold mb-2">Your Payment Verification History</h4>
            <div className="space-y-2">
              {userPayments.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03]">
                  <span className="font-mono-tabular">
                    {p.plan} · ₹{p.amountInr} · Ref: {p.transactionRef}
                  </span>
                  <span
                    className={`font-semibold ${
                      p.status === 'verified'
                        ? 'text-emerald-500'
                        : p.status === 'rejected'
                          ? 'text-rose-500'
                          : 'text-amber-500'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
