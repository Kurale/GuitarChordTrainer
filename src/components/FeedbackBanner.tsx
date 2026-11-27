import React from 'react';
import { Check, X, Radio } from 'lucide-react';

export type FeedbackState = 'waiting' | 'collecting' | 'success' | 'error';

interface FeedbackBannerProps {
  state: FeedbackState;
  headline: string;
  detail?: string;
}

export const FeedbackBanner: React.FC<FeedbackBannerProps> = ({
  state,
  headline,
  detail,
}) => {
  let containerClass =
    'bg-stone-100 border-stone-200 text-stone-800 dark:bg-stone-900/90 dark:border-stone-800 dark:text-stone-100';
  let icon = <Radio className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />;

  if (state === 'collecting') {
    containerClass =
      'bg-amber-500/10 border-amber-500/40 text-amber-900 dark:text-amber-100';
    icon = <Radio className="w-5 h-5 text-amber-500 animate-pulse shrink-0" aria-hidden="true" />;
  } else if (state === 'success') {
    containerClass =
      'bg-emerald-500/15 border-emerald-500/45 text-emerald-900 dark:text-emerald-100';
    icon = <Check className="w-5 h-5 text-emerald-500 shrink-0" aria-hidden="true" />;
  } else if (state === 'error') {
    containerClass =
      'bg-rose-500/15 border-rose-500/45 text-rose-900 dark:text-rose-100';
    icon = <X className="w-5 h-5 text-rose-500 shrink-0" aria-hidden="true" />;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`w-full rounded-2xl border px-4 py-3.5 transition-colors duration-150 ${containerClass}`}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5">{icon}</div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-base leading-snug">{headline}</p>
          {detail && (
            <p className="mt-1 text-sm opacity-90 leading-relaxed">{detail}</p>
          )}
        </div>
      </div>
    </div>
  );
};
