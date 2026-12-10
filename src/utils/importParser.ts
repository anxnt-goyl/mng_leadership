import type {
  Difficulty,
  ParsedImportResult,
  Question,
  QuestionType,
  ValidationIssue,
} from '../types/revizo';

const VALID_DIFFICULTIES: Difficulty[] = [
  'Easy',
  'Medium',
  'Hard',
  'Super Hard',
  'Case Study',
];

function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function createQuestionFingerprint(q: {
  subject: string;
  topic: string;
  question: string;
  options: string[];
  isPYQ?: boolean;
  year?: string | number | null;
}): string {
  const parts = [
    normalizeText(q.subject),
    normalizeText(q.topic),
    normalizeText(q.question),
    ...q.options.map(normalizeText),
    q.isPYQ ? 'pyq' : 'std',
    q.year !== null && q.year !== undefined ? String(q.year).trim().toLowerCase() : '',
  ];
  return parts.join('||');
}

export function createQuestionId(fingerprint: string): string {
  let hash1 = 0x811c9dc5;
  let hash2 = 0x9e3779b9;
  for (let i = 0; i < fingerprint.length; i += 1) {
    const c = fingerprint.charCodeAt(i);
    hash1 ^= c;
    hash1 = Math.imul(hash1, 0x01000193);
    hash2 ^= c + i;
    hash2 = Math.imul(hash2, 0x85ebca6b);
  }
  const hex1 = (hash1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (hash2 >>> 0).toString(16).padStart(8, '0');
  return `q_${hex1}${hex2}`;
}

function normalizeDifficulty(raw: unknown, type: QuestionType): Difficulty | null {
  if (typeof raw !== 'string') {
    return type === 'Case Study' ? 'Case Study' : null;
  }
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === 'easy') return 'Easy';
  if (cleaned === 'medium' || cleaned === 'moderate') return 'Medium';
  if (cleaned === 'hard' || cleaned === 'difficult') return 'Hard';
  if (cleaned === 'super hard' || cleaned === 'superhard' || cleaned === 'very hard') {
    return 'Super Hard';
  }
  if (
    cleaned === 'case study' ||
    cleaned === 'case study based' ||
    cleaned === 'case-study' ||
    cleaned === 'casestudy'
  ) {
    return 'Case Study';
  }
  return null;
}

function normalizeType(raw: unknown, hasPassage: boolean): QuestionType {
  if (typeof raw === 'string') {
    const cleaned = raw.trim().toLowerCase();
    if (cleaned.includes('case')) return 'Case Study';
  }
  return hasPassage ? 'Case Study' : 'MCQ';
}

interface RawItem {
  subject?: unknown;
  unit?: unknown;
  topic?: unknown;
  type?: unknown;
  difficulty?: unknown;
  isPYQ?: unknown;
  year?: unknown;
  paperTitle?: unknown;
  questionNumber?: unknown;
  caseGroupId?: unknown;
  casePassage?: unknown;
  passage?: unknown;
  question?: unknown;
  options?: unknown;
  correctAnswer?: unknown;
  explanation?: unknown;
  questions?: unknown;
}

function expandRawItems(rawData: unknown): RawItem[] {
  let list: unknown[];
  if (Array.isArray(rawData)) {
    list = rawData;
  } else if (
    rawData &&
    typeof rawData === 'object' &&
    Array.isArray((rawData as { questions?: unknown[] }).questions)
  ) {
    list = (rawData as { questions: unknown[] }).questions;
  } else {
    throw new Error(
      'JSON must be an array of question objects or an object containing a "questions" array.'
    );
  }

  const expanded: RawItem[] = [];
  list.forEach((item, idx) => {
    if (!item || typeof item !== 'object') {
      expanded.push({ question: undefined });
      return;
    }
    const obj = item as RawItem;
    // Support Case Study bundle with shared passage and nested questions[]
    if (Array.isArray(obj.questions) && typeof obj.question !== 'string') {
      const sharedPassage =
        typeof obj.casePassage === 'string'
          ? obj.casePassage
          : typeof obj.passage === 'string'
            ? obj.passage
            : '';
      const groupId =
        typeof obj.caseGroupId === 'string' && obj.caseGroupId.trim()
          ? obj.caseGroupId.trim()
          : `case_group_${idx + 1}`;
      obj.questions.forEach((subItem) => {
        const sub = subItem && typeof subItem === 'object' ? (subItem as RawItem) : {};
        expanded.push({
          subject: sub.subject ?? obj.subject,
          unit: sub.unit ?? obj.unit,
          topic: sub.topic ?? obj.topic,
          type: sub.type ?? obj.type ?? 'Case Study',
          difficulty: sub.difficulty ?? obj.difficulty ?? 'Case Study',
          isPYQ: sub.isPYQ ?? obj.isPYQ ?? false,
          year: sub.year ?? obj.year ?? null,
          paperTitle: sub.paperTitle ?? obj.paperTitle,
          questionNumber: sub.questionNumber,
          caseGroupId: sub.caseGroupId ?? groupId,
          casePassage: sub.casePassage ?? sub.passage ?? sharedPassage,
          question: sub.question,
          options: sub.options,
          correctAnswer: sub.correctAnswer,
          explanation: sub.explanation,
        });
      });
    } else {
      expanded.push(obj);
    }
  });

  return expanded;
}

export function parseAndValidateImport(
  rawJsonText: string,
  existingBank: Question[]
): ParsedImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid JSON syntax';
    throw new Error(`Invalid JSON file: ${msg}`);
  }

  const items = expandRawItems(parsed);
  const now = new Date().toISOString();

  const existingFingerprints = new Set(
    existingBank.map((q) =>
      createQuestionFingerprint({
        subject: q.subject,
        topic: q.topic,
        question: q.question,
        options: q.options,
        isPYQ: q.isPYQ,
        year: q.year,
      })
    )
  );
  const payloadFingerprints = new Set<string>();

  const validQuestions: Question[] = [];
  const newQuestions: Question[] = [];
  const issues: ValidationIssue[] = [];
  let duplicateInPayloadCount = 0;
  let duplicateInBankCount = 0;

  items.forEach((raw, index) => {
    const errors: string[] = [];

    const subject = typeof raw.subject === 'string' ? raw.subject.trim() : '';
    const unit = typeof raw.unit === 'string' ? raw.unit.trim() : '';
    const topic = typeof raw.topic === 'string' ? raw.topic.trim() : '';
    const questionText = typeof raw.question === 'string' ? raw.question.trim() : '';
    const explanation =
      typeof raw.explanation === 'string' ? raw.explanation.trim() : '';
    const passageText =
      typeof raw.casePassage === 'string'
        ? raw.casePassage.trim()
        : typeof raw.passage === 'string'
          ? raw.passage.trim()
          : '';

    if (!subject) errors.push('Missing non-empty "subject".');
    if (!unit) errors.push('Missing non-empty "unit".');
    if (!topic) errors.push('Missing non-empty "topic".');
    if (!questionText) errors.push('Missing non-empty "question" statement.');

    const type = normalizeType(raw.type, Boolean(passageText));
    const difficulty = normalizeDifficulty(raw.difficulty, type);
    if (!difficulty || !VALID_DIFFICULTIES.includes(difficulty)) {
      errors.push(
        `Invalid "difficulty" (${String(raw.difficulty)}). Expected one of: ${VALID_DIFFICULTIES.join(', ')}.`
      );
    }

    let cleanOptions: string[] = [];
    if (!Array.isArray(raw.options)) {
      errors.push('"options" must be an array of exactly 4 strings.');
    } else {
      cleanOptions = raw.options.map((opt) => (typeof opt === 'string' ? opt.trim() : ''));
      if (cleanOptions.length !== 4) {
        errors.push(`"options" must contain exactly 4 items (found ${cleanOptions.length}).`);
      } else if (cleanOptions.some((o) => o.length === 0)) {
        errors.push('All 4 options must be non-empty strings.');
      }
    }

    if (
      typeof raw.correctAnswer !== 'number' ||
      !Number.isInteger(raw.correctAnswer) ||
      raw.correctAnswer < 0 ||
      raw.correctAnswer > 3
    ) {
      errors.push(
        `"correctAnswer" must be an integer 0, 1, 2, or 3 (received ${JSON.stringify(raw.correctAnswer)}).`
      );
    }

    if (typeof raw.isPYQ !== 'boolean') {
      errors.push('"isPYQ" must be a boolean (true or false).');
    }

    let normalizedYear: string | number | null = null;
    if (raw.year !== undefined && raw.year !== null && raw.year !== '') {
      if (typeof raw.year === 'number' || typeof raw.year === 'string') {
        normalizedYear = typeof raw.year === 'string' ? raw.year.trim() : raw.year;
      } else {
        errors.push('"year" must be null, a number, or a string.');
      }
    }

    if (raw.isPYQ === true && (normalizedYear === null || normalizedYear === '')) {
      errors.push('PYQ questions ("isPYQ": true) must specify a "year" (e.g. "2025-26").');
    }

    if (errors.length > 0) {
      issues.push({
        index: index + 1,
        label: questionText ? questionText.slice(0, 70) : `Item #${index + 1}`,
        errors,
      });
      return;
    }

    const optionsTuple = cleanOptions as [string, string, string, string];
    const fingerprint = createQuestionFingerprint({
      subject,
      topic,
      question: questionText,
      options: optionsTuple,
      isPYQ: Boolean(raw.isPYQ),
      year: normalizedYear,
    });

    const q: Question = {
      id: createQuestionId(fingerprint),
      subject,
      unit,
      topic,
      type,
      difficulty: difficulty!,
      isPYQ: Boolean(raw.isPYQ),
      year: normalizedYear,
      paperTitle:
        typeof raw.paperTitle === 'string' && raw.paperTitle.trim()
          ? raw.paperTitle.trim()
          : undefined,
      questionNumber:
        typeof raw.questionNumber === 'number' && Number.isFinite(raw.questionNumber)
          ? raw.questionNumber
          : undefined,
      caseGroupId:
        typeof raw.caseGroupId === 'string' && raw.caseGroupId.trim()
          ? raw.caseGroupId.trim()
          : undefined,
      casePassage: passageText || undefined,
      question: questionText,
      options: optionsTuple,
      correctAnswer: raw.correctAnswer as 0 | 1 | 2 | 3,
      explanation: explanation || 'No explanation provided.',
      importedAt: now,
    };

    validQuestions.push(q);

    if (payloadFingerprints.has(fingerprint)) {
      duplicateInPayloadCount += 1;
      return;
    }
    payloadFingerprints.add(fingerprint);

    if (existingFingerprints.has(fingerprint)) {
      duplicateInBankCount += 1;
      return;
    }

    newQuestions.push(q);
  });

  return {
    totalDetected: items.length,
    validQuestions,
    issues,
    duplicateInPayloadCount,
    duplicateInBankCount,
    newQuestions,
  };
}

export const SAMPLE_TEMPLATE_JSON = [
  {
    subject: 'Leadership & Organizational Behavior',
    unit: 'Unit I: Foundations & Individual Behavior',
    topic: 'Perception',
    type: 'MCQ',
    difficulty: 'Easy',
    isPYQ: false,
    year: null,
    question: 'Perception can best be described as:',
    options: [
      'A biological process of sensing stimuli',
      'The process by which individuals organize and interpret their sensory impressions to give meaning to their environment',
      'A mechanical reaction to external signals',
      'A process of memorizing external stimuli',
    ],
    correctAnswer: 1,
    explanation:
      'In Organizational Behavior (Robbins), perception is the process by which individuals organize and interpret sensory impressions to give meaning to their environment.',
  },
  {
    subject: 'Leadership & Organizational Behavior',
    unit: 'Unit II: Leadership & Power',
    topic: 'Power & Influence',
    type: 'MCQ',
    difficulty: 'Medium',
    isPYQ: true,
    year: '2025-26',
    paperTitle: 'End-Term Examination 2025-26 (Odd Sem)',
    question:
      'An employee in a technical team gains influence because of specialized knowledge that others depend on. This represents:',
    options: [
      'Legitimate power',
      'Expert power',
      'Referent power',
      'Information power',
    ],
    correctAnswer: 1,
    explanation:
      'Expert power is personal power derived from specialized skills, expertise, or knowledge valued by others.',
  },
  {
    subject: 'Leadership & Organizational Behavior',
    unit: 'Unit I: Foundations & Individual Behavior',
    topic: 'Motivation',
    type: 'Case Study',
    difficulty: 'Case Study',
    isPYQ: false,
    year: null,
    passage:
      'Case Passage: A software division offers competitive salaries, modern offices, and strict job security, yet turnover among mid-level engineers remains high because tasks feel repetitive and achievements go unrecognized.',
    questions: [
      {
        question:
          'According to Herzberg’s Two-Factor Theory, why does high pay fail to create strong job satisfaction here?',
        options: [
          'Salary is a motivator that disappears quickly',
          'Salary and security are hygiene factors that prevent dissatisfaction but do not motivate on their own',
          'Engineers never value extrinsic rewards',
          'Job security reduces performance expectations',
        ],
        correctAnswer: 1,
        explanation:
          'Herzberg classifies salary, working conditions, and job security as hygiene factors; motivators such as recognition and meaningful work drive satisfaction.',
      },
      {
        question:
          'Which intervention directly targets Herzberg’s motivators in this scenario?',
        options: [
          'Adding another cafeteria benefit',
          'Extending working hours without autonomy',
          'Providing ownership of challenging modules and formal recognition',
          'Increasing supervisory surveillance',
        ],
        correctAnswer: 2,
        explanation:
          'Responsibility, achievement, growth, and recognition are core motivator factors.',
      },
    ],
  },
];

