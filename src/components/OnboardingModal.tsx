import React, { useState } from 'react';
import { Guitar, Mic, ShieldCheck } from 'lucide-react';
import { AudioEngine } from '../audio/AudioEngine';
import type { Translations } from '../i18n/translations';

interface OnboardingModalProps {
  t: Translations;
  onComplete: (withMic: boolean) => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ t, onComplete }) => {
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [busy, setBusy] = useState(false);

  const steps = [
    {
      icon: <Guitar className="w-8 h-8 text-amber-500" aria-hidden="true" />,
      title: t.onboarding.step1Title,
      body: t.onboarding.step1Body,
    },
    {
      icon: <ShieldCheck className="w-8 h-8 text-emerald-500" aria-hidden="true" />,
      title: t.onboarding.step2Title,
      body: t.onboarding.step2Body,
    },
    {
      icon: <Mic className="w-8 h-8 text-amber-500" aria-hidden="true" />,
      title: t.onboarding.step3Title,
      body: t.onboarding.step3Body,
    },
  ];

  const current = steps[step];

  const handleAllowMic = async () => {
    setBusy(true);
    try {
      await AudioEngine.acquireMic();
      AudioEngine.releaseMic();
    } finally {
      setBusy(false);
      onComplete(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#131720] border border-stone-200 dark:border-stone-800 p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-semibold text-stone-500 dark:text-stone-400">
            0{step + 1} / 03
          </span>
          <button
            type="button"
            onClick={() => onComplete(false)}
            className="min-h-[44px] px-3 text-xs font-semibold text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
          >
            {t.onboarding.skip}
          </button>
        </div>

        <div className="mt-6 flex items-center justify-center w-16 h-16 rounded-2xl bg-stone-100 dark:bg-stone-800/80">
          {current.icon}
        </div>

        <h2 id="onboarding-title" className="mt-5 text-xl font-bold leading-tight">
          {current.title}
        </h2>
        <p className="mt-3 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
          {current.body}
        </p>

        <div className="mt-6 flex items-center gap-2">
          {[0, 1, 2].map((idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all ${
                idx === step
                  ? 'w-8 bg-amber-500'
                  : 'w-2.5 bg-stone-300 dark:bg-stone-700'
              }`}
            />
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((step + 1) as 1 | 2)}
              className="w-full min-h-[48px] rounded-xl bg-amber-500 text-stone-950 font-semibold text-sm hover:bg-amber-400 transition-colors"
            >
              {t.onboarding.next}
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleAllowMic()}
                className="w-full min-h-[48px] rounded-xl bg-amber-500 text-stone-950 font-semibold text-sm hover:bg-amber-400 transition-colors disabled:opacity-60"
              >
                {t.onboarding.allowMic}
              </button>
              <button
                type="button"
                onClick={() => onComplete(false)}
                className="w-full min-h-[44px] rounded-xl border border-stone-300 dark:border-stone-700 text-sm font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              >
                {t.onboarding.continueNoMic}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
