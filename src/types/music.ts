export type AppRoute =
  | '/'
  | '/explore'
  | '/trending'
  | '/new-releases'
  | '/popular'
  | '/assamese'
  | '/hindi'
  | '/english'
  | '/bengali'
  | '/other-indian'
  | '/international'
  | '/artists'
  | '/albums'
  | '/genres'
  | '/devotional'
  | '/instrumental'
  | '/relaxing'
  | '/podcasts'
  | '/radio'
  | '/search'
  | '/library'
  | '/playlists'
  | '/favorites'
  | '/recent'
  | '/downloads'
  | '/lyrics'
  | '/profile'
  | '/notifications'
  | '/plans'
  | '/about'
  | '/contact'
  | '/privacy'
  | '/terms'
  | '/copyright'
  | '/help'
  | '/feedback'
  | '/admin';

export type LicenseStatus =
  | 'verified_cc'
  | 'public_domain'
  | 'original_licensed'
  | 'pending_review';

export type RepeatMode = 'off' | 'all' | 'one';

export interface Song {
  id: string;
  title: string;
  artist: string;
  album: string;
  language: string;
  genre: string;
  category: string;
  durationSec: number;
  releaseDate: string;
  artworkUrl: string;
  audioUrl: string;
  lyrics: string;
  copyrightOwner: string;
  licenseStatus: LicenseStatus;
  isFeatured: boolean;
  isTrending: boolean;
  isActive: boolean;
  playCount: number;
  source?: 'core' | 'cloud';
  createdAt?: string;
  updatedAt?: string;
}

export interface Artist {
  id: string;
  name: string;
  primaryLanguage: string;
  bio: string;
  verified: boolean;
  artworkUrl?: string;
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  language: string;
  genre: string;
  releaseDate: string;
  artworkUrl: string;
}

export interface TaxonomyItem {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
}

export interface Playlist {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  description: string;
  isPublic: boolean;
  isFeatured: boolean;
  songCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface PlaylistItem {
  id: string;
  songId: string;
  addedBy: string;
  position: number;
  addedAt?: string;
}

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  subscriptionPlan: 'free' | 'premium_monthly' | 'premium_yearly';
  subscriptionStatus: 'active' | 'inactive' | 'pending';
  notifyNewReleases: boolean;
  notifyFeatured: boolean;
  notifyAnnouncements: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface HistoryItem {
  id: string;
  songId: string;
  title: string;
  artist: string;
  playedAt: string;
}

export interface DownloadRecord {
  songId: string;
  licenseStatus: Exclude<LicenseStatus, 'pending_review'>;
  downloadedAt: string;
}

export interface SubscriptionRecord {
  id: string;
  userId: string;
  plan: 'free' | 'premium_monthly' | 'premium_yearly';
  status: 'active' | 'pending_verification' | 'expired' | 'cancelled';
  paymentId?: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  userEmail: string;
  plan: 'premium_monthly' | 'premium_yearly';
  amountInr: number;
  gateway: string;
  transactionRef: string;
  status: 'pending_verification' | 'verified' | 'rejected';
  createdAt: string;
}

export interface AdvertisementSlot {
  id: string;
  placement: 'header' | 'homepage' | 'footer' | 'banner';
  title: string;
  bodyText: string;
  linkUrl: string;
  adsenseSlotId: string;
  isActive: boolean;
  updatedAt?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'new_release' | 'featured' | 'album' | 'announcement' | 'account';
  targetUid: string;
  createdAt: string;
}

export interface CopyrightLicense {
  id: string;
  songId: string;
  songTitle: string;
  copyrightOwner: string;
  licenseType: string;
  documentRef: string;
  status: 'approved' | 'pending' | 'revoked';
  createdAt: string;
}

export interface CopyrightReport {
  id: string;
  reporterUid: string;
  reporterEmail: string;
  songId: string;
  songTitle: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewing' | 'removed' | 'dismissed';
  createdAt: string;
}

export interface FeedbackEntry {
  id: string;
  userId: string;
  name: string;
  email: string;
  kind: 'feedback' | 'support' | 'contact';
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface SiteSettings {
  siteTitle: string;
  tagline: string;
  contactEmail: string;
  location: string;
  defaultTheme: 'dark' | 'light';
  adsenseClientId: string;
  adsEnabled: boolean;
  footerCopyright: string;
  instagramUrl: string;
  youtubeUrl: string;
  xUrl: string;
}

export interface DailyAnalytics {
  dateKey: string;
  visits: number;
  sessions: number;
}
