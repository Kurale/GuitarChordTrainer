import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star, Volume2, X, ChevronLeft, ChevronRight, Target } from 'lucide-react';
import { AudioEngine } from '../../audio/AudioEngine';
import { ChordDiagram } from '../../components/ChordDiagram';
import {
  formatChordSymbol,
  getChordNoteNames,
  LATIN_NOTE_NAMES,
  SOLFEGE_NOTE_NAMES,
} from '../../chords/theory';
import type { Chord, PitchClass, Quality } from '../../chords/types';
import { CHORDS, getTotalVoicingCount } from '../../chords/voicings';
import { DICTIONARY } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';

const ALL_QUALITIES: Quality[] = [
  'maj',
  'm',
  '7',
  'maj7',
  'm7',
  'sus2',
  'sus4',
  'dim',
  'aug',
];

export const LibraryPage: React.FC = () => {
  const navigate = useNavigate();
  const language = useAppStore((s) => s.settings.language);
  const notation = useAppStore((s) => s.settings.notation);
  const leftHanded = useAppStore((s) => s.settings.leftHanded);
  const a4Hz = useAppStore((s) => s.settings.a4Hz);
  const favorites = useAppStore((s) => s.favorites);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const setTrainerPool = useAppStore((s) => s.setTrainerPool);
  const t = DICTIONARY[language];

  const [search, setSearch] = useState('');
  const [rootFilter, setRootFilter] = useState<PitchClass | 'all'>('all');
  const [qualityFilter, setQualityFilter] = useState<Quality | 'all'>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const [selectedChord, setSelectedChord] = useState<Chord | null>(null);
  const [voicingIndex, setVoicingIndex] = useState(0);

  const totalVoicings = useMemo(() => getTotalVoicingCount(), []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CHORDS.filter((chord) => {
      if (rootFilter !== 'all' && chord.root !== rootFilter) return false;
      if (qualityFilter !== 'all' && chord.quality !== qualityFilter) return false;
      if (favoritesOnly && !favorites.includes(chord.id)) return false;
      if (q) {
        const latin = chord.name.toLowerCase();
        const localized = formatChordSymbol(chord.root, chord.quality, notation).toLowerCase();
        if (!latin.includes(q) && !localized.includes(q)) return false;
      }
      return true;
    });
  }, [search, rootFilter, qualityFilter, favoritesOnly, favorites, notation]);

  const rootLabels = notation === 'solfege' ? SOLFEGE_NOTE_NAMES : LATIN_NOTE_NAMES;

  const openChordDetail = (chord: Chord) => {
    setSelectedChord(chord);
    setVoicingIndex(0);
  };

  const handlePlay = (chord: Chord, vIdx: number) => {
    const voicing = chord.voicings[vIdx] ?? chord.voicings[0];
    if (voicing) {
      void AudioEngine.playChord(voicing, a4Hz);
    }
  };

  const handlePracticeChord = (chord: Chord) => {
    setTrainerPool([chord.id]);
    setSelectedChord(null);
    navigate('/trainer');
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {t.library.title}
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            <span className="font-mono">{totalVoicings}</span> {t.library.totalVoicings}
            {leftHanded && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="text-amber-600 dark:text-amber-400">
                  {t.library.leftHandedActive}
                </span>
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFavoritesOnly((prev) => !prev)}
          aria-pressed={favoritesOnly}
          className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            favoritesOnly
              ? 'bg-amber-500 text-stone-950 border-amber-500'
              : 'bg-white dark:bg-[#131720] border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-200 hover:border-amber-500/50'
          }`}
        >
          <Star className={`w-4 h-4 ${favoritesOnly ? 'fill-current' : ''}`} aria-hidden="true" />
          <span>{t.library.favoritesOnly}</span>
        </button>
      </header>

      {/* Search & Filters */}
      <section className="space-y-3">
        <div className="relative">
          <label htmlFor="chord-search" className="sr-only">
            {t.library.searchPlaceholder}
          </label>
          <Search
            className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="chord-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.library.searchPlaceholder}
            className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] text-sm focus:outline-none focus:border-amber-500"
          />
        </div>

        {/* Root Filter */}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.library.allRoots}>
          <button
            type="button"
            onClick={() => setRootFilter('all')}
            className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              rootFilter === 'all'
                ? 'bg-amber-500 text-stone-950'
                : 'bg-white dark:bg-[#131720] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300'
            }`}
          >
            {t.library.allRoots}
          </button>
          {rootLabels.map((label, idx) => {
            const pc = idx as PitchClass;
            const active = rootFilter === pc;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setRootFilter(pc)}
                className={`min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-xl text-xs font-semibold font-mono transition-colors ${
                  active
                    ? 'bg-amber-500 text-stone-950'
                    : 'bg-white dark:bg-[#131720] border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:border-amber-500/50'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Quality Filter */}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.library.allQualities}>
          <button
            type="button"
            onClick={() => setQualityFilter('all')}
            className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              qualityFilter === 'all'
                ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-950'
                : 'bg-white dark:bg-[#131720] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300'
            }`}
          >
            {t.library.allQualities}
          </button>
          {ALL_QUALITIES.map((q) => {
            const active = qualityFilter === q;
            return (
              <button
                key={q}
                type="button"
                onClick={() => setQualityFilter(q)}
                className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-semibold font-mono transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-950'
                    : 'bg-white dark:bg-[#131720] border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:border-amber-500/50'
                }`}
              >
                {q}
              </button>
            );
          })}
        </div>
      </section>

      {/* Chord Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-8 text-center text-sm text-stone-500">
          {t.library.emptyResult}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((chord) => {
            const symbol = formatChordSymbol(chord.root, chord.quality, notation);
            const notes = getChordNoteNames(chord.root, chord.quality, notation).join(' · ');
            const isFav = favorites.includes(chord.id);
            return (
              <article
                key={chord.id}
                className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-3.5 flex flex-col justify-between transition-colors hover:border-amber-500/50"
              >
                <div className="flex items-start justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => openChordDetail(chord)}
                    className="text-left min-h-[44px] flex-1 focus-visible:outline-2 focus-visible:outline-amber-500 rounded-lg"
                  >
                    <div className="font-display text-xl font-bold leading-tight">
                      {symbol}
                    </div>
                    <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400 font-mono">
                      {notes}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleFavorite(chord.id)}
                    aria-label={`${isFav ? 'Убрать из избранного' : 'В избранное'} ${symbol}`}
                    aria-pressed={isFav}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-400 hover:text-amber-500 transition-colors"
                  >
                    <Star
                      className={`w-4 h-4 ${isFav ? 'fill-amber-500 text-amber-500' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => openChordDetail(chord)}
                  aria-label={`Открыть аккорд ${symbol}`}
                  className="my-2 mx-auto w-full max-w-[136px] block focus-visible:outline-2 focus-visible:outline-amber-500 rounded-xl"
                >
                  <ChordDiagram
                    voicing={chord.voicings[0]}
                    leftHanded={leftHanded}
                    fretSuffix={language === 'ru' ? 'л.' : 'fr'}
                    label={symbol}
                  />
                </button>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-stone-800/80">
                  <span className="text-xs text-stone-500 dark:text-stone-400 font-mono">
                    1/{chord.voicings.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePlay(chord, 0)}
                    aria-label={`${t.library.listen} ${symbol}`}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition-colors"
                  >
                    <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.library.listen}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Chord Detail Modal */}
      {selectedChord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-chord-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#131720] border border-stone-200 dark:border-stone-800 p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 id="detail-chord-title" className="text-3xl font-display font-bold">
                  {formatChordSymbol(selectedChord.root, selectedChord.quality, notation)}
                </h2>
                <p className="mt-0.5 text-sm text-stone-500 dark:text-stone-400">
                  {t.library.notesLabel}:{' '}
                  <span className="font-mono text-stone-800 dark:text-stone-200">
                    {getChordNoteNames(selectedChord.root, selectedChord.quality, notation).join(
                      ' · '
                    )}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedChord(null)}
                aria-label="Закрыть"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 max-w-[220px] mx-auto">
              <ChordDiagram
                voicing={selectedChord.voicings[voicingIndex] ?? selectedChord.voicings[0]}
                leftHanded={leftHanded}
                fretSuffix={language === 'ru' ? 'л.' : 'fr'}
                label={selectedChord.name}
              />
            </div>

            {/* Voicing Switcher */}
            {selectedChord.voicings.length > 1 && (
              <div className="mt-3 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setVoicingIndex((i) =>
                      i === 0 ? selectedChord.voicings.length - 1 : i - 1
                    )
                  }
                  aria-label="Предыдущая аппликатура"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-sm font-mono">
                  {t.library.voicingLabel} {voicingIndex + 1} / {selectedChord.voicings.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setVoicingIndex((i) => (i + 1) % selectedChord.voicings.length)
                  }
                  aria-label="Следующая аппликатура"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handlePlay(selectedChord, voicingIndex)}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-xl border border-stone-300 dark:border-stone-700 font-semibold text-sm hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              >
                <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.library.listen}</span>
              </button>
              <button
                type="button"
                onClick={() => handlePracticeChord(selectedChord)}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-xl bg-amber-500 text-stone-950 font-semibold text-sm hover:bg-amber-400 transition-colors"
              >
                <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.library.trainThis}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
