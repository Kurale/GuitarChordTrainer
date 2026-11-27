export type Language = 'ru' | 'en';

export interface Translations {
  appName: string;
  nav: {
    home: string;
    library: string;
    trainer: string;
    tuner: string;
    progress: string;
    lessons: string;
    transitions: string;
    metronome: string;
  };
  mic: {
    off: string;
    requesting: string;
    listening: string;
    denied: string;
    insecure: string;
    noDevice: string;
    error: string;
    enableBtn: string;
    resumeBtn: string;
    deniedTitle: string;
    deniedBody: string;
    insecureBody: string;
    noDeviceBody: string;
    demoFallbackBtn: string;
    headphoneTip: string;
  };
  onboarding: {
    skip: string;
    next: string;
    step1Title: string;
    step1Body: string;
    step2Title: string;
    step2Body: string;
    step3Title: string;
    step3Body: string;
    allowMic: string;
    continueNoMic: string;
  };
  home: {
    greeting: string;
    subtitle: string;
    quickTrain: string;
    quickTrainDesc: string;
    startSession: string;
    continueLesson: string;
    lessonsCompleted: string;
    weakChordsTitle: string;
    trainWeak: string;
    noSessionsTitle: string;
    noSessionsBody: string;
    startFirstLesson: string;
  };
  library: {
    title: string;
    searchPlaceholder: string;
    allRoots: string;
    allQualities: string;
    favoritesOnly: string;
    voicingLabel: string;
    listen: string;
    notesLabel: string;
    trainThis: string;
    emptyResult: string;
    totalVoicings: string;
    leftHandedActive: string;
  };
  trainer: {
    modeSingle: string;
    modeTransitions: string;
    playPrompt: string;
    selfCheckPrompt: string;
    strumWaiting: string;
    correct: string;
    incorrect: string;
    missingPrefix: string;
    checkStringHint: string;
    uncertain: string;
    playedBtn: string;
    missedBtn: string;
    skipBtn: string;
    scoreLabel: string;
    streakLabel: string;
    accuracyLabel: string;
    poolTitle: string;
    presetBasic8: string;
    customPool: string;
    timerLabel: string;
    timerOff: string;
    hideDiagramLabel: string;
    checkModeLabel: string;
    checkModeMic: string;
    checkModeSelf: string;
    lessonGoal: string;
    lessonPassedTitle: string;
    lessonPassedBody: string;
    nextLesson: string;
    listenTarget: string;
    showHint: string;
    secondsShort: string;
  };
  transitions: {
    title: string;
    presetsLabel: string;
    customLabel: string;
    addChord: string;
    clearCustom: string;
    startBtn: string;
    stopBtn: string;
    countIn: string;
    avgSwitch: string;
    worstSwitch: string;
    barAccuracy: string;
    chartTitle: string;
    noDataYet: string;
    barLabel: string;
    bpmLabel: string;
  };
  tuner: {
    tabTuner: string;
    tabMetronome: string;
    inTune: string;
    flat: string;
    sharp: string;
    silence: string;
    tuneStringHint: string;
    a4Label: string;
    notationLabel: string;
    notationLatin: string;
    notationSolfege: string;
    referenceTones: string;
    centsUnit: string;
  };
  metronome: {
    title: string;
    bpmLabel: string;
    timeSignature: string;
    tapTempo: string;
    silentMode: string;
    silentModeDesc: string;
    start: string;
    stop: string;
  };
  lessons: {
    title: string;
    subtitle: string;
    completed: string;
    available: string;
    startPractice: string;
    markRead: string;
    passRule: string;
    lessonPrefix: string;
  };
  progress: {
    title: string;
    streak: string;
    days: string;
    weeklyTitle: string;
    minutesUnit: string;
    accuracyTitle: string;
    weakTitle: string;
    weakEmpty: string;
    emptyTitle: string;
    emptyBody: string;
    exportJson: string;
    importJson: string;
    importSuccess: string;
    importError: string;
    resetAll: string;
    settingsTitle: string;
    themeLabel: string;
    themeDark: string;
    themeLight: string;
    leftHandedLabel: string;
    languageLabel: string;
    privacyTitle: string;
    privacyBody: string;
    installApp: string;
  };
}

export const DICTIONARY: Record<Language, Translations> = {
  ru: {
    appName: 'ChordLab',
    nav: {
      home: 'Главная',
      library: 'Библиотека',
      trainer: 'Тренажёр',
      tuner: 'Тюнер',
      progress: 'Прогресс',
      lessons: 'Уроки',
      transitions: 'Смены',
      metronome: 'Метроном',
    },
    mic: {
      off: 'Микрофон выкл',
      requesting: 'Запрос доступа…',
      listening: 'Слушаю',
      denied: 'Доступ запрещён',
      insecure: 'Нужен HTTPS',
      noDevice: 'Нет микрофона',
      error: 'Ошибка аудио',
      enableBtn: 'Включить микрофон',
      resumeBtn: 'Активировать звук',
      deniedTitle: 'Доступ к микрофону закрыт',
      deniedBody:
        'Чтобы проверять аккорды в реальном времени, разрешите доступ к микрофону в настройках браузера для этого сайта и нажмите «Повторить». Либо используйте режим самопроверки без микрофона.',
      insecureBody:
        'Браузер разрешает доступ к микрофону только по HTTPS или на localhost. Откройте приложение по защищённому соединению или используйте режим самопроверки.',
      noDeviceBody:
        'Аудиовход не обнаружен. Подключите микрофон или перейдите в режим самопроверки.',
      demoFallbackBtn: 'Демо-режим (самопроверка)',
      headphoneTip: 'Используйте наушники или беззвучный метроном, чтобы микрофон не ловил клики.',
    },
    onboarding: {
      skip: 'Пропустить',
      next: 'Далее',
      step1Title: 'Тренируй гитарные аккорды с мгновенной проверкой',
      step1Body:
        'ChordLab показывает аппликатуру, слушает твою гитару через микрофон и подсказывает, какая именно нота не звучит.',
      step2Title: 'Звук остаётся только на твоём устройстве',
      step2Body:
        'Весь анализ спектра происходит локально в браузере через Web Audio API. Аудиопоток не записывается и никуда не передаётся.',
      step3Title: 'Готов к первой тренировке?',
      step3Body:
        'Разреши доступ к микрофону для автоматического распознавания или продолжай в режиме ручной самопроверки.',
      allowMic: 'Разрешить микрофон',
      continueNoMic: 'Продолжить без микрофона',
    },
    home: {
      greeting: 'Студия практики',
      subtitle: 'Возьми гитару, выбери модуль и следи за чистотой каждой ноты.',
      quickTrain: 'Базовые 8 аккордов',
      quickTrainDesc: 'C, G, D, A, E, Am, Em, Dm — фундамент большинства песен.',
      startSession: 'Начать тренировку',
      continueLesson: 'Продолжить уроки',
      lessonsCompleted: 'Пройдено уроков',
      weakChordsTitle: 'Требуют внимания',
      trainWeak: 'Тренировать слабые',
      noSessionsTitle: 'Начни с первого урока',
      noSessionsBody: 'Пошаговый курс для новичка покажет постановку рук и первые аккорды с практикой.',
      startFirstLesson: 'Открыть урок 1',
    },
    library: {
      title: 'Библиотека аккордов',
      searchPlaceholder: 'Поиск: Am, Fmaj7, Dsus4…',
      allRoots: 'Все тоники',
      allQualities: 'Все типы',
      favoritesOnly: 'Избранное',
      voicingLabel: 'Аппликатура',
      listen: 'Послушать',
      notesLabel: 'Ноты аккорда',
      trainThis: 'Тренировать',
      emptyResult: 'По выбранным фильтрам аккорды не найдены.',
      totalVoicings: 'аппликатур',
      leftHandedActive: 'Режим левши включён',
    },
    trainer: {
      modeSingle: 'Аккорды',
      modeTransitions: 'Смены аккордов',
      playPrompt: 'Возьми аккорд и ударь по струнам',
      selfCheckPrompt: 'Возьми аккорд и отметь результат',
      strumWaiting: 'Слушаю удар…',
      correct: 'Верно!',
      incorrect: 'Не все ноты звучат',
      missingPrefix: 'Не слышу',
      checkStringHint: 'проверь, звучит ли струна',
      uncertain: 'Звук неясный — ударь по всем струнам чище',
      playedBtn: 'Сыграл верно',
      missedBtn: 'Не получилось',
      skipBtn: 'Пропустить',
      scoreLabel: 'Верно',
      streakLabel: 'Серия',
      accuracyLabel: 'Точность',
      poolTitle: 'Пул аккордов',
      presetBasic8: 'Базовые 8',
      customPool: 'Выбрать вручную',
      timerLabel: 'Таймер на аккорд',
      timerOff: 'Выкл',
      hideDiagramLabel: 'Скрывать диаграмму (память)',
      checkModeLabel: 'Режим проверки',
      checkModeMic: 'Микрофон',
      checkModeSelf: 'Самопроверка',
      lessonGoal: 'Цель урока',
      lessonPassedTitle: 'Урок пройден!',
      lessonPassedBody: 'Отличный результат. Можно переходить к следующему шагу.',
      nextLesson: 'К списку уроков',
      listenTarget: 'Образец',
      showHint: 'Показать подсказку',
      secondsShort: 'с',
    },
    transitions: {
      title: 'Тренажёр смен',
      presetsLabel: 'Прогрессии',
      customLabel: 'Своя последовательность',
      addChord: 'Добавить аккорд',
      clearCustom: 'Очистить',
      startBtn: 'Старт с отсчётом',
      stopBtn: 'Остановить',
      countIn: 'Отсчёт',
      avgSwitch: 'Средняя смена',
      worstSwitch: 'Худшая смена',
      barAccuracy: 'Такты',
      chartTitle: 'Время смен по тактам (мс)',
      noDataYet: 'Запусти сессию, чтобы увидеть замеры времени смены аккордов.',
      barLabel: 'Такт',
      bpmLabel: 'Темп',
    },
    tuner: {
      tabTuner: 'Тюнер',
      tabMetronome: 'Метроном',
      inTune: 'В строе',
      flat: 'Ниже — подтяни',
      sharp: 'Выше — отпусти',
      silence: 'Сыграй открытую струну',
      tuneStringHint: 'Настраивайте струну',
      a4Label: 'Опорная A4',
      notationLabel: 'Нотация',
      notationLatin: 'C, D, E',
      notationSolfege: 'До, Ре, Ми',
      referenceTones: 'Эталонный тон струн',
      centsUnit: 'цт',
    },
    metronome: {
      title: 'Метроном',
      bpmLabel: 'Темп (BPM)',
      timeSignature: 'Размер',
      tapTempo: 'Tap tempo',
      silentMode: 'Беззвучный метроном',
      silentModeDesc: 'Только визуальная пульсация — не мешает микрофону',
      start: 'Запустить',
      stop: 'Пауза',
    },
    lessons: {
      title: 'Уроки для новичка',
      subtitle: 'Последовательный курс от постановки рук к первой песенной прогрессии.',
      completed: 'Пройден',
      available: 'Открыт',
      startPractice: 'Практика в тренажёре',
      markRead: 'Отметить как изученный',
      passRule: 'Критерий: 8 верных из 10 попыток',
      lessonPrefix: 'Урок',
    },
    progress: {
      title: 'Прогресс и настройки',
      streak: 'Серия дней',
      days: 'дн.',
      weeklyTitle: 'Практика за неделю',
      minutesUnit: 'мин',
      accuracyTitle: 'Точность по аккордам',
      weakTitle: 'Слабые аккорды (≥ 10 попыток)',
      weakEmpty: 'Слабых аккордов пока не выявлено — продолжайте тренировки.',
      emptyTitle: 'Пока нет записанных попыток',
      emptyBody: 'Пройдите первый урок или запустите тренировку базовых 8 аккордов.',
      exportJson: 'Экспорт JSON',
      importJson: 'Импорт JSON',
      importSuccess: 'Прогресс успешно восстановлен.',
      importError: 'Неверный формат JSON-файла.',
      resetAll: 'Сбросить прогресс',
      settingsTitle: 'Настройки',
      themeLabel: 'Тема оформления',
      themeDark: 'Тёмная',
      themeLight: 'Светлая',
      leftHandedLabel: 'Режим для левшей (зеркальный гриф)',
      languageLabel: 'Язык интерфейса',
      privacyTitle: 'Локальное хранение и приватность',
      privacyBody:
        'Все настройки, статистика и прогресс уроков хранятся только в localStorage вашего браузера. Аудио с микрофона обрабатывается локально и никогда не сохраняется и не отправляется на сервер.',
      installApp: 'Установить приложение',
    },
  },
  en: {
    appName: 'ChordLab',
    nav: {
      home: 'Home',
      library: 'Library',
      trainer: 'Trainer',
      tuner: 'Tuner',
      progress: 'Progress',
      lessons: 'Lessons',
      transitions: 'Changes',
      metronome: 'Metronome',
    },
    mic: {
      off: 'Mic off',
      requesting: 'Requesting…',
      listening: 'Listening',
      denied: 'Mic denied',
      insecure: 'HTTPS required',
      noDevice: 'No microphone',
      error: 'Audio error',
      enableBtn: 'Enable microphone',
      resumeBtn: 'Resume audio',
      deniedTitle: 'Microphone access is blocked',
      deniedBody:
        'Allow microphone access in your browser site settings and retry, or continue using Self-Check mode without a microphone.',
      insecureBody:
        'Browsers only allow microphone capture over HTTPS or localhost. Open via a secure origin or use Self-Check mode.',
      noDeviceBody: 'No audio input device found. Connect a mic or switch to Self-Check mode.',
      demoFallbackBtn: 'Demo / Self-check mode',
      headphoneTip: 'Use headphones or silent visual metronome so the mic does not pick up clicks.',
    },
    onboarding: {
      skip: 'Skip',
      next: 'Next',
      step1Title: 'Train guitar chords with instant audio feedback',
      step1Body:
        'ChordLab displays fingerings, listens to your guitar via microphone, and tells you exactly which note is missing.',
      step2Title: 'Audio never leaves your device',
      step2Body:
        'All spectral analysis runs locally in the browser with Web Audio API. Nothing is recorded or uploaded.',
      step3Title: 'Ready for your first session?',
      step3Body:
        'Grant microphone access for automatic recognition or continue in manual self-check mode.',
      allowMic: 'Allow microphone',
      continueNoMic: 'Continue without mic',
    },
    home: {
      greeting: 'Practice Studio',
      subtitle: 'Grab your guitar, choose a module, and check every note clearly.',
      quickTrain: 'Basic 8 Chords',
      quickTrainDesc: 'C, G, D, A, E, Am, Em, Dm — foundation for hundreds of songs.',
      startSession: 'Start training',
      continueLesson: 'Continue lessons',
      lessonsCompleted: 'Lessons completed',
      weakChordsTitle: 'Needs attention',
      trainWeak: 'Practice weak chords',
      noSessionsTitle: 'Start with Lesson 1',
      noSessionsBody: 'A step-by-step beginner path covering posture and your first chords.',
      startFirstLesson: 'Open Lesson 1',
    },
    library: {
      title: 'Chord Library',
      searchPlaceholder: 'Search: Am, Fmaj7, Dsus4…',
      allRoots: 'All roots',
      allQualities: 'All qualities',
      favoritesOnly: 'Favorites',
      voicingLabel: 'Voicing',
      listen: 'Listen',
      notesLabel: 'Chord notes',
      trainThis: 'Practice',
      emptyResult: 'No chords match the current filters.',
      totalVoicings: 'voicings',
      leftHandedActive: 'Left-handed mode active',
    },
    trainer: {
      modeSingle: 'Chords',
      modeTransitions: 'Chord Changes',
      playPrompt: 'Fret the chord and strum all strings',
      selfCheckPrompt: 'Play the chord and mark your result',
      strumWaiting: 'Listening for strum…',
      correct: 'Correct!',
      incorrect: 'Missing notes',
      missingPrefix: 'Cannot hear',
      checkStringHint: 'check string',
      uncertain: 'Unclear strum — let all strings ring',
      playedBtn: 'Played cleanly',
      missedBtn: 'Missed it',
      skipBtn: 'Skip',
      scoreLabel: 'Score',
      streakLabel: 'Streak',
      accuracyLabel: 'Accuracy',
      poolTitle: 'Chord Pool',
      presetBasic8: 'Basic 8',
      customPool: 'Custom selection',
      timerLabel: 'Timer per chord',
      timerOff: 'Off',
      hideDiagramLabel: 'Hide diagram (memory)',
      checkModeLabel: 'Check mode',
      checkModeMic: 'Microphone',
      checkModeSelf: 'Self-check',
      lessonGoal: 'Lesson goal',
      lessonPassedTitle: 'Lesson passed!',
      lessonPassedBody: 'Great accuracy. Ready for the next lesson.',
      nextLesson: 'Back to lessons',
      listenTarget: 'Preview',
      showHint: 'Show diagram',
      secondsShort: 's',
    },
    transitions: {
      title: 'Chord Changes',
      presetsLabel: 'Progressions',
      customLabel: 'Custom sequence',
      addChord: 'Add chord',
      clearCustom: 'Clear',
      startBtn: 'Start with count-in',
      stopBtn: 'Stop',
      countIn: 'Count-in',
      avgSwitch: 'Avg switch',
      worstSwitch: 'Slowest',
      barAccuracy: 'Bars',
      chartTitle: 'Switch time per bar (ms)',
      noDataYet: 'Start a session to measure chord transition timing.',
      barLabel: 'Bar',
      bpmLabel: 'Tempo',
    },
    tuner: {
      tabTuner: 'Tuner',
      tabMetronome: 'Metronome',
      inTune: 'In tune',
      flat: 'Flat — tune up',
      sharp: 'Sharp — tune down',
      silence: 'Pluck an open string',
      tuneStringHint: 'Tune string',
      a4Label: 'Reference A4',
      notationLabel: 'Notation',
      notationLatin: 'C, D, E',
      notationSolfege: 'Do, Re, Mi',
      referenceTones: 'Reference string tones',
      centsUnit: 'ct',
    },
    metronome: {
      title: 'Metronome',
      bpmLabel: 'Tempo (BPM)',
      timeSignature: 'Time signature',
      tapTempo: 'Tap tempo',
      silentMode: 'Silent visual mode',
      silentModeDesc: 'Visual beat pulse only — avoids microphone bleed',
      start: 'Start',
      stop: 'Stop',
    },
    lessons: {
      title: 'Beginner Lessons',
      subtitle: 'Step-by-step path from posture to your first song progression.',
      completed: 'Done',
      available: 'Ready',
      startPractice: 'Practice in Trainer',
      markRead: 'Mark as completed',
      passRule: 'Pass rule: 8 out of 10 clean chords',
      lessonPrefix: 'Lesson',
    },
    progress: {
      title: 'Progress & Settings',
      streak: 'Day streak',
      days: 'd',
      weeklyTitle: 'Weekly practice',
      minutesUnit: 'min',
      accuracyTitle: 'Accuracy by chord',
      weakTitle: 'Weak chords (≥ 10 attempts)',
      weakEmpty: 'No weak chords detected yet.',
      emptyTitle: 'No practice data yet',
      emptyBody: 'Complete Lesson 1 or start a Basic 8 practice session.',
      exportJson: 'Export JSON',
      importJson: 'Import JSON',
      importSuccess: 'Progress restored successfully.',
      importError: 'Invalid JSON backup file.',
      resetAll: 'Reset progress',
      settingsTitle: 'Settings',
      themeLabel: 'Theme',
      themeDark: 'Dark',
      themeLight: 'Light',
      leftHandedLabel: 'Left-handed mode (mirrored diagrams)',
      languageLabel: 'Interface language',
      privacyTitle: 'Local storage & privacy',
      privacyBody:
        'All settings, stats, and lesson progress are stored strictly in browser localStorage. Microphone audio is processed locally and never recorded or transmitted.',
      installApp: 'Install App',
    },
  },
};
