import React, { useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  Disc,
  Download,
  Flame,
  Globe,
  Headphones,
  Heart,
  History,
  Home,
  Library,
  ListMusic,
  Menu,
  Mic2,
  Moon,
  Music2,
  Radio,
  Search,
  Shield,
  Sparkles,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { AdminDashboard } from '../pages/AdminDashboard.tsx';
import { DiscoveryPages } from '../pages/DiscoveryPages.tsx';
import { InfoPages } from '../pages/InfoPages.tsx';
import { UserPages } from '../pages/UserPages.tsx';
import type { AppRoute } from '../types/music.ts';
import { ActionModals } from './ActionModals.tsx';
import { AdBanner } from './AdBanner.tsx';
import { AuthModal } from './AuthModal.tsx';
import { MusicPlayerBar } from './MusicPlayerBar.tsx';

interface NavGroup {
  label: string;
  items: { route: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Discover',
    items: [
      { route: '/', label: 'Home', icon: Home },
      { route: '/explore', label: 'Explore Music', icon: Compass },
      { route: '/trending', label: 'Trending Songs', icon: Flame },
      { route: '/new-releases', label: 'New Releases', icon: Sparkles },
      { route: '/popular', label: 'Popular Songs', icon: Music2 },
      { route: '/search', label: 'Search', icon: Search },
    ],
  },
  {
    label: 'Languages & Regions',
    items: [
      { route: '/assamese', label: 'Assamese Music', icon: Globe },
      { route: '/hindi', label: 'Hindi Music', icon: Globe },
      { route: '/english', label: 'English Music', icon: Globe },
      { route: '/bengali', label: 'Bengali Music', icon: Globe },
      { route: '/other-indian', label: 'Other Indian', icon: Globe },
      { route: '/international', label: 'International', icon: Globe },
    ],
  },
  {
    label: 'Browse & Formats',
    items: [
      { route: '/artists', label: 'Artists', icon: Users },
      { route: '/albums', label: 'Albums', icon: Disc },
      { route: '/genres', label: 'Genres', icon: ListMusic },
      { route: '/devotional', label: 'Devotional', icon: Sparkles },
      { route: '/instrumental', label: 'Instrumental', icon: Music2 },
      { route: '/relaxing', label: 'Relaxing', icon: Moon },
      { route: '/podcasts', label: 'Podcasts', icon: Headphones },
      { route: '/radio', label: 'Radio', icon: Radio },
      { route: '/lyrics', label: 'Lyrics', icon: Mic2 },
    ],
  },
  {
    label: 'Your Library',
    items: [
      { route: '/library', label: 'My Library', icon: Library },
      { route: '/playlists', label: 'My Playlists', icon: ListMusic },
      { route: '/favorites', label: 'Favorites', icon: Heart },
      { route: '/recent', label: 'Recently Played', icon: History },
      { route: '/downloads', label: 'Downloaded', icon: Download },
    ],
  },
  {
    label: 'Account & Plans',
    items: [
      { route: '/profile', label: 'User Profile', icon: User },
      { route: '/notifications', label: 'Notifications', icon: Bell },
      { route: '/plans', label: 'Subscription Plans', icon: Crown },
    ],
  },
];

const USER_ROUTES = new Set<AppRoute>([
  '/library',
  '/playlists',
  '/favorites',
  '/recent',
  '/downloads',
  '/profile',
  '/notifications',
  '/plans',
]);

const INFO_ROUTES = new Set<AppRoute>([
  '/about',
  '/contact',
  '/privacy',
  '/terms',
  '/copyright',
  '/help',
  '/feedback',
]);

export const AppShell: React.FC = () => {
  const {
    route,
    navigate,
    theme,
    toggleTheme,
    firebaseUser,
    userProfile,
    isAdmin,
    setAuthModalOpen,
    siteSettings,
    searchQuery,
    setSearchQuery,
    notifications,
  } = useApp();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const handleNav = (r: AppRoute) => {
    navigate(r);
    setMobileDrawerOpen(false);
  };

  const renderPage = () => {
    if (route === '/admin') return <AdminDashboard />;
    if (USER_ROUTES.has(route)) return <UserPages />;
    if (INFO_ROUTES.has(route)) return <InfoPages />;
    return <DiscoveryPages />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#070B14] dark:text-slate-100">
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-30 h-14 md:h-16 border-b border-slate-200/80 dark:border-white/[0.08] bg-white/90 dark:bg-[#080C18]/90 backdrop-blur-xl px-4 md:px-6 flex items-center justify-between gap-4 md:gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Open menu"
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
            className="hidden md:flex p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="flex items-center gap-2 text-lg font-bold font-display tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-700 text-white flex items-center justify-center">
              <Moon className="w-4 h-4 fill-current" />
            </span>
            {siteSettings.siteTitle}
          </button>
        </div>

        {/* Center Nav & Quick Search */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          {(
            [
              ['/', 'Home'],
              ['/explore', 'Explore'],
              ['/trending', 'Trending'],
              ['/playlists', 'Playlists'],
              ['/plans', 'Plans'],
            ] as [AppRoute, string][]
          ).map(([r, label]) => (
            <button
              key={r}
              type="button"
              onClick={() => handleNav(r)}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-950 dark:hover:text-white ${
                route === r ? 'text-violet-600 dark:text-violet-400 font-semibold' : ''
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Right Primary Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleNav('/search');
            }}
            className="hidden sm:flex items-center relative"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (route !== '/search') navigate('/search');
              }}
              placeholder="Search music..."
              aria-label="Search music"
              className="w-44 xl:w-60 pl-9 pr-3 py-1.5 rounded-xl text-xs bg-slate-100 dark:bg-[#0E1529] border border-slate-200 dark:border-white/10 focus:outline-none focus:border-violet-500"
            />
          </form>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle light or dark theme"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => handleNav('/notifications')}
            aria-label="Notifications"
            className="relative min-h-[40px] min-w-[40px] hidden sm:flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300"
          >
            <Bell className="w-4 h-4" />
            {notifications.length > 0 && (
              <span className="sr-only">{notifications.length} notifications</span>
            )}
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNav('/admin')}
              className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border ${
                route === '/admin'
                  ? 'bg-violet-600 text-white border-violet-500'
                  : 'border-violet-500/40 text-violet-600 dark:text-violet-300 hover:bg-violet-500/10'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Admin
            </button>
          )}

          {firebaseUser ? (
            <button
              type="button"
              onClick={() => handleNav('/profile')}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-violet-600 hover:bg-slate-800 dark:hover:bg-violet-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 min-h-[38px]"
            >
              <User className="w-3.5 h-3.5" />
              <span className="max-w-[90px] truncate">
                {userProfile?.displayName || firebaseUser.displayName || 'Account'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 min-h-[38px]"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Main Body: Left Sidebar + Viewport */}
      <div className="flex-1 flex">
        {/* Desktop Collapsible Left Sidebar */}
        <aside
          className={`hidden md:flex flex-col shrink-0 border-r border-slate-200/80 dark:border-white/[0.07] bg-white/60 dark:bg-[#080C18]/70 transition-all duration-200 ${
            sidebarCollapsed ? 'w-[74px]' : 'w-60'
          }`}
        >
          <div className="flex-1 overflow-y-auto py-4 px-3 space-y-5 pb-28">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                {!sidebarCollapsed && (
                  <div className="px-3 mb-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                    {group.label}
                  </div>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = route === item.route;
                    return (
                      <button
                        key={item.route}
                        type="button"
                        title={item.label}
                        onClick={() => handleNav(item.route)}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-violet-600/15 text-violet-700 dark:text-violet-300 font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-0.5">
              {(
                [
                  ['/about', 'About Us'],
                  ['/contact', 'Contact Us'],
                  ['/help', 'Help & Support'],
                  ['/feedback', 'Feedback'],
                ] as [AppRoute, string][]
              ).map(([r, label]) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleNav(r)}
                  className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-xl text-xs transition-colors ${
                    route === r
                      ? 'text-violet-600 dark:text-violet-300 font-semibold'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {!sidebarCollapsed && <span className="truncate">{label}</span>}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Mobile Full Navigation Drawer */}
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setMobileDrawerOpen(false)}
            />
            <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#090E1C] h-[100dvh] overflow-y-auto overscroll-contain p-4 pb-10 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
                <span className="font-bold font-display text-base">{siteSettings.siteTitle}</span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-lg text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {NAV_GROUPS.map((group) => (
                <div key={group.label} className="space-y-1">
                  <div className="text-[11px] font-semibold text-slate-400 px-2">{group.label}</div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.route}
                        type="button"
                        onClick={() => handleNav(item.route)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm min-h-[44px] ${
                          route === item.route
                            ? 'bg-violet-600/15 text-violet-600 dark:text-violet-300 font-semibold'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleNav('/admin')}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-violet-500 border border-violet-500/30"
                >
                  <Shield className="w-4 h-4" />
                  Admin Dashboard
                </button>
              )}
            </aside>
          </div>
        )}

        {/* Main Content Viewport */}
        <div className="flex-1 min-w-0 flex flex-col pb-36 md:pb-28">
          <div className="px-4 md:px-8 pt-4">
            <AdBanner placement="header" />
          </div>

          <main className="flex-1 px-4 md:px-8 py-6 max-w-[1400px] w-full mx-auto">
            {renderPage()}
          </main>

          <div className="px-4 md:px-8 pb-4 max-w-[1400px] w-full mx-auto">
            <AdBanner placement="footer" />
          </div>

          {/* Footer */}
          <footer className="mt-8 border-t border-slate-200 dark:border-white/[0.08] px-4 md:px-8 py-8 text-xs text-slate-500 dark:text-slate-400">
            <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div>
                <div className="font-bold font-display text-sm text-slate-900 dark:text-white">
                  BLUEMOON MUSIC · BLUEMOON CK ENTERPRISES
                </div>
                <div className="mt-1">
                  {siteSettings.tagline} · {siteSettings.location}
                </div>
                <div className="mt-2 text-[11px]">{siteSettings.footerCopyright}</div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {(
                  [
                    ['/about', 'About Us'],
                    ['/contact', 'Contact Us'],
                    ['/privacy', 'Privacy Policy'],
                    ['/terms', 'Terms and Conditions'],
                    ['/copyright', 'Copyright Policy'],
                    ['/help', 'Help and Support'],
                    ['/feedback', 'Feedback'],
                  ] as [AppRoute, string][]
                ).map(([r, label]) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleNav(r)}
                    className="hover:text-slate-900 dark:hover:text-white transition-colors"
                  >
                    {label}
                  </button>
                ))}
                <a
                  href={siteSettings.youtubeUrl || 'https://youtube.com'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  YouTube
                </a>
                <a
                  href={siteSettings.instagramUrl || 'https://instagram.com'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Instagram
                </a>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* Persistent Audio Player */}
      <MusicPlayerBar />

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 border-t border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#080C18]/95 backdrop-blur-xl grid grid-cols-4 items-center"
      >
        {(
          [
            ['/', 'Home', Home],
            ['/explore', 'Explore', Compass],
            ['/search', 'Search', Search],
            ['/library', 'Library', Library],
          ] as [AppRoute, string, React.ComponentType<{ className?: string }>][]
        ).map(([r, label, Icon]) => {
          const active = route === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => handleNav(r)}
              className={`flex flex-col items-center justify-center h-full text-[10px] font-medium ${
                active ? 'text-violet-600 dark:text-violet-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <AuthModal />
      <ActionModals />
    </div>
  );
};
