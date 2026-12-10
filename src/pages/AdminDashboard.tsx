import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Copyright,
  CreditCard,
  Download,
  ListMusic,
  Megaphone,
  Music,
  Plus,
  Search,
  Settings,
  Shield,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatDuration } from '../lib/audioEngine.ts';
import { downloadCsvFile, exportSongsToCsv, parseSongsFromCsv } from '../lib/csvUtils.ts';
import {
  createNotification,
  deleteCloudSong,
  deletePlaylist,
  fetchAdminCopyrightReports,
  fetchAdminFeedback,
  fetchAdminLicenses,
  fetchAllUsersAdmin,
  fetchDailyAnalyticsAdmin,
  fetchPayments,
  importSongsBatchToCloud,
  resolveFeedbackStatus,
  saveAdminLicense,
  saveAdvertisementSlot,
  saveCloudAlbum,
  saveCloudArtist,
  saveCloudSong,
  saveSiteSettings,
  saveTaxonomy,
  updateCopyrightReportStatus,
  updatePlaylistMeta,
  updateUserRoleOrStatusAdmin,
  verifyOrRejectPayment,
} from '../lib/firestoreService.ts';
import type {
  AdvertisementSlot,
  CopyrightLicense,
  CopyrightReport,
  DailyAnalytics,
  FeedbackEntry,
  LicenseStatus,
  PaymentRecord,
  SiteSettings,
  Song,
  UserAccount,
} from '../types/music.ts';

type AdminTab =
  | 'overview'
  | 'music'
  | 'users'
  | 'playlists'
  | 'ads'
  | 'subscriptions'
  | 'copyright'
  | 'analytics'
  | 'settings';

export const AdminDashboard: React.FC = () => {
  const {
    isAdmin,
    firebaseUser,
    setAuthModalOpen,
    allSongsAdmin,
    artists,
    albums,
    genres,
    languages,
    playlists,
    advertisements,
    siteSettings,
    reloadCatalogData,
    pushToast,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [songSearch, setSongSearch] = useState('');
  const [langFilter, setLangFilter] = useState('All');
  const [adminPage, setAdminPage] = useState(1);

  // Cloud Admin Data
  const [usersList, setUsersList] = useState<UserAccount[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [paymentsList, setPaymentsList] = useState<PaymentRecord[]>([]);
  const [licensesList, setLicensesList] = useState<CopyrightLicense[]>([]);
  const [reportsList, setReportsList] = useState<CopyrightReport[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackEntry[]>([]);
  const [analyticsList, setAnalyticsList] = useState<DailyAnalytics[]>([]);

  // Song Editor Modal / Form
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [songModalOpen, setSongModalOpen] = useState(false);

  // Taxonomy & Artist/Album Quick Add
  const [newArtistName, setNewArtistName] = useState('');
  const [newArtistLang, setNewArtistLang] = useState('Assamese');
  const [newAlbumTitle, setNewAlbumTitle] = useState('');
  const [newAlbumArtist, setNewAlbumArtist] = useState('');
  const [newTaxonomyName, setNewTaxonomyName] = useState('');
  const [newTaxonomyKind, setNewTaxonomyKind] = useState<'genres' | 'languages'>('genres');

  // Ad Form
  const [adPlacement, setAdPlacement] = useState<AdvertisementSlot['placement']>('homepage');
  const [adTitle, setAdTitle] = useState('');
  const [adBody, setAdBody] = useState('');
  const [adLink, setAdLink] = useState('');
  const [adSlotId, setAdSlotId] = useState('');
  const [adActive, setAdActive] = useState(true);

  // License Form
  const [licSongId, setLicSongId] = useState('');
  const [licSongTitle, setLicSongTitle] = useState('');
  const [licOwner, setLicOwner] = useState('');
  const [licType, setLicType] = useState('CC-BY-4.0');
  const [licDocRef, setLicDocRef] = useState('');

  // Notification Broadcast Form
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');
  const [notifCat, setNotifCat] = useState<'new_release' | 'featured' | 'announcement'>('announcement');

  // Website Settings Form
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(siteSettings);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSettingsForm(siteSettings);
  }, [siteSettings]);

  const loadAdminRecords = async () => {
    if (!isAdmin) return;
    const [u, p, l, r, f, a] = await Promise.all([
      fetchAllUsersAdmin().catch(() => []),
      fetchPayments(undefined, true).catch(() => []),
      fetchAdminLicenses().catch(() => []),
      fetchAdminCopyrightReports().catch(() => []),
      fetchAdminFeedback().catch(() => []),
      fetchDailyAnalyticsAdmin().catch(() => []),
    ]);
    setUsersList(u);
    setPaymentsList(p);
    setLicensesList(l);
    setReportsList(r);
    setFeedbackList(f);
    setAnalyticsList(a);
  };

  useEffect(() => {
    if (isAdmin) {
      loadAdminRecords();
    }
  }, [isAdmin]);

  const filteredSongs = useMemo(() => {
    const q = songSearch.trim().toLowerCase();
    return allSongsAdmin.filter((s) => {
      if (langFilter !== 'All' && s.language !== langFilter) return false;
      if (!q) return true;
      return (
        s.id.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q) ||
        s.album.toLowerCase().includes(q) ||
        s.copyrightOwner.toLowerCase().includes(q)
      );
    });
  }, [allSongsAdmin, songSearch, langFilter]);

  const pageSize = 25;
  const totalPages = Math.max(1, Math.ceil(filteredSongs.length / pageSize));
  const pagedSongs = filteredSongs.slice((adminPage - 1) * pageSize, adminPage * pageSize);

  // Server-side RBAC Gate UI
  if (!firebaseUser || !firebaseUser.emailVerified || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto my-12 rounded-2xl border border-rose-500/30 bg-white dark:bg-[#0D1324] p-8 text-center">
        <Shield className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h1 className="text-2xl font-bold font-display">Restricted Admin Dashboard</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 mb-5">
          Access to <strong>/admin</strong> requires verified administrator credentials enforced by
          server-side Firestore security rules.
        </p>
        {!firebaseUser ? (
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
          >
            Sign In as Administrator
          </button>
        ) : (
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Signed in as <strong>{firebaseUser.email}</strong> (standard listener role).
          </div>
        )}
      </div>
    );
  }

  const totalSessions = analyticsList.reduce((acc, d) => acc + d.sessions, 0);
  const totalVisits = analyticsList.reduce((acc, d) => acc + d.visits, 0);
  const topSongs = [...allSongsAdmin].sort((a, b) => b.playCount - a.playCount).slice(0, 6);

  const openNewSongModal = () => {
    setEditingSong({
      id: `BM_CLOUD_${Date.now()}`,
      title: '',
      artist: '',
      album: '',
      language: 'Assamese',
      genre: 'Folk & Bihu',
      category: 'Music',
      durationSec: 210,
      releaseDate: new Date().toISOString().slice(0, 10),
      artworkUrl: '',
      audioUrl: '',
      lyrics: '',
      copyrightOwner: 'BLUEMOON CK ENTERPRISES (Original)',
      licenseStatus: 'original_licensed',
      isFeatured: false,
      isTrending: false,
      isActive: true,
      playCount: 0,
    });
    setSongModalOpen(true);
  };

  const handleSaveSongForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSong) return;
    if (!editingSong.copyrightOwner.trim()) {
      pushToast('Copyright owner is required before publishing.', 'error');
      return;
    }
    if (editingSong.isActive && editingSong.licenseStatus === 'pending_review') {
      pushToast('Cannot publish active track while license status is Pending Review.', 'error');
      return;
    }
    setBusy(true);
    try {
      await saveCloudSong(
        {
          ...editingSong,
          audioUrl: editingSong.audioUrl.trim() || `bluemoon://synth/${editingSong.id}`,
        },
        !allSongsAdmin.some((s) => s.id === editingSong.id && s.source === 'cloud'),
      );
      await reloadCatalogData();
      setSongModalOpen(false);
      pushToast(`Saved "${editingSong.title}" to Firestore catalog`, 'success');
    } catch {
      pushToast('Failed to save song to Firestore.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      pushToast('CSV file exceeds 2 MB safety limit.', 'error');
      return;
    }
    const text = await file.text();
    const { songs: parsed, errors } = parseSongsFromCsv(text);
    if (errors.length > 0) {
      pushToast(errors[0], 'error');
    }
    if (parsed.length === 0) return;
    setBusy(true);
    try {
      const count = await importSongsBatchToCloud(parsed);
      await reloadCatalogData();
      pushToast(`Imported ${count} authorized song records into Firestore`, 'success');
    } catch {
      pushToast('CSV batch import failed.', 'error');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const TABS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: Shield },
    { id: 'music', label: 'Music (700+)', icon: Music },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'playlists', label: 'Playlists', icon: ListMusic },
    { id: 'ads', label: 'Ads', icon: Megaphone },
    { id: 'subscriptions', label: 'Subscriptions', icon: CreditCard },
    { id: 'copyright', label: 'Copyright', icon: Copyright },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-violet-500">Secure Admin Control Plane (/admin)</p>
          <h1 className="text-2xl md:text-3xl font-bold font-display">BLUEMOON MUSIC Admin Dashboard</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const csv = exportSongsToCsv(allSongsAdmin);
              downloadCsvFile(`bluemoon_catalog_${new Date().toISOString().slice(0, 10)}.csv`, csv);
              pushToast(`Exported ${allSongsAdmin.length} tracks to CSV`, 'success');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export CSV ({allSongsAdmin.length})
          </button>
          <button
            type="button"
            onClick={openNewSongModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Song
          </button>
        </div>
      </div>

      {/* Admin Sub-navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-violet-600 text-white'
                  : 'bg-white dark:bg-[#0D1324] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-violet-500/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* A. OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Registered Users', val: usersList.length },
              { label: 'Catalog Songs', val: allSongsAdmin.length },
              { label: 'Artists', val: artists.length },
              { label: 'Albums', val: albums.length },
              { label: 'Playlists', val: playlists.length },
              { label: 'Listening Sessions', val: totalSessions },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-4"
              >
                <div className="text-2xl font-bold font-mono-tabular">{stat.val}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5">
              <h2 className="text-base font-bold font-display mb-3">Top Catalog Tracks</h2>
              <div className="space-y-2">
                {topSongs.map((s) => (
                  <div key={s.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 dark:border-white/5 last:border-0">
                    <span className="truncate font-medium">{s.title} — {s.artist}</span>
                    <span className="font-mono-tabular text-slate-500">{s.playCount} plays</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5 space-y-3">
              <h2 className="text-base font-bold font-display">Broadcast Platform Notification</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!notifTitle.trim() || !notifMsg.trim()) return;
                  await createNotification({
                    title: notifTitle.trim(),
                    message: notifMsg.trim(),
                    category: notifCat,
                    targetUid: 'all',
                  });
                  setNotifTitle('');
                  setNotifMsg('');
                  await reloadCatalogData();
                  pushToast('Announcement published to all listeners', 'success');
                }}
                className="space-y-2.5"
              >
                <input
                  type="text"
                  required
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="Notification headline"
                  className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
                />
                <textarea
                  rows={2}
                  required
                  value={notifMsg}
                  onChange={(e) => setNotifMsg(e.target.value)}
                  placeholder="Announcement details..."
                  className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
                />
                <div className="flex items-center justify-between">
                  <select
                    value={notifCat}
                    onChange={(e) => setNotifCat(e.target.value as typeof notifCat)}
                    className="px-3 py-1.5 rounded-lg text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
                  >
                    <option value="announcement">Announcement</option>
                    <option value="new_release">New Release</option>
                    <option value="featured">Featured Music</option>
                  </select>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold"
                  >
                    Publish Notice
                  </button>
                </div>
              </form>
            </div>
          </div>

          {feedbackList.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5">
              <h2 className="text-base font-bold font-display mb-3">Recent User Feedback & Support</h2>
              <div className="space-y-2">
                {feedbackList.slice(0, 6).map((fb) => (
                  <div key={fb.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] text-xs">
                    <div>
                      <span className="font-semibold">{fb.subject}</span> · {fb.name} ({fb.kind})
                      <p className="text-slate-500 mt-0.5">{fb.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await resolveFeedbackStatus(fb.id, fb.status === 'open' ? 'resolved' : 'open');
                        loadAdminRecords();
                      }}
                      className="px-3 py-1 rounded-lg border border-slate-200 dark:border-white/15 font-medium"
                    >
                      {fb.status === 'open' ? 'Mark Resolved' : 'Resolved'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* B. MUSIC MANAGEMENT (700+ CATALOG + CSV + ARTISTS/ALBUMS/TAXONOMY) */}
      {tab === 'music' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={songSearch}
                  onChange={(e) => { setSongSearch(e.target.value); setAdminPage(1); }}
                  placeholder="Search 720+ songs by ID, title, artist, copyright owner..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
                />
              </div>
              <select
                value={langFilter}
                onChange={(e) => { setLangFilter(e.target.value); setAdminPage(1); }}
                className="px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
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

            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-violet-500/40 text-violet-600 dark:text-violet-300 text-xs font-semibold cursor-pointer hover:bg-violet-500/10">
              <Upload className="w-4 h-4" />
              Import CSV
              <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
            </label>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                <tr>
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Title / Artist</th>
                  <th className="py-3 px-4">Language / Genre</th>
                  <th className="py-3 px-4">License & Owner</th>
                  <th className="py-3 px-4">Flags</th>
                  <th className="py-3 px-4 text-right">Duration</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {pagedSongs.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                    <td className="py-2.5 px-4 font-mono-tabular text-slate-500">{s.id}</td>
                    <td className="py-2.5 px-4">
                      <div className="font-semibold text-slate-900 dark:text-white">{s.title}</div>
                      <div className="text-slate-500">{s.artist} · {s.album}</div>
                    </td>
                    <td className="py-2.5 px-4">
                      {s.language} · {s.genre}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium">{s.licenseStatus}</div>
                      <div className="text-slate-500 truncate max-w-[180px]">{s.copyrightOwner}</div>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await saveCloudSong({ ...s, isFeatured: !s.isFeatured }, s.source !== 'cloud');
                            await reloadCatalogData();
                          }}
                          className={`px-2 py-0.5 rounded text-[11px] border ${
                            s.isFeatured ? 'bg-violet-600 text-white border-violet-500' : 'border-slate-300 dark:border-white/15'
                          }`}
                        >
                          Featured
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await saveCloudSong({ ...s, isTrending: !s.isTrending }, s.source !== 'cloud');
                            await reloadCatalogData();
                          }}
                          className={`px-2 py-0.5 rounded text-[11px] border ${
                            s.isTrending ? 'bg-amber-600 text-white border-amber-500' : 'border-slate-300 dark:border-white/15'
                          }`}
                        >
                          Trending
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular">{formatDuration(s.durationSec)}</td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => { setEditingSong(s); setSongModalOpen(true); }}
                          className="text-violet-600 dark:text-violet-400 font-semibold hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (s.source === 'cloud') {
                              await deleteCloudSong(s.id);
                            } else {
                              await saveCloudSong({ ...s, isActive: false }, true);
                            }
                            await reloadCatalogData();
                            pushToast(`Deactivated/removed "${s.title}"`, 'info');
                          }}
                          className="text-rose-500 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Showing page <span className="font-mono-tabular">{adminPage}</span> of{' '}
              <span className="font-mono-tabular">{totalPages}</span> ({filteredSongs.length} tracks)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={adminPage <= 1}
                onClick={() => setAdminPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={adminPage >= totalPages}
                onClick={() => setAdminPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>

          {/* Manage Artists, Albums, Genres & Languages */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newArtistName.trim()) return;
                await saveCloudArtist({
                  id: `art_${Date.now()}`,
                  name: newArtistName.trim(),
                  primaryLanguage: newArtistLang,
                  bio: 'Verified creator on BLUEMOON MUSIC.',
                  verified: true,
                });
                setNewArtistName('');
                await reloadCatalogData();
                pushToast('Artist added', 'success');
              }}
              className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-4 space-y-2.5"
            >
              <h3 className="text-sm font-bold font-display">Add Artist</h3>
              <input
                type="text"
                required
                value={newArtistName}
                onChange={(e) => setNewArtistName(e.target.value)}
                placeholder="Artist name"
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
              />
              <input
                type="text"
                required
                value={newArtistLang}
                onChange={(e) => setNewArtistLang(e.target.value)}
                placeholder="Primary language"
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold">
                Save Artist
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newAlbumTitle.trim() || !newAlbumArtist.trim()) return;
                await saveCloudAlbum({
                  id: `alb_${Date.now()}`,
                  title: newAlbumTitle.trim(),
                  artist: newAlbumArtist.trim(),
                  language: 'Assamese',
                  genre: 'Acoustic',
                  releaseDate: new Date().toISOString().slice(0, 10),
                  artworkUrl: '',
                });
                setNewAlbumTitle('');
                setNewAlbumArtist('');
                await reloadCatalogData();
                pushToast('Album added', 'success');
              }}
              className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-4 space-y-2.5"
            >
              <h3 className="text-sm font-bold font-display">Add Album</h3>
              <input
                type="text"
                required
                value={newAlbumTitle}
                onChange={(e) => setNewAlbumTitle(e.target.value)}
                placeholder="Album title"
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
              />
              <input
                type="text"
                required
                value={newAlbumArtist}
                onChange={(e) => setNewAlbumArtist(e.target.value)}
                placeholder="Artist name"
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold">
                Save Album
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newTaxonomyName.trim()) return;
                await saveTaxonomy(newTaxonomyKind, {
                  id: newTaxonomyName.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
                  name: newTaxonomyName.trim(),
                  description: 'Managed category',
                  isActive: true,
                });
                setNewTaxonomyName('');
                await reloadCatalogData();
                pushToast('Category saved', 'success');
              }}
              className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-4 space-y-2.5"
            >
              <h3 className="text-sm font-bold font-display">Add Genre / Language</h3>
              <select
                value={newTaxonomyKind}
                onChange={(e) => setNewTaxonomyKind(e.target.value as 'genres' | 'languages')}
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
              >
                <option value="genres">Genre ({genres.length})</option>
                <option value="languages">Language ({languages.length})</option>
              </select>
              <input
                type="text"
                required
                value={newTaxonomyName}
                onChange={(e) => setNewTaxonomyName(e.target.value)}
                placeholder="Category name"
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold">
                Add Category
              </button>
            </form>
          </div>
        </div>
      )}

      {/* C. USER MANAGEMENT */}
      {tab === 'users' && (
        <div className="space-y-4">
          <input
            type="search"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search registered users by name or email..."
            className="w-full max-w-md px-4 py-2.5 rounded-xl text-xs bg-white dark:bg-[#0D1324] border border-slate-200 dark:border-white/10"
          />
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                <tr>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {usersList
                  .filter(
                    (u) =>
                      !userSearch.trim() ||
                      u.displayName.toLowerCase().includes(userSearch.toLowerCase()) ||
                      u.email.toLowerCase().includes(userSearch.toLowerCase()),
                  )
                  .map((u) => (
                    <tr key={u.uid}>
                      <td className="py-3 px-4">
                        <div className="font-semibold">{u.displayName}</div>
                        <div className="text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-3 px-4 font-medium">{u.role}</td>
                      <td className="py-3 px-4">{u.status}</td>
                      <td className="py-3 px-4 font-mono-tabular">{u.subscriptionPlan}</td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await updateUserRoleOrStatusAdmin(
                              u,
                              { role: u.role === 'admin' ? 'user' : 'admin' },
                              firebaseUser.uid,
                            );
                            loadAdminRecords();
                            pushToast('Updated user role', 'success');
                          }}
                          className="text-violet-600 dark:text-violet-400 font-semibold hover:underline"
                        >
                          {u.role === 'admin' ? 'Demote' : 'Make Admin'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateUserRoleOrStatusAdmin(
                              u,
                              { status: u.status === 'active' ? 'suspended' : 'active' },
                              firebaseUser.uid,
                            );
                            loadAdminRecords();
                          }}
                          className="text-amber-600 hover:underline"
                        >
                          {u.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* D. PLAYLIST MANAGEMENT */}
      {tab === 'playlists' && (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5 space-y-3">
          <h2 className="text-base font-bold font-display">Public & User Playlists ({playlists.length})</h2>
          {playlists.length === 0 ? (
            <p className="text-xs text-slate-500">No playlists created yet.</p>
          ) : (
            playlists.map((pl) => (
              <div key={pl.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] text-xs">
                <div>
                  <span className="font-semibold">{pl.title}</span> · by {pl.ownerName} ·{' '}
                  <span className="font-mono-tabular">{pl.songCount}</span> tracks ({pl.isPublic ? 'Public' : 'Private'})
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await updatePlaylistMeta(pl.id, { isFeatured: !pl.isFeatured });
                      await reloadCatalogData();
                    }}
                    className={`px-3 py-1 rounded-lg border ${
                      pl.isFeatured ? 'bg-violet-600 text-white border-violet-500' : 'border-slate-300 dark:border-white/15'
                    }`}
                  >
                    {pl.isFeatured ? 'Featured' : 'Feature'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deletePlaylist(pl.id);
                      await reloadCatalogData();
                      pushToast('Playlist removed', 'info');
                    }}
                    className="p-1.5 text-rose-500"
                    aria-label="Remove playlist"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* E. ADVERTISEMENT MANAGEMENT */}
      {tab === 'ads' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await saveAdvertisementSlot({
                id: `ad_${adPlacement}`,
                placement: adPlacement,
                title: adTitle,
                bodyText: adBody,
                linkUrl: adLink,
                adsenseSlotId: adSlotId,
                isActive: adActive,
              });
              await reloadCatalogData();
              pushToast(`Saved ${adPlacement} ad placement`, 'success');
            }}
            className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5 space-y-3"
          >
            <h2 className="text-base font-bold font-display">Configure Ad Placement</h2>
            <select
              value={adPlacement}
              onChange={(e) => setAdPlacement(e.target.value as AdvertisementSlot['placement'])}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
            >
              <option value="header">Header Placement</option>
              <option value="homepage">Homepage Placement</option>
              <option value="footer">Footer Placement</option>
              <option value="banner">General Banner</option>
            </select>
            <input
              type="text"
              required
              value={adTitle}
              onChange={(e) => setAdTitle(e.target.value)}
              placeholder="Campaign or Ad Title"
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
            />
            <input
              type="text"
              value={adBody}
              onChange={(e) => setAdBody(e.target.value)}
              placeholder="Short description text"
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
            />
            <input
              type="url"
              value={adLink}
              onChange={(e) => setAdLink(e.target.value)}
              placeholder="Target HTTPS URL (optional)"
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
            />
            <input
              type="text"
              value={adSlotId}
              onChange={(e) => setAdSlotId(e.target.value)}
              placeholder="Google AdSense Slot ID (e.g., 1234567890)"
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
            />
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={adActive} onChange={(e) => setAdActive(e.target.checked)} />
              Active for Free-tier listeners (hidden for Premium users)
            </label>
            <button type="submit" className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold">
              Save Ad Placement
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5 space-y-3">
            <h2 className="text-base font-bold font-display">Active Placements ({advertisements.length})</h2>
            {advertisements.map((ad) => (
              <div key={ad.id} className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold">{ad.placement.toUpperCase()} · {ad.title}</div>
                  <div className="text-slate-500">{ad.isActive ? 'Visible' : 'Hidden'} · Slot {ad.adsenseSlotId || 'Custom'}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await saveAdvertisementSlot({ ...ad, isActive: !ad.isActive });
                    await reloadCatalogData();
                  }}
                  className="px-3 py-1 rounded-lg border border-slate-200 dark:border-white/15"
                >
                  {ad.isActive ? 'Disable' : 'Enable'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* F. SUBSCRIPTION & PAYMENT VERIFICATION */}
      {tab === 'subscriptions' && (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5 space-y-3">
          <h2 className="text-base font-bold font-display">Payment Verification Queue ({paymentsList.length})</h2>
          {paymentsList.length === 0 ? (
            <p className="text-xs text-slate-500">No payment verification submissions yet.</p>
          ) : (
            paymentsList.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] text-xs">
                <div>
                  <div className="font-semibold">{p.userEmail} · {p.plan} (₹{p.amountInr})</div>
                  <div className="text-slate-500 font-mono-tabular">
                    {p.gateway} · Ref: {p.transactionRef} · Status: {p.status}
                  </div>
                </div>
                {p.status === 'pending_verification' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await verifyOrRejectPayment(p, 'verified');
                        loadAdminRecords();
                        pushToast('Payment verified & Premium subscription activated', 'success');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Verify & Activate
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await verifyOrRejectPayment(p, 'rejected');
                        loadAdminRecords();
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* G. COPYRIGHT MANAGEMENT */}
      {tab === 'copyright' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5 space-y-4">
            <h2 className="text-base font-bold font-display">Record Copyright License</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveAdminLicense({
                  id: `lic_${Date.now()}`,
                  songId: licSongId.trim(),
                  songTitle: licSongTitle.trim(),
                  copyrightOwner: licOwner.trim(),
                  licenseType: licType,
                  documentRef: licDocRef.trim(),
                  status: 'approved',
                });
                setLicSongId('');
                setLicSongTitle('');
                setLicOwner('');
                setLicDocRef('');
                loadAdminRecords();
                pushToast('License record stored', 'success');
              }}
              className="space-y-2.5"
            >
              <input type="text" required value={licSongId} onChange={(e) => setLicSongId(e.target.value)} placeholder="Song ID (e.g., BM_0001)" className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
              <input type="text" required value={licSongTitle} onChange={(e) => setLicSongTitle(e.target.value)} placeholder="Song Title" className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
              <input type="text" required value={licOwner} onChange={(e) => setLicOwner(e.target.value)} placeholder="Copyright Owner" className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
              <input type="text" required value={licType} onChange={(e) => setLicType(e.target.value)} placeholder="License Type (CC-BY-4.0 / Original)" className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
              <input type="text" value={licDocRef} onChange={(e) => setLicDocRef(e.target.value)} placeholder="License Reference / Agreement ID" className="w-full px-3 py-2 rounded-xl text-xs bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold">Save License</button>
            </form>

            <div className="space-y-2 pt-2">
              {licensesList.map((l) => (
                <div key={l.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] text-xs">
                  <strong>{l.songTitle}</strong> ({l.songId}) · {l.copyrightOwner} · {l.licenseType}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5 space-y-3">
            <h2 className="text-base font-bold font-display">Takedown Reports ({reportsList.length})</h2>
            {reportsList.length === 0 ? (
              <p className="text-xs text-slate-500">No open takedown notices.</p>
            ) : (
              reportsList.map((r) => (
                <div key={r.id} className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] text-xs space-y-2">
                  <div className="font-semibold">{r.songTitle} ({r.songId}) — {r.status}</div>
                  <div className="text-slate-500">{r.reason}: {r.details}</div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await updateCopyrightReportStatus(r.id, 'removed');
                        const offending = allSongsAdmin.find((s) => s.id === r.songId);
                        if (offending) {
                          await saveCloudSong({ ...offending, isActive: false }, offending.source !== 'cloud');
                          await reloadCatalogData();
                        }
                        loadAdminRecords();
                        pushToast('Track deactivated and report marked Removed', 'info');
                      }}
                      className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold"
                    >
                      Deactivate Track
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await updateCopyrightReportStatus(r.id, 'dismissed');
                        loadAdminRecords();
                      }}
                      className="px-3 py-1 rounded-lg border border-slate-300 dark:border-white/15"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* H. ANALYTICS */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5">
              <div className="text-xs text-slate-500">Recorded Daily Visits</div>
              <div className="text-3xl font-bold font-mono-tabular mt-1">{totalVisits}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5">
              <div className="text-xs text-slate-500">Verified Listening Sessions</div>
              <div className="text-3xl font-bold font-mono-tabular mt-1">{totalSessions}</div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5">
              <div className="text-xs text-slate-500">Free-Tier Daily Quota Safety</div>
              <div className="text-sm font-semibold mt-2 text-emerald-500">
                Active · Paginated 25-row views & on-demand reads
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5">
            <h2 className="text-base font-bold font-display mb-3">Daily Telemetry Log (Real Events Only)</h2>
            {analyticsList.length === 0 ? (
              <p className="text-xs text-slate-500">No verified sessions logged yet.</p>
            ) : (
              <div className="space-y-2">
                {analyticsList.map((d) => (
                  <div key={d.dateKey} className="flex items-center justify-between text-xs py-2 border-b border-slate-100 dark:border-white/5">
                    <span className="font-mono-tabular">{d.dateKey}</span>
                    <span className="font-mono-tabular">{d.visits} visits · {d.sessions} sessions</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* I. WEBSITE SETTINGS */}
      {tab === 'settings' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await saveSiteSettings(settingsForm);
              await reloadCatalogData();
              pushToast('Website settings updated', 'success');
            } finally {
              setBusy(false);
            }
          }}
          className="max-w-2xl rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6 space-y-4"
        >
          <h2 className="text-lg font-bold font-display">Global Platform Configuration</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Website Title</label>
              <input type="text" required value={settingsForm.siteTitle} onChange={(e) => setSettingsForm({ ...settingsForm, siteTitle: e.target.value })} className="w-full px-3 py-2 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Tagline</label>
              <input type="text" value={settingsForm.tagline} onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })} className="w-full px-3 py-2 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Contact Email</label>
              <input type="email" value={settingsForm.contactEmail} onChange={(e) => setSettingsForm({ ...settingsForm, contactEmail: e.target.value })} className="w-full px-3 py-2 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Location</label>
              <input type="text" value={settingsForm.location} onChange={(e) => setSettingsForm({ ...settingsForm, location: e.target.value })} className="w-full px-3 py-2 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Google AdSense Client ID</label>
              <input type="text" value={settingsForm.adsenseClientId} onChange={(e) => setSettingsForm({ ...settingsForm, adsenseClientId: e.target.value })} placeholder="ca-pub-xxxxxxxxxxxxxxxx" className="w-full px-3 py-2 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Footer Copyright</label>
              <input type="text" value={settingsForm.footerCopyright} onChange={(e) => setSettingsForm({ ...settingsForm, footerCopyright: e.target.value })} className="w-full px-3 py-2 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={settingsForm.adsEnabled} onChange={(e) => setSettingsForm({ ...settingsForm, adsEnabled: e.target.checked })} />
            Enable advertisements for Free-tier listeners
          </label>
          <button type="submit" disabled={busy} className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold">
            Save Website Settings
          </button>
        </form>
      )}

      {/* Add / Edit Song Modal */}
      {songModalOpen && editingSong && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <form
            onSubmit={handleSaveSongForm}
            className="w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-2xl border border-slate-200 dark:border-violet-500/25 bg-white dark:bg-[#0D1324] shadow-2xl overflow-hidden"
          >
            <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-white/10">
              <h3 className="text-base sm:text-lg font-bold font-display truncate pr-2">
                Manage Track ({editingSong.id})
              </h3>
              <button
                type="button"
                onClick={() => setSongModalOpen(false)}
                aria-label="Close track editor"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-medium mb-1">Song Title</label>
                  <input type="text" required value={editingSong.title} onChange={(e) => setEditingSong({ ...editingSong, title: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Artist(s)</label>
                  <input type="text" required value={editingSong.artist} onChange={(e) => setEditingSong({ ...editingSong, artist: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Album</label>
                  <input type="text" required value={editingSong.album} onChange={(e) => setEditingSong({ ...editingSong, album: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Language</label>
                  <input type="text" required value={editingSong.language} onChange={(e) => setEditingSong({ ...editingSong, language: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Genre</label>
                  <input type="text" required value={editingSong.genre} onChange={(e) => setEditingSong({ ...editingSong, genre: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Duration (Seconds)</label>
                  <input type="number" min={1} max={14400} required value={editingSong.durationSec} onChange={(e) => setEditingSong({ ...editingSong, durationSec: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
                </div>
                <div>
                  <label className="block font-medium mb-1">Copyright Owner (Required)</label>
                  <input type="text" required value={editingSong.copyrightOwner} onChange={(e) => setEditingSong({ ...editingSong, copyrightOwner: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
                </div>
                <div>
                  <label className="block font-medium mb-1">License Status</label>
                  <select
                    value={editingSong.licenseStatus}
                    onChange={(e) => setEditingSong({ ...editingSong, licenseStatus: e.target.value as LicenseStatus })}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
                  >
                    <option value="original_licensed">Original Licensed</option>
                    <option value="verified_cc">Creative Commons (Verified)</option>
                    <option value="public_domain">Public Domain</option>
                    <option value="pending_review">Pending Review (Blocks Publishing)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium mb-1">Authorized Audio URL (HTTPS stream or leave blank for built-in synth)</label>
                  <input type="text" value={editingSong.audioUrl} onChange={(e) => setEditingSong({ ...editingSong, audioUrl: e.target.value })} placeholder="https://r2.example.com/track.mp3 or leave blank" className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium mb-1">Authorized Lyrics (optional)</label>
                  <textarea rows={3} value={editingSong.lyrics} onChange={(e) => setEditingSong({ ...editingSong, lyrics: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10" />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                <label className="flex items-center gap-2 min-h-[36px]"><input type="checkbox" checked={editingSong.isFeatured} onChange={(e) => setEditingSong({ ...editingSong, isFeatured: e.target.checked })} /> Featured</label>
                <label className="flex items-center gap-2 min-h-[36px]"><input type="checkbox" checked={editingSong.isTrending} onChange={(e) => setEditingSong({ ...editingSong, isTrending: e.target.checked })} /> Trending</label>
                <label className="flex items-center gap-2 min-h-[36px]"><input type="checkbox" checked={editingSong.isActive} onChange={(e) => setEditingSong({ ...editingSong, isActive: e.target.checked })} /> Active</label>
              </div>
            </div>

            <div className="shrink-0 flex justify-end gap-2 px-5 py-3.5 border-t border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#090E1C]">
              <button type="button" onClick={() => setSongModalOpen(false)} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-medium">Cancel</button>
              <button type="submit" disabled={busy} className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold">Save Track</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
