import defaultMbamRaw from '../data/mbam0002Bank.json';
import type {
  ProgressExportPayload,
  Question,
  RevizoStore,
  UserPreferences,
} from '../types/revizo';
import { parseAndValidateImport } from '../utils/importParser';

export const REVIZO_STORAGE_KEY = 'revizo_platform_store_v1';
export const REVIZO_STORAGE_VERSION = 2;

export const DEFAULT_PREFERENCES: UserPreferences = {
  instantFeedback: true,
  shuffleQuestions: false,
  defaultPracticeCount: 15,
  focusMode: false,
};

let cachedDefaultBank: Question[] | null = null;

export function getDefaultQuestionBank(): Question[] {
  if (!cachedDefaultBank) {
    const parsed = parseAndValidateImport(JSON.stringify(defaultMbamRaw), []);
    cachedDefaultBank = parsed.newQuestions;
  }
  return cachedDefaultBank;
}

export function createEmptyStore(includeDefaultBank = true): RevizoStore {
  return {
    version: REVIZO_STORAGE_VERSION,
    questionBank: includeDefaultBank ? [...getDefaultQuestionBank()] : [],
    bankClearedByUser: !includeDefaultBank,
    attemptHistory: [],
    questionProgress: {},
    bookmarks: [],
    mockResults: [],
    preferences: { ...DEFAULT_PREFERENCES },
    activeExamDraft: null,
  };
}

export function loadStore(): RevizoStore {
  try {
    const raw = localStorage.getItem(REVIZO_STORAGE_KEY);
    if (!raw) return createEmptyStore(true);
    const parsed = JSON.parse(raw) as Partial<RevizoStore>;
    if (!parsed || typeof parsed !== 'object') return createEmptyStore(true);

    const savedBank = Array.isArray(parsed.questionBank) ? parsed.questionBank : [];
    const bankClearedByUser = Boolean(parsed.bankClearedByUser);

    // Ensure the default MBAM 0002 question bank stays pre-loaded unless explicitly cleared by the user
    const questionBank =
      savedBank.length > 0
        ? savedBank
        : bankClearedByUser
          ? []
          : [...getDefaultQuestionBank()];

    return {
      version: REVIZO_STORAGE_VERSION,
      questionBank,
      bankClearedByUser,
      attemptHistory: Array.isArray(parsed.attemptHistory) ? parsed.attemptHistory : [],
      questionProgress:
        parsed.questionProgress && typeof parsed.questionProgress === 'object'
          ? parsed.questionProgress
          : {},
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      mockResults: Array.isArray(parsed.mockResults) ? parsed.mockResults : [],
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...(parsed.preferences ?? {}),
      },
      activeExamDraft: parsed.activeExamDraft ?? null,
    };
  } catch {
    return createEmptyStore(true);
  }
}

export function saveStore(store: RevizoStore): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(REVIZO_STORAGE_KEY, JSON.stringify(store));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to persist data to LocalStorage.';
    return { ok: false, error: message };
  }
}

export function buildProgressExportPayload(store: RevizoStore): ProgressExportPayload {
  return {
    schema: 'revizo-progress-backup',
    version: REVIZO_STORAGE_VERSION,
    exportedAt: new Date().toISOString(),
    attemptHistory: store.attemptHistory,
    questionProgress: store.questionProgress,
    bookmarks: store.bookmarks,
    mockResults: store.mockResults,
    preferences: store.preferences,
  };
}

export function parseProgressImportPayload(rawJson: string): ProgressExportPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON file for progress import.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Progress backup must be a valid JSON object.');
  }

  const obj = parsed as Partial<ProgressExportPayload>;
  if (obj.schema !== 'revizo-progress-backup') {
    throw new Error(
      'Unrecognized backup file. Expected a REVIZO progress export ("revizo-progress-backup").'
    );
  }

  return {
    schema: 'revizo-progress-backup',
    version: typeof obj.version === 'number' ? obj.version : REVIZO_STORAGE_VERSION,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    attemptHistory: Array.isArray(obj.attemptHistory) ? obj.attemptHistory : [],
    questionProgress:
      obj.questionProgress && typeof obj.questionProgress === 'object'
        ? obj.questionProgress
        : {},
    bookmarks: Array.isArray(obj.bookmarks) ? obj.bookmarks : [],
    mockResults: Array.isArray(obj.mockResults) ? obj.mockResults : [],
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...(obj.preferences ?? {}),
    },
  };
}
