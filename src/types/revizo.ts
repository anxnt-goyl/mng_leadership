export type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Super Hard' | 'Case Study';

export type QuestionType = 'MCQ' | 'Case Study';

export interface Question {
  id: string;
  subject: string;
  unit: string;
  topic: string;
  type: QuestionType;
  difficulty: Difficulty;
  isPYQ: boolean;
  year: string | number | null;
  paperTitle?: string;
  questionNumber?: number;
  caseGroupId?: string;
  casePassage?: string;
  question: string;
  options: [string, string, string, string];
  correctAnswer: 0 | 1 | 2 | 3;
  explanation: string;
  importedAt: string;
}

export type PracticeModeType = 'practice' | 'pyq' | 'mock' | 'bookmarks' | 'incorrect';

export interface AttemptRecord {
  id: string;
  questionId: string;
  selectedOption: number | null;
  isCorrect: boolean;
  mode: PracticeModeType;
  timestamp: string;
}

export interface QuestionAttemptEntry {
  selectedOption: number | null;
  isCorrect: boolean;
  timestamp: string;
  mode: PracticeModeType;
}

export interface QuestionProgress {
  questionId: string;
  attempts: number;
  correctCount: number;
  incorrectCount: number;
  lastSelectedOption: number | null;
  lastIsCorrect: boolean;
  lastAttemptAt: string;
  markedForRevision: boolean;
  inIncorrectBank: boolean;
  previouslyIncorrect: boolean;
  attemptHistory: QuestionAttemptEntry[];
}

export type MockTestMode = 'full-length' | 'topic' | 'unit' | 'custom' | 'pyq-paper';

export interface MockTestConfig {
  id: string;
  title: string;
  mode: MockTestMode;
  questionIds: string[];
  durationMinutes: number;
  topicsIncluded: string[];
  difficultyMix: Partial<Record<Difficulty, number>>;
  createdAt: string;
}

export interface MockTestResult {
  id: string;
  title: string;
  mode: MockTestMode;
  questionIds: string[];
  durationMinutes: number;
  startedAt: string;
  submittedAt: string;
  timeTakenSeconds: number;
  answers: Record<string, number | null>;
  markedForReview: string[];
  score: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  accuracy: number;
  autoSubmitted: boolean;
}

export interface ActiveExamDraft {
  config: MockTestConfig;
  answers: Record<string, number | null>;
  markedForReview: string[];
  currentIndex: number;
  startedAt: string;
  endsAt: number;
}

export interface UserPreferences {
  instantFeedback: boolean;
  shuffleQuestions: boolean;
  defaultPracticeCount: number;
  focusMode: boolean;
  lastSession?: {
    subject?: string;
    unit?: string;
    topic?: string;
    mode: string;
    label: string;
    updatedAt: string;
  };
}

export interface RevizoStore {
  version: number;
  questionBank: Question[];
  bankClearedByUser?: boolean;
  attemptHistory: AttemptRecord[];
  questionProgress: Record<string, QuestionProgress>;
  bookmarks: string[];
  mockResults: MockTestResult[];
  preferences: UserPreferences;
  activeExamDraft: ActiveExamDraft | null;
}

export interface ProgressExportPayload {
  schema: 'revizo-progress-backup';
  version: number;
  exportedAt: string;
  attemptHistory: AttemptRecord[];
  questionProgress: Record<string, QuestionProgress>;
  bookmarks: string[];
  mockResults: MockTestResult[];
  preferences: UserPreferences;
}

export interface ValidationIssue {
  index: number;
  label: string;
  errors: string[];
}

export interface ParsedImportResult {
  totalDetected: number;
  validQuestions: Question[];
  issues: ValidationIssue[];
  duplicateInPayloadCount: number;
  duplicateInBankCount: number;
  newQuestions: Question[];
}

export interface TopicStats {
  subject: string;
  unit: string;
  topic: string;
  totalQuestions: number;
  attemptedQuestions: number;
  correctAttempts: number;
  totalAttempts: number;
  accuracy: number;
  completionPercent: number;
  status: 'Not Started' | 'In Progress' | 'Completed';
  countsByDifficulty: Record<Difficulty, number>;
  pyqCount: number;
  markedForRevisionCount: number;
}

export interface SubjectStats {
  subject: string;
  totalUnits: number;
  totalTopics: number;
  completedTopics: number;
  totalQuestions: number;
  attemptedQuestions: number;
  accuracy: number;
  completionPercent: number;
  status: 'Not Started' | 'In Progress' | 'Completed';
}

