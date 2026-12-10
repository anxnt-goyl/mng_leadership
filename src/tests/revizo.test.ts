import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildProgressExportPayload,
  createEmptyStore,
  parseProgressImportPayload,
} from '../storage/revizoStorage';
import {
  computeDifficultyPerformance,
  computeOverallSummary,
  computeSubjectStats,
  computeTopicRecommendations,
  computeTopicStats,
  gradeMockExam,
  groupPyqPapers,
} from '../utils/analytics';
import { parseAndValidateImport, SAMPLE_TEMPLATE_JSON } from '../utils/importParser';

describe('REVIZO Import Parser & Validation', () => {
  it('validates the built-in sample template including Case Study grouped passage', () => {
    const res = parseAndValidateImport(JSON.stringify(SAMPLE_TEMPLATE_JSON), []);
    expect(res.issues).toHaveLength(0);
    expect(res.totalDetected).toBe(4);
    expect(res.validQuestions).toHaveLength(4);
    expect(res.newQuestions).toHaveLength(4);

    const caseQuestions = res.newQuestions.filter((q) => q.type === 'Case Study');
    expect(caseQuestions).toHaveLength(2);
    expect(caseQuestions[0].casePassage).toContain('software division');
    expect(caseQuestions[0].caseGroupId).toBe(caseQuestions[1].caseGroupId);
  });

  it('rejects invalid options count, out-of-range correctAnswer, and PYQ missing year', () => {
    const badPayload = JSON.stringify([
      {
        subject: 'OB',
        unit: 'Unit 1',
        topic: 'Perception',
        type: 'MCQ',
        difficulty: 'Easy',
        isPYQ: true,
        year: null,
        question: 'Bad question',
        options: ['A', 'B', 'C'],
        correctAnswer: 5,
        explanation: 'Test',
      },
    ]);

    const res = parseAndValidateImport(badPayload, []);
    expect(res.validQuestions).toHaveLength(0);
    expect(res.issues).toHaveLength(1);
    expect(res.issues[0].errors.length).toBeGreaterThanOrEqual(3);
  });

  it('prevents duplicate imports across payloads and existing bank', () => {
    const first = parseAndValidateImport(JSON.stringify(SAMPLE_TEMPLATE_JSON), []);
    const second = parseAndValidateImport(
      JSON.stringify(SAMPLE_TEMPLATE_JSON),
      first.newQuestions
    );
    expect(second.duplicateInBankCount).toBe(4);
    expect(second.newQuestions).toHaveLength(0);
  });

  it('validates all 706 questions across MBAM 0001 and MBAM 0002 in public/revizo-default-bank.json with zero errors', () => {
    const bankPath = path.resolve(process.cwd(), 'public', 'revizo-default-bank.json');
    const raw = fs.readFileSync(bankPath, 'utf8');
    const res = parseAndValidateImport(raw, []);
    expect(res.issues).toHaveLength(0);
    expect(res.totalDetected).toBe(706);
    expect(res.validQuestions).toHaveLength(706);

    const subjects = Array.from(new Set(res.validQuestions.map((q) => q.subject))).sort();
    expect(subjects).toEqual([
      'Basic Course in Entrepreneurship',
      'Leadership & Organizational Behavior',
    ]);

    const pyqs = res.validQuestions.filter((q) => q.isPYQ);
    expect(pyqs).toHaveLength(301);
    const papers = groupPyqPapers(res.validQuestions);
    expect(papers).toHaveLength(5);
  });
});

describe('REVIZO Analytics & Exam Grading', () => {
  it('computes topic, subject, overall summary, difficulty, and exam grading accurately', () => {
    const parsed = parseAndValidateImport(JSON.stringify(SAMPLE_TEMPLATE_JSON), []);
    const bank = parsed.newQuestions;
    const progress = {
      [bank[0].id]: {
        questionId: bank[0].id,
        attempts: 1,
        correctCount: 1,
        incorrectCount: 0,
        lastSelectedOption: bank[0].correctAnswer,
        lastIsCorrect: true,
        lastAttemptAt: '2026-12-10T10:00:00.000Z',
        markedForRevision: false,
        inIncorrectBank: false,
        previouslyIncorrect: false,
        attemptHistory: [],
      },
      [bank[1].id]: {
        questionId: bank[1].id,
        attempts: 1,
        correctCount: 0,
        incorrectCount: 1,
        lastSelectedOption: 0,
        lastIsCorrect: false,
        lastAttemptAt: '2026-12-10T10:01:00.000Z',
        markedForRevision: true,
        inIncorrectBank: true,
        previouslyIncorrect: true,
        attemptHistory: [],
      },
    };
    const attempts = [
      {
        id: 'a1',
        questionId: bank[0].id,
        selectedOption: bank[0].correctAnswer,
        isCorrect: true,
        mode: 'practice' as const,
        timestamp: '2026-12-10T10:00:00.000Z',
      },
      {
        id: 'a2',
        questionId: bank[1].id,
        selectedOption: 0,
        isCorrect: false,
        mode: 'pyq' as const,
        timestamp: '2026-12-10T10:01:00.000Z',
      },
    ];

    const topics = computeTopicStats(bank, progress);
    const subjects = computeSubjectStats(bank, progress, topics);
    const summary = computeOverallSummary(bank, progress, attempts, [bank[0].id], [], topics);
    const diffPerf = computeDifficultyPerformance(bank, progress);
    const recs = computeTopicRecommendations(topics);

    expect(summary.totalQuestions).toBe(4);
    expect(summary.attemptedQuestions).toBe(2);
    expect(summary.accuracy).toBe(50);
    expect(summary.incorrectBankCount).toBe(1);
    expect(subjects[0].totalTopics).toBe(3);
    expect(diffPerf.find((d) => d.difficulty === 'Easy')?.accuracy).toBe(100);
    expect(recs.weakTopics.some((t) => t.topic === 'Power & Influence')).toBe(true);

    const graded = gradeMockExam(
      {
        id: 'm1',
        title: 'Test Mock',
        mode: 'custom',
        questionIds: bank.map((q) => q.id),
        durationMinutes: 10,
        topicsIncluded: ['Perception'],
        difficultyMix: {},
        createdAt: '2026-12-10T10:00:00.000Z',
      },
      bank,
      {
        [bank[0].id]: bank[0].correctAnswer,
        [bank[1].id]: 0,
      },
      [bank[1].id],
      '2026-12-10T10:00:00.000Z',
      '2026-12-10T10:02:00.000Z',
      false
    );

    expect(graded.correctCount).toBe(1);
    expect(graded.incorrectCount).toBe(1);
    expect(graded.unattemptedCount).toBe(2);
    expect(graded.accuracy).toBe(50);
    expect(graded.timeTakenSeconds).toBe(120);
  });

  it('exports and restores progress payload cleanly', () => {
    const store = createEmptyStore();
    store.bookmarks = ['q_1', 'q_2'];
    const json = JSON.stringify(buildProgressExportPayload(store));
    const restored = parseProgressImportPayload(json);
    expect(restored.bookmarks).toEqual(['q_1', 'q_2']);
  });
});
