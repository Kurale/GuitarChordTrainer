import React from 'react';
import { Mic, MicOff, AlertCircle } from 'lucide-react';
import type { MicStatus } from '../audio/AudioEngine';
import type { Translations } from '../i18n/translations';

interface MicBadgeProps {
  status: MicStatus;
  isSuspended: boolean;
  t: Translations;
  onAction?: () => void;
}

export const MicBadge: React.FC<MicBadgeProps> = ({
  status,
  isSuspended,
  t,
  onAction,
}) => {
  let label = t.mic.off;
  let icon = <MicOff className="w-4 h-4 shrink-0" aria-hidden="true" />;
  let toneClasses =
    'bg-stone-200/80 text-stone-700 border-stone-300 dark:bg-stone-800/90 dark:text-stone-300 dark:border-stone-700';

  if (status === 'listening') {
    if (isSuspended) {
      label = t.mic.resumeBtn;
      icon = <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />;
      toneClasses =
        'bg-amber-500/15 text-amber-700 border-amber-500/40 dark:text-amber-300 dark:border-amber-500/40';
    } else {
      label = t.mic.listening;
      icon = <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />;
      toneClasses =
        'bg-emerald-500/15 text-emerald-700 border-emerald-500/35 dark:text-emerald-300 dark:border-emerald-500/35';
    }
  } else if (status === 'requesting') {
    label = t.mic.requesting;
    icon = <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />;
    toneClasses =
      'bg-amber-500/15 text-amber-700 border-amber-500/35 dark:text-amber-300 dark:border-amber-500/35';
  } else if (status === 'denied') {
    label = t.mic.denied;
    icon = <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />;
    toneClasses =
      'bg-rose-500/15 text-rose-700 border-rose-500/35 dark:text-rose-300 dark:border-rose-500/35';
  } else if (status === 'insecure') {
    label = t.mic.insecure;
    icon = <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />;
    toneClasses =
      'bg-rose-500/15 text-rose-700 border-rose-500/35 dark:text-rose-300 dark:border-rose-500/35';
  } else if (status === 'no_device' || status === 'error') {
    label = status === 'no_device' ? t.mic.noDevice : t.mic.error;
    icon = <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />;
    toneClasses =
      'bg-rose-500/15 text-rose-700 border-rose-500/35 dark:text-rose-300 dark:border-rose-500/35';
  }

  return (
    <button
      type="button"
      onClick={onAction}
      className={`inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-500 ${toneClasses}`}
      data-mic-status={status}
    >
      {status === 'listening' && !isSuspended && (
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" aria-hidden="true" />
      )}
      {icon}
      <span>{label}</span>
    </button>
  );
};
