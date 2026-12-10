import React, { useState } from 'react';
import { KeyRound, Mail, ShieldCheck, UserPlus, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  loginWithEmail,
  registerWithEmail,
  resendVerificationEmail,
  resetPasswordEmail,
  signInWithGooglePopup,
} from '../lib/firebase.ts';

type AuthMode = 'login' | 'register' | 'reset';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    setAuthModalOpen,
    needsEmailVerification,
    firebaseUser,
    pushToast,
    refreshUserProfile,
  } = useApp();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!authModalOpen) return null;

  const formatAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not yet enabled in Firebase Console. Sign in with Google now, or enable Email/Password under Firebase Console → Authentication → Sign-in method.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return 'Invalid email or password. Check your credentials or use Reset Password.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Try signing in instead.';
    }
    if (code === 'auth/weak-password') {
      return 'Password must be at least 6 characters.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Sign-in popup was closed before completing authentication.';
    }
    return err instanceof Error ? err.message : 'Authentication failed.';
  };

  const handleGoogle = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await signInWithGooglePopup();
      pushToast('Signed in to BLUEMOON MUSIC', 'success');
      setAuthModalOpen(false);
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      if (mode === 'login') {
        const cred = await loginWithEmail(email.trim(), password);
        if (!cred.user.emailVerified) {
          setInfoMsg('Please verify your email address using the link sent to your inbox before accessing cloud sync.');
        } else {
          await refreshUserProfile();
          pushToast('Welcome back to BLUEMOON MUSIC', 'success');
          setAuthModalOpen(false);
        }
      } else if (mode === 'register') {
        await registerWithEmail(email.trim(), password, displayName.trim());
        setInfoMsg('Account created. A verification email has been sent to your inbox — please verify to unlock playlists and sync.');
      } else {
        await resetPasswordEmail(email.trim());
        setInfoMsg('Password reset instructions sent to your email.');
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 dark:border-violet-500/25 bg-white dark:bg-[#0D1324] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold font-display text-slate-900 dark:text-white">
              {mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Reset Password'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              BLUEMOON MUSIC · Your Music. Your Mood. Your World.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            aria-label="Close sign in dialog"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {needsEmailVerification && firebaseUser && (
          <div className="mb-4 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 space-y-2">
            <div className="font-semibold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              Email Verification Required
            </div>
            <p>
              Signed in as <strong>{firebaseUser.email}</strong>. Click the verification link sent to your inbox, then reload.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await resendVerificationEmail();
                  pushToast('Verification email resent', 'success');
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-medium"
              >
                Resend Verification
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-3 py-1.5 rounded-lg border border-amber-500/40 font-medium"
              >
                I Verified, Refresh
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogle}
          className="w-full py-3 px-4 rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] text-sm font-semibold text-slate-900 dark:text-white flex items-center justify-center gap-2.5 transition-colors mb-4"
        >
          <span className="w-5 h-5 rounded-full bg-violet-600 text-white text-xs font-bold flex items-center justify-center">
            G
          </span>
          Continue with Google
        </button>

        <div className="relative flex items-center justify-center my-4">
          <div className="w-full border-t border-slate-200 dark:border-white/10" />
          <span className="px-3 text-[11px] bg-white dark:bg-[#0D1324] text-slate-400 whitespace-nowrap">
            or use email
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#070B14] mb-4">
          <button
            type="button"
            onClick={() => { setMode('login'); setErrorMsg(null); setInfoMsg(null); }}
            className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              mode === 'login'
                ? 'bg-white dark:bg-[#17203B] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setErrorMsg(null); setInfoMsg(null); }}
            className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              mode === 'register'
                ? 'bg-white dark:bg-[#17203B] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => { setMode('reset'); setErrorMsg(null); setInfoMsg(null); }}
            className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              mode === 'reset'
                ? 'bg-white dark:bg-[#17203B] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Reset
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium mb-1">Full Name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your display name"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="listener@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="block text-xs font-medium mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-100 dark:bg-[#070B14] border border-slate-200 dark:border-white/10"
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {mode === 'login' ? (
              <>
                <Mail className="w-4 h-4" />
                Sign In with Email
              </>
            ) : mode === 'register' ? (
              <>
                <UserPlus className="w-4 h-4" />
                Create Account
              </>
            ) : (
              <>
                <KeyRound className="w-4 h-4" />
                Send Reset Link
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
