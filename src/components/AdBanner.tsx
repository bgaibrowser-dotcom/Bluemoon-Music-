import React from 'react';
import { ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

interface AdBannerProps {
  placement: 'header' | 'homepage' | 'footer' | 'banner';
}

export const AdBanner: React.FC<AdBannerProps> = ({ placement }) => {
  const { advertisements, siteSettings, isPremiumUser, navigate } = useApp();

  if (isPremiumUser || !siteSettings.adsEnabled) return null;

  const slot = advertisements.find((a) => a.placement === placement && a.isActive);
  if (!slot) return null;

  const safeHref =
    slot.linkUrl && (slot.linkUrl.startsWith('https://') || slot.linkUrl.startsWith('http://'))
      ? slot.linkUrl
      : undefined;

  return (
    <aside
      aria-label="Sponsored placement"
      className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-100/70 dark:bg-[#0D1324]/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
    >
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Sponsored · AdSense Ready{slot.adsenseSlotId ? ` (${slot.adsenseSlotId})` : ''}
        </div>
        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
          {slot.title}
        </div>
        {slot.bodyText && (
          <p className="text-xs text-slate-600 dark:text-slate-400 truncate">{slot.bodyText}</p>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {safeHref && (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            Learn More
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
        <button
          type="button"
          onClick={() => navigate('/plans')}
          className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline whitespace-nowrap"
        >
          Go Ad-Free
        </button>
      </div>
    </aside>
  );
};
