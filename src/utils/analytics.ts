import type {
  AttemptRecord,
  Difficulty,
  MockTestConfig,
  MockTestResult,
  Question,
  QuestionProgress,
  SubjectStats,
  TopicStats,
} from '../types/revizo';

export const ALL_DIFFICULTIES: Difficulty[] = [
  'Easy',
  'Medium',
  'Hard',
  'Super Hard',
  'Case Study',
];

export interface OverallSummary {
  totalQuestions: number;
  attemptedQuestions: number;
  unattemptedQuestions: number;
  correctQuestionsLatest: number;
  totalAttempts: number;
  totalCorrectAttempts: number;
  totalIncorrectAttempts: number;
  accuracy: number;
  completionPercent: number;
  topicsCompleted: number;
  topicsInProgress: number;
  topicsPending: number;
  totalTopics: number;
  bookmarksCount: number;
  incorrectBankCount: number;
  pyqCount: number;
  mockTestsTaken: number;
}

export function computeOverallSummary(
  questionBank: Question[],
  questionProgress: Record<string, QuestionProgress>,
  attemptHistory: AttemptRecord[],
  bookmarks: string[],
  mockResults: MockTestResult[],
  topicStats: TopicStats[]
): OverallSummary {
  const bankIds = new Set(questionBank.map((q) => q.id));
  const attemptedQuestions = questionBank.filter((q) => {
    const p = questionProgress[q.id];
    return p && p.attempts > 0;
  }).length;

  const correctQuestionsLatest = questionBank.filter((q) => {
    const p = questionProgress[q.id];
    return p && p.attempts > 0 && p.lastIsCorrect;
  }).length;

  const validAttempts = attemptHistory.filter((a) => bankIds.has(a.questionId));
  const totalAttempts = validAttempts.length;
  const totalCorrectAttempts = validAttempts.filter((a) => a.isCorrect).length;
  const totalIncorrectAttempts = totalAttempts - totalCorrectAttempts;
  const accuracy =
    totalAttempts > 0 ? Math.round((totalCorrectAttempts / totalAttempts) * 100) : 0;

  const totalQuestions = questionBank.length;
  const completionPercent =
    totalQuestions > 0 ? Math.round((attemptedQuestions / totalQuestions) * 100) : 0;

  const topicsCompleted = topicStats.filter((t) => t.status === 'Completed').length;
  const topicsInProgress = topicStats.filter((t) => t.status === 'In Progress').length;
  const topicsPending = topicStats.filter((t) => t.status === 'Not Started').length;

  const incorrectBankCount = questionBank.filter(
    (q) => questionProgress[q.id]?.inIncorrectBank
  ).length;

  const bookmarksCount = bookmarks.filter((id) => bankIds.has(id)).length;
  const pyqCount = questionBank.filter((q) => q.isPYQ).length;

  return {
    totalQuestions,
    attemptedQuestions,
    unattemptedQuestions: Math.max(0, totalQuestions - attemptedQuestions),
    correctQuestionsLatest,
    totalAttempts,
    totalCorrectAttempts,
    totalIncorrectAttempts,
    accuracy,
    completionPercent,
    topicsCompleted,
    topicsInProgress,
    topicsPending,
    totalTopics: topicStats.length,
    bookmarksCount,
    incorrectBankCount,
    pyqCount,
    mockTestsTaken: mockResults.length,
  };
}

export function computeTopicStats(
  questionBank: Question[],
  questionProgress: Record<string, QuestionProgress>
): TopicStats[] {
  const map = new Map<string, Question[]>();
  for (const q of questionBank) {
    const key = `${q.subject}|||${q.unit}|||${q.topic}`;
    const list = map.get(key) ?? [];
    list.push(q);
    map.set(key, list);
  }

  const results: TopicStats[] = [];
  for (const [, questions] of map.entries()) {
    const first = questions[0];
    const countsByDifficulty: Record<Difficulty, number> = {
      Easy: 0,
      Medium: 0,
      Hard: 0,
      'Super Hard': 0,
      'Case Study': 0,
    };

    let attemptedQuestions = 0;
    let totalAttempts = 0;
    let correctAttempts = 0;
    let pyqCount = 0;
    let markedForRevisionCount = 0;

    for (const q of questions) {
      countsByDifficulty[q.difficulty] = (countsByDifficulty[q.difficulty] || 0) + 1;
      if (q.isPYQ) pyqCount += 1;

      const p = questionProgress[q.id];
      if (p) {
        if (p.attempts > 0) attemptedQuestions += 1;
        totalAttempts += p.attempts;
        correctAttempts += p.correctCount;
        if (p.markedForRevision) markedForRevisionCount += 1;
      }
    }

    const totalQuestions = questions.length;
    const completionPercent =
      totalQuestions > 0 ? Math.round((attemptedQuestions / totalQuestions) * 100) : 0;
    const accuracy =
      totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;

    let status: TopicStats['status'] = 'Not Started';
    if (attemptedQuestions > 0 && attemptedQuestions >= totalQuestions) {
      status = 'Completed';
    } else if (attemptedQuestions > 0) {
      status = 'In Progress';
    }

    results.push({
      subject: first.subject,
      unit: first.unit,
      topic: first.topic,
      totalQuestions,
      attemptedQuestions,
      correctAttempts,
      totalAttempts,
      accuracy,
      completionPercent,
      status,
      countsByDifficulty,
      pyqCount,
      markedForRevisionCount,
    });
  }

  return results.sort(
    (a, b) =>
      a.subject.localeCompare(b.subject) ||
      a.unit.localeCompare(b.unit) ||
      a.topic.localeCompare(b.topic)
  );
}

export function computeSubjectStats(
  questionBank: Question[],
  questionProgress: Record<string, QuestionProgress>,
  topicStats: TopicStats[]
): SubjectStats[] {
  const bySubject = new Map<string, Question[]>();
  for (const q of questionBank) {
    const arr = bySubject.get(q.subject) ?? [];
    arr.push(q);
    bySubject.set(q.subject, arr);
  }

  const subjects: SubjectStats[] = [];
  for (const [subject, questions] of bySubject.entries()) {
    const units = new Set(questions.map((q) => q.unit));
    const subTopics = topicStats.filter((t) => t.subject === subject);
    const completedTopics = subTopics.filter((t) => t.status === 'Completed').length;

    let attemptedQuestions = 0;
    let totalAttempts = 0;
    let correctAttempts = 0;
    for (const q of questions) {
      const p = questionProgress[q.id];
      if (p) {
        if (p.attempts > 0) attemptedQuestions += 1;
        totalAttempts += p.attempts;
        correctAttempts += p.correctCount;
      }
    }

    const totalQuestions = questions.length;
    const completionPercent =
      totalQuestions > 0 ? Math.round((attemptedQuestions / totalQuestions) * 100) : 0;
    const accuracy =
      totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0;

    let status: SubjectStats['status'] = 'Not Started';
    if (attemptedQuestions > 0 && attemptedQuestions >= totalQuestions) {
      status = 'Completed';
    } else if (attemptedQuestions > 0) {
      status = 'In Progress';
    }

    subjects.push({
      subject,
      totalUnits: units.size,
      totalTopics: subTopics.length,
      completedTopics,
      totalQuestions,
      attemptedQuestions,
      accuracy,
      completionPercent,
      status,
    });
  }

  return subjects.sort((a, b) => a.subject.localeCompare(b.subject));
}

export interface DifficultyPerformance {
  difficulty: Difficulty;
  totalQuestions: number;
  attemptedQuestions: number;
  totalAttempts: number;
  correctAttempts: number;
  accuracy: number;
}

export function computeDifficultyPerformance(
  questionBank: Question[],
  questionProgress: Record<string, QuestionProgress>
): DifficultyPerformance[] {
  return ALL_DIFFICULTIES.map((difficulty) => {
    const subset = questionBank.filter((q) => q.difficulty === difficulty);
    let attemptedQuestions = 0;
    let totalAttempts = 0;
    let correctAttempts = 0;

    for (const q of subset) {
      const p = questionProgress[q.id];
      if (p) {
        if (p.attempts > 0) attemptedQuestions += 1;
        totalAttempts += p.attempts;
        correctAttempts += p.correctCount;
      }
    }

    return {
      difficulty,
      totalQuestions: subset.length,
      attemptedQuestions,
      totalAttempts,
      correctAttempts,
      accuracy: totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0,
    };
  });
}

export interface PyqPaperGroup {
  key: string;
  subject: string;
  year: string;
  paperTitle: string;
  questions: Question[];
  difficulties: Difficulty[];
}

export function groupPyqPapers(questionBank: Question[]): PyqPaperGroup[] {
  const pyqs = questionBank.filter((q) => q.isPYQ);
  const map = new Map<string, Question[]>();
  for (const q of pyqs) {
    const yearStr = q.year !== null && q.year !== undefined ? String(q.year) : 'Unspecified';
    const paperTitle = q.paperTitle || `${q.subject} (${yearStr})`;
    const key = `${q.subject}|||${yearStr}|||${paperTitle}`;
    const arr = map.get(key) ?? [];
    arr.push(q);
    map.set(key, arr);
  }

  return Array.from(map.entries())
    .map(([key, questions]) => {
      const sorted = [...questions].sort(
        (a, b) => (a.questionNumber ?? 9999) - (b.questionNumber ?? 9999)
      );
      const first = sorted[0];
      const yearStr =
        first.year !== null && first.year !== undefined ? String(first.year) : 'Unspecified';
      const paperTitle = first.paperTitle || `${first.subject} (${yearStr})`;
      const difficulties = Array.from(new Set(sorted.map((q) => q.difficulty)));
      return {
        key,
        subject: first.subject,
        year: yearStr,
        paperTitle,
        questions: sorted,
        difficulties,
      };
    })
    .sort((a, b) => b.year.localeCompare(a.year) || a.paperTitle.localeCompare(b.paperTitle));
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildCustomMockQuestions(
  pool: Question[],
  totalCount: number,
  difficultyWeights: Record<Difficulty, number>
): Question[] {
  if (pool.length === 0 || totalCount <= 0) return [];
  const target = Math.min(totalCount, pool.length);

  const totalWeight = ALL_DIFFICULTIES.reduce(
    (sum, d) => sum + Math.max(0, difficultyWeights[d] || 0),
    0
  );

  if (totalWeight <= 0) {
    return shuffleArray(pool).slice(0, target);
  }

  const chosen = new Set<string>();
  const picked: Question[] = [];

  for (const diff of ALL_DIFFICULTIES) {
    const weight = Math.max(0, difficultyWeights[diff] || 0);
    if (weight === 0) continue;
    const quota = Math.round((weight / totalWeight) * target);
    const diffPool = shuffleArray(pool.filter((q) => q.difficulty === diff && !chosen.has(q.id)));
    for (const q of diffPool.slice(0, quota)) {
      if (picked.length < target) {
        chosen.add(q.id);
        picked.push(q);
      }
    }
  }

  if (picked.length < target) {
    const remaining = shuffleArray(pool.filter((q) => !chosen.has(q.id)));
    for (const q of remaining) {
      if (picked.length >= target) break;
      chosen.add(q.id);
      picked.push(q);
    }
  }

  return shuffleArray(picked);
}

export function gradeMockExam(
  config: MockTestConfig,
  questionBank: Question[],
  answers: Record<string, number | null>,
  markedForReview: string[],
  startedAt: string,
  submittedAt: string,
  autoSubmitted: boolean
): MockTestResult {
  const byId = new Map(questionBank.map((q) => [q.id, q]));
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;

  for (const qId of config.questionIds) {
    const q = byId.get(qId);
    if (!q) continue;
    const ans = answers[qId];
    if (ans === null || ans === undefined) {
      unattemptedCount += 1;
    } else if (ans === q.correctAnswer) {
      correctCount += 1;
    } else {
      incorrectCount += 1;
    }
  }

  const totalQuestions = config.questionIds.length;
  const attempted = correctCount + incorrectCount;
  const accuracy = attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;
  const startedMs = new Date(startedAt).getTime();
  const submittedMs = new Date(submittedAt).getTime();
  const timeTakenSeconds = Math.max(
    1,
    Math.min(
      config.durationMinutes * 60,
      Math.round((submittedMs - startedMs) / 1000)
    )
  );

  return {
    id: `mock_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: config.title,
    mode: config.mode,
    questionIds: [...config.questionIds],
    durationMinutes: config.durationMinutes,
    startedAt,
    submittedAt,
    timeTakenSeconds,
    answers: { ...answers },
    markedForReview: [...markedForReview],
    score: correctCount,
    totalQuestions,
    correctCount,
    incorrectCount,
    unattemptedCount,
    accuracy,
    autoSubmitted,
  };
}

export interface DailyProgressPoint {
  dateKey: string;
  label: string;
  attempts: number;
  correct: number;
  accuracy: number;
}

export function computeDailyProgress(
  attemptHistory: AttemptRecord[],
  days = 10
): DailyProgressPoint[] {
  const byDay = new Map<string, { attempts: number; correct: number }>();
  for (const a of attemptHistory) {
    const dateKey = a.timestamp.slice(0, 10);
    const cur = byDay.get(dateKey) ?? { attempts: 0, correct: 0 };
    cur.attempts += 1;
    if (a.isCorrect) cur.correct += 1;
    byDay.set(dateKey, cur);
  }

  return Array.from(byDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-days)
    .map(([dateKey, val]) => ({
      dateKey,
      label: dateKey.slice(5),
      attempts: val.attempts,
      correct: val.correct,
      accuracy: val.attempts > 0 ? Math.round((val.correct / val.attempts) * 100) : 0,
    }));
}

export interface TopicRecommendations {
  strongTopics: TopicStats[];
  weakTopics: TopicStats[];
  needsRevisionTopics: TopicStats[];
}

export function computeTopicRecommendations(topicStats: TopicStats[]): TopicRecommendations {
  const attempted = topicStats.filter((t) => t.totalAttempts > 0);
  const strongTopics = attempted
    .filter((t) => t.accuracy >= 75 && t.totalAttempts >= 3)
    .sort((a, b) => b.accuracy - a.accuracy || b.totalAttempts - a.totalAttempts);

  const weakTopics = attempted
    .filter((t) => t.accuracy < 60)
    .sort((a, b) => a.accuracy - b.accuracy || b.totalAttempts - a.totalAttempts);

  const needsRevisionTopics = topicStats
    .filter(
      (t) =>
        t.status !== 'Completed' ||
        t.markedForRevisionCount > 0 ||
        (t.totalAttempts > 0 && t.accuracy < 70)
    )
    .sort(
      (a, b) =>
        b.markedForRevisionCount - a.markedForRevisionCount ||
        a.completionPercent - b.completionPercent ||
        a.accuracy - b.accuracy
    );

  return { strongTopics, weakTopics, needsRevisionTopics };
}

