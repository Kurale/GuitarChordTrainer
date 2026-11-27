import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { OnboardingModal } from './components/OnboardingModal';
import { DICTIONARY } from './i18n/translations';
import { HomePage } from './modules/home/HomePage';
import { LessonsPage } from './modules/lessons/LessonsPage';
import { LibraryPage } from './modules/library/LibraryPage';
import { MetronomeView } from './modules/metronome/MetronomeView';
import { ProgressPage } from './modules/progress/ProgressPage';
import { TrainerPage } from './modules/trainer/TrainerPage';
import { TransitionPage } from './modules/transition/TransitionPage';
import { TunerPage } from './modules/tuner/TunerPage';
import { useAppStore } from './store/useAppStore';

export default function App() {
  const language = useAppStore((s) => s.settings.language);
  const onboardingCompleted = useAppStore((s) => s.settings.onboardingCompleted);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const setTrainerCheckMode = useAppStore((s) => s.setTrainerCheckMode);
  const t = DICTIONARY[language];

  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  useEffect(() => {
    if (autostart && !onboardingCompleted) {
      completeOnboarding();
    }
  }, [autostart, onboardingCompleted, completeOnboarding]);

  const showOnboarding = !onboardingCompleted && !autostart;

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/trainer" element={<TrainerPage />} />
          <Route path="/transitions" element={<TransitionPage />} />
          <Route path="/tuner" element={<TunerPage />} />
          <Route path="/metronome" element={<MetronomeView />} />
          <Route path="/lessons" element={<LessonsPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>

      {showOnboarding && (
        <OnboardingModal
          t={t}
          onComplete={(withMic) => {
            if (!withMic) {
              setTrainerCheckMode('self');
            }
            completeOnboarding();
          }}
        />
      )}
    </BrowserRouter>
  );
}
