import type { ChordId } from '../../chords/types';

export interface LessonDefinition {
  id: number;
  titleRu: string;
  titleEn: string;
  summaryRu: string;
  summaryEn: string;
  tipsRu: string[];
  tipsEn: string[];
  practiceMode: 'none' | 'single' | 'transition';
  chordPool: ChordId[];
  previewChordId?: ChordId;
  requiredSuccesses: number;
  totalAttemptsTarget: number;
  bpm?: number;
}

export const BEGINNER_LESSONS: LessonDefinition[] = [
  {
    id: 1,
    titleRu: 'Как держать гитару и ставить пальцы',
    titleEn: 'Posture & Finger Placement',
    summaryRu:
      'Прежде чем учить первый аккорд, настрой правильную посадку. Подушечки пальцев левой руки должны прижимать струну строго перпендикулярно накладке, прямо перед металлическим порожком лада.',
    summaryEn:
      'Before learning your first chord, set up comfortable posture. Press strings with the very tips of your fingers, just behind the fret wire.',
    tipsRu: [
      'Большой палец левой руки опирается в середину тыльной стороны грифа, не обхватывай гриф «в кулак».',
      'Ставь пальцы ближе к следующему порожку — так нужно меньше усилия и струна не звенит.',
      'Округли ладонь, чтобы нижние пальцы не задевали соседние открытые струны.',
    ],
    tipsEn: [
      'Rest your thumb behind the neck near the middle for clean reach.',
      'Place fingers close to the fret wire to avoid fret buzz.',
      'Arch your fingers so adjacent open strings ring freely.',
    ],
    practiceMode: 'none',
    chordPool: [],
    requiredSuccesses: 0,
    totalAttemptsTarget: 0,
  },
  {
    id: 2,
    titleRu: 'Первый аккорд Em',
    titleEn: 'Your First Chord: Em',
    summaryRu:
      'Ми-минор (Em) — самый дружелюбный аккорд на гитаре: зажимаются всего две струны (5-я и 4-я на 2-м ладу), а звучат все шесть.',
    summaryEn:
      'E minor (Em) is the easiest open chord: fret only two strings (A and D on fret 2) and strum all six.',
    tipsRu: [
      'Средний палец (2) — на 5-ю струну, 2-й лад; безымянный (3) — на 4-ю струну, 2-й лад.',
      'Проверь каждую струну по очереди: 3-я, 2-я и 1-я должны звучать открытыми.',
    ],
    tipsEn: [
      'Middle finger (2) on 5th string fret 2; ring finger (3) on 4th string fret 2.',
      'Pluck each string individually to make sure open G, B, and high E ring clearly.',
    ],
    practiceMode: 'single',
    chordPool: ['E_m'],
    previewChordId: 'E_m',
    requiredSuccesses: 8,
    totalAttemptsTarget: 10,
  },
  {
    id: 3,
    titleRu: 'Аккорд Am и смена Em ↔ Am',
    titleEn: 'Am Chord & Em ↔ Am Switch',
    summaryRu:
      'Ля-минор (Am) повторяет форму Em на одну струну ниже плюс указательный палец на 2-й струне, 1-й лад. Шестую струну стараемся не задевать.',
    summaryEn:
      'A minor (Am) shifts the Em shape down one string and adds your index finger on the 2nd string, 1st fret. Mute or skip the low E string.',
    tipsRu: [
      'При переходе Em → Am переноси всю конструкцию из среднего и безымянного пальцев синхронно.',
      'Ударь по струнам от 5-й к 1-й, оставляя 6-ю струну тихой.',
    ],
    tipsEn: [
      'Move your middle and ring fingers together as a single unit from Em to Am.',
      'Strum from the 5th string down, skipping the 6th string.',
    ],
    practiceMode: 'single',
    chordPool: ['E_m', 'A_m'],
    previewChordId: 'A_m',
    requiredSuccesses: 8,
    totalAttemptsTarget: 10,
  },
  {
    id: 4,
    titleRu: 'Аккорд D и смена Am ↔ D',
    titleEn: 'D Chord & Am ↔ D Switch',
    summaryRu:
      'Ре-мажор (D) образует компактный треугольник на верхних трёх струнах. Играются только 4 тонкие струны (от открытой D).',
    summaryEn:
      'D major forms a tight triangle on the top three strings. Strum only the top four strings starting from open D.',
    tipsRu: [
      'Указательный (1) — 3-я струна 2-й лад, безымянный (3) — 2-я струна 3-й лад, средний (2) — 1-я струна 2-й лад.',
      'Старайся не глушить 1-ю струну подушечкой безымянного пальца.',
    ],
    tipsEn: [
      'Index (1) on G fret 2, ring (3) on B fret 3, middle (2) on high E fret 2.',
      'Keep your ring finger arched so the 1st string rings out clearly.',
    ],
    practiceMode: 'single',
    chordPool: ['A_m', 'D_maj'],
    previewChordId: 'D_maj',
    requiredSuccesses: 8,
    totalAttemptsTarget: 10,
  },
  {
    id: 5,
    titleRu: 'Аккорд G',
    titleEn: 'G Major Chord',
    summaryRu:
      'Соль-мажор (G) звучит широко и объёмно на всех шести струнах. Это один из главных аккордов в акустической музыке.',
    summaryEn:
      'G major uses all six strings for a full, bright acoustic sound. It is a staple across rock, pop, and folk.',
    tipsRu: [
      'Средний (2) — 6-я струна 3-й лад, указательный (1) — 5-я струна 2-й лад, безымянный (3) или мизинец (4) — 1-я струна 3-й лад.',
      'Средние струны (4, 3, 2) должны оставаться открытыми и не задеваться ладонью.',
    ],
    tipsEn: [
      'Middle (2) on 6th string fret 3, index (1) on 5th string fret 2, ring (3) on 1st string fret 3.',
      'Keep the middle open strings (D, G, B) ringing cleanly.',
    ],
    practiceMode: 'single',
    chordPool: ['G_maj'],
    previewChordId: 'G_maj',
    requiredSuccesses: 8,
    totalAttemptsTarget: 10,
  },
  {
    id: 6,
    titleRu: 'Аккорд C и переходы между 4 выученными',
    titleEn: 'C Major & 4-Chord Transitions',
    summaryRu:
      'До-мажор (C) требует диагональной растяжки от 1-го до 3-го лада. Закрепим все четыре выученных аккорда в одной сессии.',
    summaryEn:
      'C major stretches diagonally across three frets. Let us combine C, G, D, Em, and Am in one training pool.',
    tipsRu: [
      'Разверни запястье чуть вперёд, чтобы безымянный палец легко доставал до 5-й струны 3-го лада.',
      'Не торопись: чистое звучание важнее скорости смены.',
    ],
    tipsEn: [
      'Angle your wrist slightly forward so your ring finger reaches the 5th string 3rd fret comfortably.',
      'Prioritize clean notes over speed as you switch.',
    ],
    practiceMode: 'single',
    chordPool: ['C_maj', 'G_maj', 'D_maj', 'E_m', 'A_m'],
    previewChordId: 'C_maj',
    requiredSuccesses: 8,
    totalAttemptsTarget: 10,
  },
  {
    id: 7,
    titleRu: 'Упрощённый F через «ступеньку» Fmaj7',
    titleEn: 'Easy F via Fmaj7 Stepping Stone',
    summaryRu:
      'Полное баррэ F даётся не сразу. Начни с Fmaj7 — он звучит мягко, не требует баррэ и повторяет «лесенку» аккорда C.',
    summaryEn:
      'Full barre F takes time. Start with Fmaj7 — a lush open voicing with the same stair-step shape as C.',
    tipsRu: [
      'Безымянный (3) — 4-я струна 3-й лад, средний (2) — 3-я струна 2-й лад, указательный (1) — 2-я струна 1-й лад.',
      'Первая струна остаётся открытой, а 6-ю и 5-ю пропускаем.',
    ],
    tipsEn: [
      'Ring (3) on 4th string fret 3, middle (2) on 3rd string fret 2, index (1) on 2nd string fret 1.',
      'Let the 1st string ring open and avoid the 5th and 6th strings.',
    ],
    practiceMode: 'single',
    chordPool: ['F_maj7', 'C_maj'],
    previewChordId: 'F_maj7',
    requiredSuccesses: 8,
    totalAttemptsTarget: 10,
  },
  {
    id: 8,
    titleRu: 'Итоговая прогрессия Am–F–C–G',
    titleEn: 'Final Song Progression: Am–F–C–G',
    summaryRu:
      'Финальный экзамен: сыграй знаменитую последовательность Am → F → C → G под метроном на спокойном темпе 65 BPM.',
    summaryEn:
      'Final milestone: play the classic Am → F → C → G progression on beat at a steady 65 BPM.',
    tipsRu: [
      'Переставляй пальцы на последнюю долю такта, чтобы войти в следующий аккорд точно на «раз».',
      'Если баррэ F пока сложно, можешь использовать Fmaj7 для отработки ритма, или классический F.',
    ],
    tipsEn: [
      'Start shifting fingers just before beat 1 of the next bar so you land on time.',
      'Keep your strumming hand moving steadily with the pulse.',
    ],
    practiceMode: 'transition',
    chordPool: ['A_m', 'F_maj', 'C_maj', 'G_maj'],
    previewChordId: 'A_m',
    requiredSuccesses: 8,
    totalAttemptsTarget: 10,
    bpm: 65,
  },
];
