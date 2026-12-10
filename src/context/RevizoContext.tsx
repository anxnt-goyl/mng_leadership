import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  ActiveExamDraft,
  AttemptRecord,
  MockTestConfig,
  MockTestResult,
  PracticeModeType,
  Question,
  QuestionProgress,
  RevizoStore,
  SubjectStats,
  TopicStats,
  UserPreferences,
} from '../types/revizo';
import {
  buildProgressExportPayload,
  DEFAULT_PREFERENCES,
  loadStore,
  parseProgressImportPayload,
  saveStore,
} from '../storage/revizoStorage';
import {
  computeOverallSummary,
  computeSubjectStats,
  computeTopicStats,
  gradeMockExam,
  type OverallSummary,
} from '../utils/analytics';

interface RevizoContextValue {
  store: RevizoStore;
  storageError: string | null;
  topicStats: TopicStats[];
  subjectStats: SubjectStats[];
  summary: OverallSummary;
  appendQuestions: (newQuestions: Question[]) => number;
  recordAttempt: (
    questionId: string,
    selectedOption: number | null,
    mode: PracticeModeType
  ) => { isCorrect: boolean };
  toggleBookmark: (questionId: string) => void;
  toggleMarkForRevision: (questionId: string) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  startExam: (config: MockTestConfig) => void;
  updateExamDraft: (patch: Partial<ActiveExamDraft>) => void;
  submitExam: (autoSubmitted?: boolean) => MockTestResult | null;
  discardExamDraft: () => void;
  exportProgressJson: () => string;
  importProgressJson: (rawJson: string) => void;
  resetProgressOnly: () => void;
  clearQuestionBankAll: () => void;
}

const RevizoContext = createContext<RevizoContextValue | null>(null);

export function RevizoProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<RevizoStore>(() => loadStore());
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    const res = saveStore(store);
    setStorageError(res.ok ? null : (res.error ?? 'Storage write failed'));
  }, [store]);

  const appendQuestions = useCallback((newQuestions: Question[]) => {
    if (newQuestions.length === 0) return 0;
    let addedCount = 0;
    setStore((prev) => {
      const existingIds = new Set(prev.questionBank.map((q) => q.id));
      const uniqueNew = newQuestions.filter((q) => !existingIds.has(q.id));
      addedCount = uniqueNew.length;
      if (uniqueNew.length === 0) return prev;
      return {
        ...prev,
        bankClearedByUser: false,
        questionBank: [...prev.questionBank, ...uniqueNew],
      };
    });
    return addedCount;
  }, []);

  const applyAttemptToProgress = (
    prevProgress: Record<string, QuestionProgress>,
    question: Question,
    selectedOption: number | null,
    mode: PracticeModeType,
    timestamp: string
  ): { nextProgress: Record<string, QuestionProgress>; attempt: AttemptRecord } => {
    const isCorrect = selectedOption !== null && selectedOption === question.correctAnswer;
    const prevEntry = prevProgress[question.id];
    const nextHistory = [
      ...(prevEntry?.attemptHistory ?? []),
      { selectedOption, isCorrect, timestamp, mode },
    ].slice(-25);

    const wasEverIncorrect =
      Boolean(prevEntry?.previouslyIncorrect) ||
      Boolean(prevEntry?.inIncorrectBank) ||
      !isCorrect;

    // Clear rule for Incorrect Questions:
    // Any incorrect attempt places the question in the active incorrect list.
    // Once reattempted and answered correctly, latest performance clears it from active incorrect list
    // while keeping previouslyIncorrect = true so improvement can be tracked.
    const nextInIncorrectBank = !isCorrect;

    const updatedEntry: QuestionProgress = {
      questionId: question.id,
      attempts: (prevEntry?.attempts ?? 0) + 1,
      correctCount: (prevEntry?.correctCount ?? 0) + (isCorrect ? 1 : 0),
      incorrectCount: (prevEntry?.incorrectCount ?? 0) + (isCorrect ? 0 : 1),
      lastSelectedOption: selectedOption,
      lastIsCorrect: isCorrect,
      lastAttemptAt: timestamp,
      markedForRevision: prevEntry?.markedForRevision ?? false,
      inIncorrectBank: nextInIncorrectBank,
      previouslyIncorrect: wasEverIncorrect,
      attemptHistory: nextHistory,
    };

    const attempt: AttemptRecord = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      questionId: question.id,
      selectedOption,
      isCorrect,
      mode,
      timestamp,
    };

    return {
      nextProgress: { ...prevProgress, [question.id]: updatedEntry },
      attempt,
    };
  };

  const recordAttempt = useCallback(
    (questionId: string, selectedOption: number | null, mode: PracticeModeType) => {
      let computedCorrect = false;
      const timestamp = new Date().toISOString();

      setStore((prev) => {
        const question = prev.questionBank.find((q) => q.id === questionId);
        if (!question) return prev;
        const { nextProgress, attempt } = applyAttemptToProgress(
          prev.questionProgress,
          question,
          selectedOption,
          mode,
          timestamp
        );
        computedCorrect = attempt.isCorrect;

        return {
          ...prev,
          attemptHistory: [...prev.attemptHistory, attempt],
          questionProgress: nextProgress,
          preferences: {
            ...prev.preferences,
            lastSession: {
              subject: question.subject,
              unit: question.unit,
              topic: question.topic,
              mode,
              label: `${question.topic} (${question.subject})`,
              updatedAt: timestamp,
            },
          },
        };
      });

      return { isCorrect: computedCorrect };
    },
    []
  );

  const toggleBookmark = useCallback((questionId: string) => {
    setStore((prev) => {
      const exists = prev.bookmarks.includes(questionId);
      const bookmarks = exists
        ? prev.bookmarks.filter((id) => id !== questionId)
        : [...prev.bookmarks, questionId];
      return { ...prev, bookmarks };
    });
  }, []);

  const toggleMarkForRevision = useCallback((questionId: string) => {
    setStore((prev) => {
      const existing = prev.questionProgress[questionId];
      const nextEntry: QuestionProgress = existing
        ? { ...existing, markedForRevision: !existing.markedForRevision }
        : {
            questionId,
            attempts: 0,
            correctCount: 0,
            incorrectCount: 0,
            lastSelectedOption: null,
            lastIsCorrect: false,
            lastAttemptAt: '',
            markedForRevision: true,
            inIncorrectBank: false,
            previouslyIncorrect: false,
            attemptHistory: [],
          };
      return {
        ...prev,
        questionProgress: {
          ...prev.questionProgress,
          [questionId]: nextEntry,
        },
      };
    });
  }, []);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setStore((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }));
  }, []);

  const startExam = useCallback((config: MockTestConfig) => {
    const startedAt = new Date().toISOString();
    const endsAt = Date.now() + config.durationMinutes * 60 * 1000;
    setStore((prev) => ({
      ...prev,
      activeExamDraft: {
        config,
        answers: {},
        markedForReview: [],
        currentIndex: 0,
        startedAt,
        endsAt,
      },
    }));
  }, []);

  const updateExamDraft = useCallback((patch: Partial<ActiveExamDraft>) => {
    setStore((prev) => {
      if (!prev.activeExamDraft) return prev;
      return {
        ...prev,
        activeExamDraft: {
          ...prev.activeExamDraft,
          ...patch,
        },
      };
    });
  }, []);

  const submitExam = useCallback(
    (autoSubmitted = false): MockTestResult | null => {
      if (!store.activeExamDraft) return null;
      const draft = store.activeExamDraft;
      const submittedAt = new Date().toISOString();
      const result = gradeMockExam(
        draft.config,
        store.questionBank,
        draft.answers,
        draft.markedForReview,
        draft.startedAt,
        submittedAt,
        autoSubmitted
      );

      setStore((prev) => {
        if (!prev.activeExamDraft) return prev;
        let nextProgress = { ...prev.questionProgress };
        const newAttempts: AttemptRecord[] = [];
        const byId = new Map(prev.questionBank.map((q) => [q.id, q]));

        for (const qId of prev.activeExamDraft.config.questionIds) {
          const ans = prev.activeExamDraft.answers[qId];
          if (ans === null || ans === undefined) continue;
          const q = byId.get(qId);
          if (!q) continue;
          const applied = applyAttemptToProgress(
            nextProgress,
            q,
            ans,
            prev.activeExamDraft.config.mode === 'pyq-paper' ? 'pyq' : 'mock',
            submittedAt
          );
          nextProgress = applied.nextProgress;
          newAttempts.push(applied.attempt);
        }

        return {
          ...prev,
          activeExamDraft: null,
          mockResults: [result, ...prev.mockResults],
          attemptHistory: [...prev.attemptHistory, ...newAttempts],
          questionProgress: nextProgress,
        };
      });

      return result;
    },
    [store.activeExamDraft, store.questionBank]
  );

  const discardExamDraft = useCallback(() => {
    setStore((prev) => ({ ...prev, activeExamDraft: null }));
  }, []);

  const exportProgressJson = useCallback(() => {
    const payload = buildProgressExportPayload(store);
    return JSON.stringify(payload, null, 2);
  }, [store]);

  const importProgressJson = useCallback((rawJson: string) => {
    const payload = parseProgressImportPayload(rawJson);
    setStore((prev) => ({
      ...prev,
      attemptHistory: payload.attemptHistory,
      questionProgress: payload.questionProgress,
      bookmarks: payload.bookmarks,
      mockResults: payload.mockResults,
      preferences: payload.preferences,
      activeExamDraft: null,
    }));
  }, []);

  const resetProgressOnly = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      attemptHistory: [],
      questionProgress: {},
      bookmarks: [],
      mockResults: [],
      preferences: { ...DEFAULT_PREFERENCES },
      activeExamDraft: null,
    }));
  }, []);

  const clearQuestionBankAll = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      questionBank: [],
      bankClearedByUser: true,
      activeExamDraft: null,
    }));
  }, []);

  const topicStats = useMemo(
    () => computeTopicStats(store.questionBank, store.questionProgress),
    [store.questionBank, store.questionProgress]
  );

  const subjectStats = useMemo(
    () => computeSubjectStats(store.questionBank, store.questionProgress, topicStats),
    [store.questionBank, store.questionProgress, topicStats]
  );

  const summary = useMemo(
    () =>
      computeOverallSummary(
        store.questionBank,
        store.questionProgress,
        store.attemptHistory,
        store.bookmarks,
        store.mockResults,
        topicStats
      ),
    [
      store.questionBank,
      store.questionProgress,
      store.attemptHistory,
      store.bookmarks,
      store.mockResults,
      topicStats,
    ]
  );

  const value: RevizoContextValue = {
    store,
    storageError,
    topicStats,
    subjectStats,
    summary,
    appendQuestions,
    recordAttempt,
    toggleBookmark,
    toggleMarkForRevision,
    updatePreferences,
    startExam,
    updateExamDraft,
    submitExam,
    discardExamDraft,
    exportProgressJson,
    importProgressJson,
    resetProgressOnly,
    clearQuestionBankAll,
  };

  return <RevizoContext.Provider value={value}>{children}</RevizoContext.Provider>;
}

export function useRevizo(): RevizoContextValue {
  const ctx = useContext(RevizoContext);
  if (!ctx) throw new Error('useRevizo must be used within RevizoProvider');
  return ctx;
}

