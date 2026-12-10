import React, { useState } from 'react';
import {
  FileText,
  HelpCircle,
  Mail,
  MapPin,
  MessageSquareHeart,
  Scale,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { submitCopyrightReport, submitFeedbackEntry } from '../lib/firestoreService.ts';

export const InfoPages: React.FC = () => {
  const {
    route,
    siteSettings,
    firebaseUser,
    setAuthModalOpen,
    pushToast,
    songs,
  } = useApp();

  const [name, setName] = useState(firebaseUser?.displayName || '');
  const [email, setEmail] = useState(firebaseUser?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const [reportSongId, setReportSongId] = useState('');
  const [reportReason, setReportReason] = useState('Copyright infringement / DMCA takedown');
  const [reportDetails, setReportDetails] = useState('');

  const handleSubmitForm = async (kind: 'contact' | 'support' | 'feedback', e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setAuthModalOpen(true);
      pushToast('Please sign in with a verified email to send submissions.', 'info');
      return;
    }
    setBusy(true);
    try {
      await submitFeedbackEntry({
        userId: firebaseUser.uid,
        name: name.trim() || firebaseUser.displayName || 'Listener',
        email: email.trim() || firebaseUser.email || '',
        kind,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubject('');
      setMessage('');
      pushToast('Your message has been recorded for the BLUEMOON MUSIC team.', 'success');
    } catch {
      pushToast('Unable to submit right now. Please try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (route === '/about') {
    return (
      <div className="max-w-4xl space-y-6">
        <div>
          <p className="text-xs font-medium text-violet-500">BLUEMOON CK ENTERPRISES</p>
          <h1 className="text-3xl font-bold font-display mt-1">About BLUEMOON MUSIC</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {siteSettings.tagline} · {siteSettings.location}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6 space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <p>
            <strong>BLUEMOON MUSIC</strong> is an independent, free-first digital music streaming
            platform operated by <strong>BLUEMOON CK ENTERPRISES</strong> in Hojai, Assam, India.
          </p>
          <p>
            Built with cultural respect and technical sustainability at its core, BLUEMOON MUSIC
            bridges regional heritage—Assamese Bihu, Borgeet, Bengali folk, Hindustani classical,
            and Northeastern voices—with modern English, international acoustic, devotional, and
            ambient soundscapes.
          </p>
          <p>
            Every track in our catalog carries explicit licensing attribution (Original BLUEMOON
            recordings, Creative Commons, or verified Public Domain archives). We launch free for
            listeners with zero mandatory upfront investment and optional future creator-supporting
            upgrades.
          </p>
        </div>
      </div>
    );
  }

  if (route === '/contact' || route === '/help' || route === '/feedback') {
    const kind = route === '/contact' ? 'contact' : route === '/help' ? 'support' : 'feedback';
    const title =
      route === '/contact'
        ? 'Contact Us'
        : route === '/help'
          ? 'Help & Support'
          : 'Share Feedback';

    return (
      <div className="max-w-4xl space-y-8">
        <div>
          <h1 className="text-3xl font-bold font-display flex items-center gap-2">
            {route === '/contact' ? (
              <Mail className="w-6 h-6 text-violet-500" />
            ) : route === '/help' ? (
              <HelpCircle className="w-6 h-6 text-violet-500" />
            ) : (
              <MessageSquareHeart className="w-6 h-6 text-violet-500" />
            )}
            {title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Reach BLUEMOON CK ENTERPRISES · {siteSettings.location}
          </p>
        </div>

        {route === '/help' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                q: 'How do keyboard shortcuts work in the player?',
                a: 'Press Space to play/pause, Left/Right arrows to seek 10 seconds, M to mute, and Shift+N / Shift+P to skip tracks.',
              },
              {
                q: 'Why can I download certain tracks only?',
                a: 'Downloads are strictly limited to tracks with verified Public Domain, Creative Commons, or Original BLUEMOON licenses.',
              },
              {
                q: 'How do I activate a Premium subscription?',
                a: 'Submit your payment reference on the Subscription Plans page. An Admin verifies the transaction before upgrading your plan.',
              },
              {
                q: 'How do artists submit original music?',
                a: 'Use the Contact or Feedback form below with your track license details and copyright ownership statement.',
              },
            ].map((faq) => (
              <div
                key={faq.q}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5"
              >
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{faq.q}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-5 space-y-4">
            <h2 className="text-base font-bold font-display">Direct Channels</h2>
            <div className="text-xs space-y-3 text-slate-600 dark:text-slate-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">BLUEMOON CK ENTERPRISES</div>
                  <div>{siteSettings.location}</div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">Official Email</div>
                  <div className="break-all">{siteSettings.contactEmail}</div>
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => handleSubmitForm(kind, e)}
            className="md:col-span-8 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={route === '/feedback' ? 'Feature request or music suggestion' : 'How can we help?'}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Message</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message..."
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold"
            >
              <Send className="w-4 h-4" />
              Send {kind === 'feedback' ? 'Feedback' : kind === 'support' ? 'Support Ticket' : 'Message'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (route === '/copyright') {
    return (
      <div className="max-w-4xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold font-display flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-violet-500" />
            Copyright Policy & Takedowns
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Zero unauthorized copyrighted media policy · BLUEMOON CK ENTERPRISES
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6 space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <p>
            BLUEMOON MUSIC strictly prohibits uploading, streaming, or distributing copyrighted
            recordings without documented authorization. Only original works licensed to BLUEMOON CK
            ENTERPRISES, Creative Commons-compatible releases, and verified Public Domain audio are
            published.
          </p>
          <p>
            Rights holders may submit an immediate takedown notice below or email{' '}
            <strong>{siteSettings.contactEmail}</strong>. Verified claims result in prompt track
            deactivation.
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!firebaseUser?.emailVerified) {
              setAuthModalOpen(true);
              pushToast('Please sign in to submit a formal takedown notice.', 'info');
              return;
            }
            const targetSong = songs.find((s) => s.id === reportSongId) || {
              id: reportSongId || 'CATALOG_GENERAL',
              title: reportSongId || 'General Catalog Claim',
            };
            setBusy(true);
            try {
              await submitCopyrightReport({
                reporterUid: firebaseUser.uid,
                reporterEmail: firebaseUser.email || '',
                songId: targetSong.id,
                songTitle: targetSong.title,
                reason: reportReason,
                details: reportDetails,
              });
              setReportSongId('');
              setReportDetails('');
              pushToast('Copyright takedown report logged for immediate review.', 'success');
            } finally {
              setBusy(false);
            }
          }}
          className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6 space-y-4"
        >
          <h2 className="text-base font-bold font-display">Submit Copyright Takedown Request</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Track ID or Title</label>
              <input
                type="text"
                required
                value={reportSongId}
                onChange={(e) => setReportSongId(e.target.value)}
                placeholder="e.g., BM_0001"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Claim Type</label>
              <input
                type="text"
                required
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Rights Holder Details & Evidence</label>
            <textarea
              rows={3}
              required
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Include ownership documentation, registration, or contact info..."
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold"
          >
            File Takedown Notice
          </button>
        </form>
      </div>
    );
  }

  if (route === '/privacy') {
    return (
      <div className="max-w-4xl space-y-6">
        <h1 className="text-3xl font-bold font-display flex items-center gap-2">
          <FileText className="w-6 h-6 text-violet-500" />
          Privacy Policy
        </h1>
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6 space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <p>
            <strong>BLUEMOON MUSIC</strong> (operated by BLUEMOON CK ENTERPRISES, Hojai, Assam, India)
            respects listener privacy. Account profiles, favorites, playlists, and listening history
            are isolated per user via server-enforced database security rules.
          </p>
          <p>
            <strong>Data Collected:</strong> Email address, display name, optional profile picture URL,
            listening history, and playlist selections when authenticated. Playback preferences (volume,
            shuffle, theme) are stored locally in your browser.
          </p>
          <p>
            <strong>Advertising & Analytics:</strong> Free-tier listeners may see clearly labeled
            placements compatible with Google AdSense policies. We never generate artificial impressions
            or sell personal user data.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-3xl font-bold font-display flex items-center gap-2">
        <Scale className="w-6 h-6 text-violet-500" />
        Terms and Conditions
      </h1>
      <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0D1324] p-6 space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <p>
          By accessing <strong>BLUEMOON MUSIC</strong>, you agree to stream and download only
          authorized recordings in accordance with their stated Creative Commons, Public Domain, or
          BLUEMOON CK ENTERPRISES license terms.
        </p>
        <p>
          Users must not attempt to bypass authentication, scrape private user records, submit false
          payment verification references, or redistribute unauthorized audio streams.
        </p>
        <p>
          Jurisdiction: Hojai, Assam, India. Contact: <strong>{siteSettings.contactEmail}</strong>.
        </p>
      </div>
    </div>
  );
};
