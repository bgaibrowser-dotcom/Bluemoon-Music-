import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase.ts';
import type {
  AdvertisementSlot,
  Album,
  Artist,
  CopyrightLicense,
  CopyrightReport,
  DailyAnalytics,
  DownloadRecord,
  FeedbackEntry,
  HistoryItem,
  NotificationItem,
  PaymentRecord,
  Playlist,
  PlaylistItem,
  SiteSettings,
  Song,
  SubscriptionRecord,
  TaxonomyItem,
  UserAccount,
} from '../types/music.ts';

function toIso(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return typeof val === 'string' ? val : new Date().toISOString();
}

export async function syncUserAccount(params: {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
}): Promise<UserAccount> {
  const path = `users/${params.uid}`;
  try {
    const userRef = doc(db, 'users', params.uid);
    const snap = await getDoc(userRef);
    const isBootAdmin = params.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;

    if (!snap.exists()) {
      const payload = {
        uid: params.uid,
        email: params.email.slice(0, 254),
        displayName: (params.displayName || params.email.split('@')[0] || 'Listener').slice(0, 100),
        photoURL: (params.photoURL || '').slice(0, 1024),
        role: 'user' as const,
        status: 'active' as const,
        subscriptionPlan: 'free' as const,
        subscriptionStatus: 'active' as const,
        notifyNewReleases: true,
        notifyFeatured: true,
        notifyAnnouncements: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, payload);
      return {
        ...payload,
        role: isBootAdmin ? 'admin' : 'user',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    const data = snap.data();
    let adminExists = isBootAdmin;
    if (!adminExists) {
      try {
        const adminSnap = await getDoc(doc(db, 'admins', params.uid));
        adminExists = adminSnap.exists();
      } catch {
        adminExists = false;
      }
    }

    return {
      uid: data.uid,
      email: data.email,
      displayName: data.displayName,
      photoURL: data.photoURL || '',
      role: adminExists || data.role === 'admin' ? 'admin' : 'user',
      status: data.status || 'active',
      subscriptionPlan: data.subscriptionPlan || 'free',
      subscriptionStatus: data.subscriptionStatus || 'active',
      notifyNewReleases: data.notifyNewReleases ?? true,
      notifyFeatured: data.notifyFeatured ?? true,
      notifyAnnouncements: data.notifyAnnouncements ?? true,
      createdAt: toIso(data.createdAt),
      updatedAt: toIso(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileSettings(
  uid: string,
  updates: Pick<
    UserAccount,
    'displayName' | 'photoURL' | 'notifyNewReleases' | 'notifyFeatured' | 'notifyAnnouncements'
  >,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: updates.displayName.slice(0, 100),
      photoURL: (updates.photoURL || '').slice(0, 1024),
      notifyNewReleases: Boolean(updates.notifyNewReleases),
      notifyFeatured: Boolean(updates.notifyFeatured),
      notifyAnnouncements: Boolean(updates.notifyAnnouncements),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCloudSongs(isAdmin: boolean): Promise<Song[]> {
  const path = 'songs';
  try {
    const q = isAdmin
      ? query(collection(db, 'songs'), limit(250))
      : query(collection(db, 'songs'), where('isActive', '==', true), limit(250));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: data.title,
        artist: data.artist,
        album: data.album,
        language: data.language,
        genre: data.genre,
        category: data.category || 'Music',
        durationSec: data.durationSec || 200,
        releaseDate: data.releaseDate || '2026-01-01',
        artworkUrl: data.artworkUrl || '',
        audioUrl: data.audioUrl || `bluemoon://synth/${d.id}`,
        lyrics: data.lyrics || '',
        copyrightOwner: data.copyrightOwner || 'BLUEMOON CK ENTERPRISES',
        licenseStatus: data.licenseStatus || 'verified_cc',
        isFeatured: Boolean(data.isFeatured),
        isTrending: Boolean(data.isTrending),
        isActive: Boolean(data.isActive),
        playCount: data.playCount || 0,
        source: 'cloud',
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudSong(song: Song, isNew: boolean): Promise<void> {
  const safeId = song.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `songs/${safeId}`;
  try {
    const ref = doc(db, 'songs', safeId);
    const existing = await getDoc(ref);
    const baseData = {
      id: safeId,
      title: song.title.slice(0, 200),
      artist: song.artist.slice(0, 200),
      album: song.album.slice(0, 200),
      language: song.language.slice(0, 64),
      genre: song.genre.slice(0, 64),
      category: (song.category || 'Music').slice(0, 64),
      durationSec: Math.max(1, Math.min(14400, Math.round(song.durationSec || 180))),
      releaseDate: (song.releaseDate || '2026-01-01').slice(0, 32),
      artworkUrl: (song.artworkUrl || '').slice(0, 1024),
      audioUrl: (song.audioUrl || `bluemoon://synth/${safeId}`).slice(0, 1024),
      lyrics: (song.lyrics || '').slice(0, 20000),
      copyrightOwner: song.copyrightOwner.slice(0, 200),
      licenseStatus: song.licenseStatus,
      isFeatured: Boolean(song.isFeatured),
      isTrending: Boolean(song.isTrending),
      isActive: Boolean(song.isActive) && song.licenseStatus !== 'pending_review',
      playCount: Math.max(0, Math.round(song.playCount || 0)),
      updatedAt: serverTimestamp(),
    };

    if (!existing.exists() || isNew) {
      await setDoc(ref, {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, baseData);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function importSongsBatchToCloud(songs: Song[]): Promise<number> {
  const path = 'songs';
  try {
    let imported = 0;
    const chunkSize = 100;
    for (let i = 0; i < songs.length; i += chunkSize) {
      const batch = writeBatch(db);
      const chunk = songs.slice(i, i + chunkSize);
      for (const song of chunk) {
        const safeId = song.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
        const ref = doc(db, 'songs', safeId);
        batch.set(ref, {
          id: safeId,
          title: song.title.slice(0, 200),
          artist: song.artist.slice(0, 200),
          album: song.album.slice(0, 200),
          language: song.language.slice(0, 64),
          genre: song.genre.slice(0, 64),
          category: (song.category || 'Music').slice(0, 64),
          durationSec: Math.max(1, Math.min(14400, Math.round(song.durationSec || 180))),
          releaseDate: (song.releaseDate || '2026-01-01').slice(0, 32),
          artworkUrl: (song.artworkUrl || '').slice(0, 1024),
          audioUrl: (song.audioUrl || `bluemoon://synth/${safeId}`).slice(0, 1024),
          lyrics: (song.lyrics || '').slice(0, 20000),
          copyrightOwner: song.copyrightOwner.slice(0, 200),
          licenseStatus: song.licenseStatus,
          isFeatured: Boolean(song.isFeatured),
          isTrending: Boolean(song.isTrending),
          isActive: Boolean(song.isActive) && song.licenseStatus !== 'pending_review',
          playCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        imported++;
      }
      await batch.commit();
    }
    return imported;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudSong(songId: string): Promise<void> {
  const path = `songs/${songId}`;
  try {
    await deleteDoc(doc(db, 'songs', songId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchFavorites(uid: string): Promise<string[]> {
  const path = `users/${uid}/favorites`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'favorites'), limit(250)));
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleFavoriteSong(uid: string, songId: string, add: boolean): Promise<void> {
  const path = `users/${uid}/favorites/${songId}`;
  try {
    const ref = doc(db, 'users', uid, 'favorites', songId);
    if (add) {
      await setDoc(ref, {
        userId: uid,
        songId,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(ref);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchHistory(uid: string): Promise<HistoryItem[]> {
  const path = `users/${uid}/history`;
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'history'), orderBy('playedAt', 'desc'), limit(50)),
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        songId: data.songId,
        title: data.title || '',
        artist: data.artist || '',
        playedAt: toIso(data.playedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordListeningHistory(uid: string, song: Song): Promise<void> {
  const histId = `h_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${uid}/history/${histId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'history', histId), {
      userId: uid,
      songId: song.id,
      title: song.title.slice(0, 200),
      artist: song.artist.slice(0, 200),
      playedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchDownloads(uid: string): Promise<DownloadRecord[]> {
  const path = `users/${uid}/downloads`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, 'downloads'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        songId: d.id,
        licenseStatus: data.licenseStatus,
        downloadedAt: toIso(data.downloadedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function authorizeDownload(uid: string, song: Song): Promise<void> {
  if (song.licenseStatus === 'pending_review') {
    throw new Error('Only authorized public-domain, Creative Commons, or original licensed tracks may be downloaded.');
  }
  const path = `users/${uid}/downloads/${song.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'downloads', song.id), {
      userId: uid,
      songId: song.id,
      licenseStatus: song.licenseStatus,
      downloadedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeDownloadRecord(uid: string, songId: string): Promise<void> {
  const path = `users/${uid}/downloads/${songId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'downloads', songId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPlaylists(uid?: string, isAdmin = false): Promise<Playlist[]> {
  const path = 'playlists';
  try {
    const seen = new Map<string, Playlist>();
    const mapDoc = (d: { id: string; data: () => Record<string, unknown> }): Playlist => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId || ''),
        ownerName: String(data.ownerName || 'Listener'),
        title: String(data.title || 'Untitled Playlist'),
        description: String(data.description || ''),
        isPublic: Boolean(data.isPublic),
        isFeatured: Boolean(data.isFeatured),
        songCount: Number(data.songCount || 0),
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    };

    const publicSnap = await getDocs(
      query(collection(db, 'playlists'), where('isPublic', '==', true), limit(50)),
    );
    publicSnap.docs.forEach((d) => seen.set(d.id, mapDoc(d)));

    if (uid) {
      const ownSnap = await getDocs(
        query(collection(db, 'playlists'), where('ownerId', '==', uid), limit(50)),
      );
      ownSnap.docs.forEach((d) => seen.set(d.id, mapDoc(d)));
    }

    if (isAdmin) {
      const allSnap = await getDocs(query(collection(db, 'playlists'), limit(100)));
      allSnap.docs.forEach((d) => seen.set(d.id, mapDoc(d)));
    }

    return Array.from(seen.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createPlaylist(params: {
  ownerId: string;
  ownerName: string;
  title: string;
  description: string;
  isPublic: boolean;
}): Promise<Playlist> {
  const id = `pl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `playlists/${id}`;
  try {
    await setDoc(doc(db, 'playlists', id), {
      ownerId: params.ownerId,
      ownerName: params.ownerName.slice(0, 100),
      title: params.title.slice(0, 120),
      description: params.description.slice(0, 500),
      isPublic: Boolean(params.isPublic),
      isFeatured: false,
      songCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      ownerId: params.ownerId,
      ownerName: params.ownerName,
      title: params.title,
      description: params.description,
      isPublic: params.isPublic,
      isFeatured: false,
      songCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePlaylistMeta(
  playlistId: string,
  updates: Partial<Pick<Playlist, 'title' | 'description' | 'isPublic' | 'isFeatured' | 'songCount'>>,
): Promise<void> {
  const path = `playlists/${playlistId}`;
  try {
    await updateDoc(doc(db, 'playlists', playlistId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePlaylist(playlistId: string): Promise<void> {
  const path = `playlists/${playlistId}`;
  try {
    await deleteDoc(doc(db, 'playlists', playlistId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPlaylistItems(playlistId: string): Promise<PlaylistItem[]> {
  const path = `playlists/${playlistId}/items`;
  try {
    const snap = await getDocs(
      query(collection(db, 'playlists', playlistId, 'items'), orderBy('position', 'asc'), limit(150)),
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        songId: data.songId,
        addedBy: data.addedBy,
        position: data.position || 0,
        addedAt: toIso(data.addedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addSongToPlaylist(
  playlistId: string,
  songId: string,
  addedBy: string,
  currentCount: number,
): Promise<void> {
  const itemId = `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `playlists/${playlistId}/items/${itemId}`;
  try {
    await setDoc(doc(db, 'playlists', playlistId, 'items', itemId), {
      songId,
      addedBy,
      position: currentCount,
      addedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'playlists', playlistId), {
      songCount: currentCount + 1,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeSongFromPlaylist(
  playlistId: string,
  itemId: string,
  currentCount: number,
): Promise<void> {
  const path = `playlists/${playlistId}/items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'playlists', playlistId, 'items', itemId));
    await updateDoc(doc(db, 'playlists', playlistId), {
      songCount: Math.max(0, currentCount - 1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitPaymentRequest(params: {
  userId: string;
  userEmail: string;
  plan: 'premium_monthly' | 'premium_yearly';
  amountInr: number;
  gateway: string;
  transactionRef: string;
}): Promise<void> {
  const id = `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `payments/${id}`;
  try {
    await setDoc(doc(db, 'payments', id), {
      userId: params.userId,
      userEmail: params.userEmail.slice(0, 254),
      plan: params.plan,
      amountInr: params.amountInr,
      gateway: params.gateway.slice(0, 64),
      transactionRef: params.transactionRef.slice(0, 128),
      status: 'pending_verification',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchPayments(uid?: string, isAdmin = false): Promise<PaymentRecord[]> {
  const path = 'payments';
  try {
    const q = isAdmin
      ? query(collection(db, 'payments'), limit(100))
      : query(collection(db, 'payments'), where('userId', '==', uid || ''), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: data.userId,
        userEmail: data.userEmail || '',
        plan: data.plan,
        amountInr: data.amountInr,
        gateway: data.gateway,
        transactionRef: data.transactionRef || '',
        status: data.status,
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function verifyOrRejectPayment(
  payment: PaymentRecord,
  newStatus: 'verified' | 'rejected',
): Promise<void> {
  const path = `payments/${payment.id}`;
  try {
    await updateDoc(doc(db, 'payments', payment.id), {
      status: newStatus,
      transactionRef: payment.transactionRef,
    });
    if (newStatus === 'verified') {
      const subId = `sub_${payment.id}`;
      await setDoc(doc(db, 'subscriptions', subId), {
        userId: payment.userId,
        plan: payment.plan,
        status: 'active',
        paymentId: payment.id,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'users', payment.userId), {
        subscriptionPlan: payment.plan,
        subscriptionStatus: 'active',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchSubscriptions(uid?: string, isAdmin = false): Promise<SubscriptionRecord[]> {
  const path = 'subscriptions';
  try {
    const q = isAdmin
      ? query(collection(db, 'subscriptions'), limit(100))
      : query(collection(db, 'subscriptions'), where('userId', '==', uid || ''), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: data.userId,
        plan: data.plan,
        status: data.status,
        paymentId: data.paymentId,
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchActiveAds(isAdmin = false): Promise<AdvertisementSlot[]> {
  const path = 'advertisements';
  try {
    const q = isAdmin
      ? query(collection(db, 'advertisements'), limit(30))
      : query(collection(db, 'advertisements'), where('isActive', '==', true), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        placement: data.placement,
        title: data.title,
        bodyText: data.bodyText || '',
        linkUrl: data.linkUrl || '',
        adsenseSlotId: data.adsenseSlotId || '',
        isActive: Boolean(data.isActive),
        updatedAt: toIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAdvertisementSlot(slot: AdvertisementSlot): Promise<void> {
  const path = `advertisements/${slot.id}`;
  try {
    await setDoc(doc(db, 'advertisements', slot.id), {
      placement: slot.placement,
      title: slot.title.slice(0, 160),
      bodyText: (slot.bodyText || '').slice(0, 400),
      linkUrl: (slot.linkUrl || '').slice(0, 512),
      adsenseSlotId: (slot.adsenseSlotId || '').slice(0, 64),
      isActive: Boolean(slot.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchNotifications(uid?: string, isAdmin = false): Promise<NotificationItem[]> {
  const path = 'notifications';
  try {
    const items = new Map<string, NotificationItem>();
    const mapN = (d: { id: string; data: () => Record<string, unknown> }): NotificationItem => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        message: String(data.message || ''),
        category: (data.category as NotificationItem['category']) || 'announcement',
        targetUid: String(data.targetUid || 'all'),
        createdAt: toIso(data.createdAt),
      };
    };

    const globalSnap = await getDocs(
      query(collection(db, 'notifications'), where('targetUid', '==', 'all'), limit(30)),
    );
    globalSnap.docs.forEach((d) => items.set(d.id, mapN(d)));

    if (uid) {
      const userSnap = await getDocs(
        query(collection(db, 'notifications'), where('targetUid', '==', uid), limit(30)),
      );
      userSnap.docs.forEach((d) => items.set(d.id, mapN(d)));
    }

    if (isAdmin) {
      const allSnap = await getDocs(query(collection(db, 'notifications'), limit(50)));
      allSnap.docs.forEach((d) => items.set(d.id, mapN(d)));
    }

    return Array.from(items.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createNotification(item: Omit<NotificationItem, 'id' | 'createdAt'>): Promise<void> {
  const id = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `notifications/${id}`;
  try {
    await setDoc(doc(db, 'notifications', id), {
      title: item.title.slice(0, 160),
      message: item.message.slice(0, 1000),
      category: item.category,
      targetUid: item.targetUid || 'all',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitFeedbackEntry(params: {
  userId: string;
  name: string;
  email: string;
  kind: 'feedback' | 'support' | 'contact';
  subject: string;
  message: string;
}): Promise<void> {
  const id = `fb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `feedback/${id}`;
  try {
    await setDoc(doc(db, 'feedback', id), {
      userId: params.userId,
      name: params.name.slice(0, 100),
      email: params.email.slice(0, 254),
      kind: params.kind,
      subject: params.subject.slice(0, 160),
      message: params.message.slice(0, 2000),
      status: 'open',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitCopyrightReport(params: {
  reporterUid: string;
  reporterEmail: string;
  songId: string;
  songTitle: string;
  reason: string;
  details: string;
}): Promise<void> {
  const id = `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `copyright_reports/${id}`;
  try {
    await setDoc(doc(db, 'copyright_reports', id), {
      reporterUid: params.reporterUid,
      reporterEmail: params.reporterEmail.slice(0, 254),
      songId: params.songId.slice(0, 128),
      songTitle: params.songTitle.slice(0, 200),
      reason: params.reason.slice(0, 200),
      details: params.details.slice(0, 2000),
      status: 'open',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchSiteSettings(): Promise<SiteSettings | null> {
  const path = 'settings/site';
  try {
    const snap = await getDoc(doc(db, 'settings', 'site'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      siteTitle: d.siteTitle || 'BLUEMOON MUSIC',
      tagline: d.tagline || 'Your Music. Your Mood. Your World.',
      contactEmail: d.contactEmail || 'blumoonckenterprises@gmail.com',
      location: d.location || 'Hojai, Assam, India',
      defaultTheme: d.defaultTheme === 'light' ? 'light' : 'dark',
      adsenseClientId: d.adsenseClientId || '',
      adsEnabled: Boolean(d.adsEnabled),
      footerCopyright: d.footerCopyright || 'Copyright © 2026 BLUEMOON MUSIC. All Rights Reserved.',
      instagramUrl: d.instagramUrl || '',
      youtubeUrl: d.youtubeUrl || '',
      xUrl: d.xUrl || '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const path = 'settings/site';
  try {
    await setDoc(doc(db, 'settings', 'site'), {
      ...settings,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllUsersAdmin(): Promise<UserAccount[]> {
  const path = 'users';
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(150)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: data.uid,
        email: data.email,
        displayName: data.displayName,
        photoURL: data.photoURL || '',
        role: data.role || 'user',
        status: data.status || 'active',
        subscriptionPlan: data.subscriptionPlan || 'free',
        subscriptionStatus: data.subscriptionStatus || 'active',
        notifyNewReleases: data.notifyNewReleases ?? true,
        notifyFeatured: data.notifyFeatured ?? true,
        notifyAnnouncements: data.notifyAnnouncements ?? true,
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserRoleOrStatusAdmin(
  user: UserAccount,
  updates: { role?: 'user' | 'admin'; status?: 'active' | 'suspended' },
  grantedByUid: string,
): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      role: updates.role ?? user.role,
      status: updates.status ?? user.status,
      updatedAt: serverTimestamp(),
    });
    if (updates.role === 'admin') {
      await setDoc(doc(db, 'admins', user.uid), {
        uid: user.uid,
        email: user.email,
        grantedBy: grantedByUid,
        createdAt: serverTimestamp(),
      });
    } else if (updates.role === 'user') {
      await deleteDoc(doc(db, 'admins', user.uid));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAdminLicenses(): Promise<CopyrightLicense[]> {
  const path = 'copyright_licenses';
  try {
    const snap = await getDocs(query(collection(db, 'copyright_licenses'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        songId: data.songId,
        songTitle: data.songTitle,
        copyrightOwner: data.copyrightOwner,
        licenseType: data.licenseType,
        documentRef: data.documentRef || '',
        status: data.status,
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAdminLicense(item: Omit<CopyrightLicense, 'createdAt'>): Promise<void> {
  const path = `copyright_licenses/${item.id}`;
  try {
    await setDoc(doc(db, 'copyright_licenses', item.id), {
      songId: item.songId,
      songTitle: item.songTitle,
      copyrightOwner: item.copyrightOwner,
      licenseType: item.licenseType,
      documentRef: item.documentRef,
      status: item.status,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAdminCopyrightReports(): Promise<CopyrightReport[]> {
  const path = 'copyright_reports';
  try {
    const snap = await getDocs(query(collection(db, 'copyright_reports'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        reporterUid: data.reporterUid,
        reporterEmail: data.reporterEmail || '',
        songId: data.songId,
        songTitle: data.songTitle,
        reason: data.reason,
        details: data.details || '',
        status: data.status,
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateCopyrightReportStatus(
  reportId: string,
  status: CopyrightReport['status'],
): Promise<void> {
  const path = `copyright_reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'copyright_reports', reportId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAdminFeedback(): Promise<FeedbackEntry[]> {
  const path = 'feedback';
  try {
    const snap = await getDocs(query(collection(db, 'feedback'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        userId: data.userId,
        name: data.name,
        email: data.email || '',
        kind: data.kind,
        subject: data.subject,
        message: data.message,
        status: data.status,
        createdAt: toIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function resolveFeedbackStatus(id: string, status: 'open' | 'resolved'): Promise<void> {
  const path = `feedback/${id}`;
  try {
    await updateDoc(doc(db, 'feedback', id), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchTaxonomies(col: 'genres' | 'languages'): Promise<TaxonomyItem[]> {
  try {
    const snap = await getDocs(query(collection(db, col), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: data.name,
        description: data.description || '',
        isActive: Boolean(data.isActive),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, col);
  }
}

export async function saveTaxonomy(col: 'genres' | 'languages', item: TaxonomyItem): Promise<void> {
  const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `${col}/${safeId}`;
  try {
    await setDoc(doc(db, col, safeId), {
      id: safeId,
      name: item.name.slice(0, 80),
      description: item.description.slice(0, 300),
      isActive: Boolean(item.isActive),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCloudArtists(): Promise<Artist[]> {
  try {
    const snap = await getDocs(query(collection(db, 'artists'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: data.name,
        primaryLanguage: data.primaryLanguage,
        bio: data.bio || '',
        verified: Boolean(data.verified),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'artists');
  }
}

export async function saveCloudArtist(artist: Artist): Promise<void> {
  const safeId = artist.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  try {
    await setDoc(doc(db, 'artists', safeId), {
      id: safeId,
      name: artist.name.slice(0, 160),
      primaryLanguage: artist.primaryLanguage.slice(0, 64),
      bio: artist.bio.slice(0, 2000),
      verified: Boolean(artist.verified),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `artists/${safeId}`);
  }
}

export async function fetchCloudAlbums(): Promise<Album[]> {
  try {
    const snap = await getDocs(query(collection(db, 'albums'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: data.title,
        artist: data.artist,
        language: data.language || 'Assamese',
        genre: data.genre || 'Acoustic',
        releaseDate: data.releaseDate || '2026-01-01',
        artworkUrl: data.artworkUrl || '',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'albums');
  }
}

export async function saveCloudAlbum(album: Album): Promise<void> {
  const safeId = album.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  try {
    await setDoc(doc(db, 'albums', safeId), {
      id: safeId,
      title: album.title.slice(0, 200),
      artist: album.artist.slice(0, 160),
      language: album.language.slice(0, 64),
      genre: album.genre.slice(0, 64),
      releaseDate: album.releaseDate.slice(0, 32),
      artworkUrl: album.artworkUrl.slice(0, 1024),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `albums/${safeId}`);
  }
}

export async function recordDailyAnalyticsEvent(kind: 'visit' | 'session'): Promise<void> {
  const dateKey = new Date().toISOString().slice(0, 10);
  const path = `analytics_daily/${dateKey}`;
  try {
    const ref = doc(db, 'analytics_daily', dateKey);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        dateKey,
        visits: kind === 'visit' ? 1 : 0,
        sessions: kind === 'session' ? 1 : 0,
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = snap.data();
      await updateDoc(ref, {
        visits: (data.visits || 0) + (kind === 'visit' ? 1 : 0),
        sessions: (data.sessions || 0) + (kind === 'session' ? 1 : 0),
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-blocking telemetry
  }
}

export async function fetchDailyAnalyticsAdmin(): Promise<DailyAnalytics[]> {
  const path = 'analytics_daily';
  try {
    const snap = await getDocs(
      query(collection(db, 'analytics_daily'), orderBy('dateKey', 'desc'), limit(30)),
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        dateKey: data.dateKey,
        visits: Number(data.visits || 0),
        sessions: Number(data.sessions || 0),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
