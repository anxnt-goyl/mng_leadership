// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { REVIZO_STORAGE_KEY } from '../storage/revizoStorage';
import { SAMPLE_TEMPLATE_JSON } from '../utils/importParser';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function clickByText(container: HTMLElement, selector: string, textMatch: string | RegExp) {
  const els = Array.from(container.querySelectorAll<HTMLElement>(selector));
  const found = els.find((el) => {
    const txt = (el.textContent ?? '').trim();
    return typeof textMatch === 'string' ? txt.includes(textMatch) : textMatch.test(txt);
  });
  if (!found) {
    throw new Error(`Could not find "${selector}" matching ${String(textMatch)}`);
  }
  act(() => {
    found.click();
  });
  return found;
}

function setTextareaValue(textarea: HTMLTextAreaElement, value: string) {
  const nativeSetter = Object.getOwnPropertyDescriptor(
    HTMLTextAreaElement.prototype,
    'value'
  )?.set;
  act(() => {
    nativeSetter?.call(textarea, value);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    textarea.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

describe('REVIZO Full Application Integration Tests', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    localStorage.clear();
    window.history.pushState({}, '', '/');
    window.location.hash = '#/';
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.useRealTimers();
  });

  it('loads default MBAM 0001 + MBAM 0002 question banks with 5 year-wise PYQ tests and navigates cleanly across all 10 routes', () => {
    act(() => {
      root.render(<App />);
    });
    expect(container.textContent).toContain('Welcome back to REVIZO');
    expect(container.textContent).toContain('301 verified PYQs grouped by year');

    const routes = [
      ['Subjects', 'Basic Course in Entrepreneurship'],
      ['Topic Revision', 'Topics & Difficulty Explorer'],
      ['MCQ Practice', 'MCQ Practice Engine'],
      ['Previous Years', 'Previous Year Questions'],
      ['Mock Tests', 'Mock Tests'],
      ['Bookmarks', 'Bookmarked Questions'],
      ['Incorrect', 'Incorrect Questions'],
      ['Analytics', 'Performance Analytics'],
      ['Import & Data', 'Import Questions & Backup'],
      ['Dashboard', 'Welcome back to REVIZO'],
    ];

    for (const [linkText, heading] of routes) {
      clickByText(container, 'aside nav a', linkText);
      expect(container.textContent).toContain(heading);
      expect(container.textContent).toContain('Made with ❤️ by Anant.');
    }

    // Verify 5 separate year-wise PYQ tests on Previous Years page (3 MBAM 0002 + 2 MBAM 0001)
    clickByText(container, 'aside nav a', 'Previous Years');
    expect(container.textContent).toContain('Complete PYQ Papers (5)');
    expect(container.textContent).toContain('MBAM 0001 End-Term Examination (2024-25)');
    expect(container.textContent).toContain('MBAM 0001 End-Term Examination (2025-26)');
  });

  it('clears bank, imports custom JSON, prevents duplicates, runs Practice with hidden answers until submit, updates Bookmarks & Incorrect, and persists across refresh', () => {
    act(() => {
      root.render(<App />);
    });

    // Clear default bank first so we can test empty state + isolated custom JSON import
    clickByText(container, 'aside nav a', 'Import & Data');
    clickByText(container, 'button', 'Clear Question Bank');
    clickByText(container, '[role="dialog"] button', 'Clear Question Bank');
    clickByText(container, 'aside nav a', 'Dashboard');
    expect(container.textContent).toContain('Your question bank is empty.');

    // 1. Go to Import page and paste SAMPLE_TEMPLATE_JSON (4 questions)
    clickByText(container, 'aside nav a', 'Import & Data');
    const textarea = container.querySelector('textarea')!;
    setTextareaValue(textarea, JSON.stringify(SAMPLE_TEMPLATE_JSON));
    clickByText(container, 'button', 'Validate & Preview Questions');

    expect(container.textContent).toContain('Import 4 New Questions');
    clickByText(container, 'button', 'Import 4 New Questions');
    expect(container.textContent).toContain('Imported 4 new questions into REVIZO');

    // Verify duplicate prevention
    const textareaAfter = container.querySelector('textarea')!;
    setTextareaValue(textareaAfter, JSON.stringify(SAMPLE_TEMPLATE_JSON));
    clickByText(container, 'button', 'Validate & Preview Questions');
    expect(container.textContent).toContain('Import 0 New Questions');

    // 2. Navigate to Practice Engine
    clickByText(container, 'aside nav a', 'MCQ Practice');
    expect(container.textContent).toContain('Perception can best be described as:');
    // Explanation MUST NOT be revealed before submit
    expect(container.textContent).not.toContain('In Organizational Behavior (Robbins), perception');

    // Intentionally select WRONG option A (index 0) and submit
    clickByText(container, 'button.rv-option', 'A biological process of sensing stimuli');
    clickByText(container, 'button', 'Submit Answer');

    // Now explanation MUST appear and Incorrect state shown
    expect(container.textContent).toContain('Incorrect — Correct option is B');
    expect(container.textContent).toContain('In Organizational Behavior (Robbins), perception');

    // Bookmark the question
    clickByText(container, 'button', 'Bookmark');
    expect(container.textContent).toContain('Bookmarked');

    // 3. Check Bookmarks page
    clickByText(container, 'aside nav a', 'Bookmarks');
    expect(container.textContent).toContain('Perception can best be described as:');

    // 4. Check Incorrect Questions page & verify clearing rule on correct reattempt
    clickByText(container, 'aside nav a', 'Incorrect');
    expect(container.textContent).toContain('Needs Review (1)');
    expect(container.textContent).toContain('Perception can best be described as:');

    // Reattempt correctly (Option B)
    clickByText(
      container,
      'button',
      'The process by which individuals organize and interpret'
    );
    clickByText(container, 'button', 'Submit Reattempt');
    expect(container.textContent).toContain('Cleared! Moved to Improved & Cleared.');

    // Switch to Improved & Cleared tab
    clickByText(container, 'button', 'Improved & Cleared (1)');
    expect(container.textContent).toContain('Perception can best be described as:');

    // 5. Check PYQ filtering (/pyq)
    clickByText(container, 'aside nav a', 'Previous Years');
    expect(container.textContent).toContain('End-Term Examination 2025-26 (Odd Sem)');
    expect(container.textContent).toContain('PYQ · 2025-26');

    // 6. Simulate browser refresh (unmount & remount) and verify LocalStorage persistence
    const savedRaw = localStorage.getItem(REVIZO_STORAGE_KEY);
    expect(savedRaw).toBeTruthy();

    act(() => {
      root.unmount();
    });
    root = createRoot(container);
    window.location.hash = '#/';
    act(() => {
      root.render(<App />);
    });

    expect(container.textContent).toContain('4'); // Bank count persisted
    expect(container.textContent).toContain('Bookmarks: 1');
  });

  it('runs Mock Test in Exam Mode with timer auto-submit and resets progress without erasing question bank', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-10T10:00:00.000Z'));

    act(() => {
      root.render(<App />);
    });

    // Configure Mock Test (1 minute duration) using pre-loaded bank
    clickByText(container, 'aside nav a', 'Mock Tests');
    expect(container.textContent).toContain('Separate Test for Each Previous Year Paper');
    const numberInputs = Array.from(container.querySelectorAll<HTMLInputElement>('input[type="number"]'));
    const durationInput = numberInputs[1];
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    act(() => {
      setter?.call(durationInput, '1');
      durationInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    clickByText(container, 'button', 'Review Test & Continue');
    expect(container.textContent).toContain('Pre-Exam Confirmation');
    clickByText(container, 'button', 'Start Exam Now');

    // Now in Exam Mode
    expect(container.textContent).toContain('Exam Mode · Answers Locked on Submit');
    expect(container.textContent).toContain('01:00');
    // Answer and explanation must remain hidden during exam
    expect(container.textContent).not.toContain('Explanation:');

    // Select an option & mark for review
    const firstOption = container.querySelector<HTMLButtonElement>('button.rv-option')!;
    act(() => {
      firstOption.click();
    });
    clickByText(container, 'button', 'Mark for Review');

    // Advance timer past 60 seconds -> automatic submission!
    act(() => {
      vi.advanceTimersByTime(61000);
    });

    expect(container.textContent).toContain('Auto-Submitted on Timer Expiry');
    expect(container.textContent).toContain('Question-wise Analysis');

    // Return to Mock Tests and verify Analytics populated
    clickByText(container, 'button', 'Back to Mock Tests');
    expect(container.textContent).toContain('Completed Mock Tests (1)');

    clickByText(container, 'aside nav a', 'Analytics');
    expect(container.textContent).toContain('Overall Accuracy');

    // Reset student progress on Import page & confirm question bank remains intact
    clickByText(container, 'aside nav a', 'Import & Data');
    clickByText(container, 'button', 'Reset Student Progress');
    clickByText(container, 'button', 'Reset Progress');
    expect(container.textContent).toContain(
      'Student progress reset. Your imported question bank remains intact.'
    );
    expect(container.textContent).toContain('Questions Stored Locally');
  });
});

