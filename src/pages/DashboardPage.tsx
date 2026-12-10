import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileUp,
  History,
  Play,
  Target,
  XCircle,
} from 'lucide-react';
import { Corners } from '../components/Corners';
import { EmptyState } from '../components/EmptyState';
import { useRevizo } from '../context/RevizoContext';

export function DashboardPage() {
  const { store, summary, topicStats, subjectStats } = useRevizo();
  const navigate = useNavigate();

  const questionMap = useMemo(
    () => new Map(store.questionBank.map((q) => [q.id, q])),
    [store.questionBank]
  );

  // Determine the best target for "Continue Revision"
  const continueTarget = useMemo(() => {
    const last = store.preferences.lastSession;
    if (last?.topic && topicStats.some((t) => t.topic === last.topic)) {
      return {
        label: `Resume ${last.topic}`,
        to: `/practice?subject=${encodeURIComponent(last.subject ?? '')}&topic=${encodeURIComponent(last.topic)}`,
      };
    }
    const inProgress = topicStats.find((t) => t.status === 'In Progress');
    if (inProgress) {
      return {
        label: `Continue ${inProgress.topic}`,
        to: `/practice?subject=${encodeURIComponent(inProgress.subject)}&topic=${encodeURIComponent(inProgress.topic)}`,
      };
    }
    const nextPending = topicStats.find((t) => t.status === 'Not Started');
    if (nextPending) {
      return {
        label: `Start ${nextPending.topic}`,
        to: `/practice?subject=${encodeURIComponent(nextPending.subject)}&topic=${encodeURIComponent(nextPending.topic)}`,
      };
    }
    if (store.questionBank.length > 0) {
      return { label: 'Practice All Questions', to: '/practice' };
    }
    return { label: 'Import Question Bank', to: '/import' };
  }, [store.preferences.lastSession, store.questionBank.length, topicStats]);

  const continueLearningTopics = useMemo(() => {
    const active = topicStats.filter((t) => t.status === 'In Progress');
    const pending = topicStats.filter((t) => t.status === 'Not Started');
    return [...active, ...pending].slice(0, 4);
  }, [topicStats]);

  const recentActivity = useMemo(() => {
    return [...store.attemptHistory]
      .slice(-8)
      .reverse()
      .map((att) => ({
        ...att,
        question: questionMap.get(att.questionId),
      }));
  }, [store.attemptHistory, questionMap]);

  return (
    <div className="space-y-8">
      {/* HERO / READINESS SCOPE (VisionX Blueprint Inspired) */}
      <section className="rv-blueprint rv-panel rv-panel--shadow-ink p-5 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8 items-center">
          <div className="xl:col-span-7 space-y-4">
            <span className="rv-eyebrow">Active Revision Workspace</span>
            <h1 className="text-[28px] sm:text-5xl font-extrabold text-[var(--ink)] leading-[1.06]">
              Welcome back to <span className="text-[var(--blue)]">REVIZO</span>.
              <br />
              <span className="rv-mark inline-block mt-1.5 text-xl sm:text-3xl">
                Focused Exam Preparation
              </span>
            </h1>
            <p className="text-sm sm:text-base text-[var(--mute)] max-w-xl">
              Master your syllabus topic by topic, drill previous-year papers under timed exam
              conditions, and close weak areas using real attempt data.
            </p>

            {/* Clear Revision Progress Indicator */}
            <div className="pt-2 max-w-lg">
              <div className="flex items-center justify-between font-mono text-xs font-semibold mb-1.5">
                <span className="text-[var(--ink)] uppercase tracking-wider">
                  Overall Preparation Progress
                </span>
                <span className="text-[var(--blue)]">
                  {summary.attemptedQuestions} / {summary.totalQuestions} questions (
                  {summary.completionPercent}%)
                </span>
              </div>
              <div className="h-3.5 w-full rounded-full bg-white border-2 border-[var(--ink)] overflow-hidden">
                <div
                  className="h-full bg-[var(--blue)] transition-all duration-300"
                  style={{ width: `${summary.completionPercent}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 font-mono text-xs text-[var(--mute)]">
                <span>
                  Topics Completed:{' '}
                  <strong className="text-[var(--ok)]">{summary.topicsCompleted}</strong>
                </span>
                <span>
                  Pending Topics:{' '}
                  <strong className="text-[var(--ink)]">
                    {summary.topicsInProgress + summary.topicsPending}
                  </strong>
                </span>
                <span>
                  Subjects:{' '}
                  <strong className="text-[var(--ink)]">{subjectStats.length}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate(continueTarget.to)}
                className="rv-btn rv-btn--blue w-full sm:w-auto"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Continue Revision</span>
              </button>
              <Link to="/import" className="rv-btn rv-btn--ghost w-full sm:w-auto">
                <FileUp className="w-4 h-4" />
                <span>Import Questions</span>
              </Link>
            </div>
          </div>

          {/* VisionX Viewfinder Scope Card */}
          <aside
            className="xl:col-span-5 relative rv-panel rv-panel--shadow-blue p-6 sm:p-7"
            aria-label="Preparation statistics"
          >
            <Corners />
            <div className="flex items-center justify-between font-mono text-xs font-semibold text-[var(--mute)] mb-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--orange)] inline-block" />
                LIVE METRICS
              </span>
              <span>{summary.topicsCompleted}/{summary.totalTopics} TOPICS DONE</span>
            </div>

            <dl className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[var(--tint)] border border-[var(--line)]">
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--mute)]">
                  Questions Bank
                </dt>
                <dd className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--blue)] mt-1">
                  {summary.totalQuestions}
                </dd>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--tint)] border border-[var(--line)]">
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--mute)]">
                  Attempted
                </dt>
                <dd className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--ink)] mt-1">
                  {summary.attemptedQuestions}
                </dd>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--ok-bg)] border border-[var(--ok)]/40">
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ok)]">
                  Correct Answers
                </dt>
                <dd className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--ok)] mt-1">
                  {summary.totalCorrectAttempts}
                </dd>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--orange-soft)] border border-[var(--orange)]/50">
                <dt className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
                  Accuracy
                </dt>
                <dd className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--ink)] mt-1">
                  {summary.accuracy}%
                </dd>
              </div>
            </dl>

            <div className="mt-4 pt-3 border-t border-[var(--line)] flex items-center justify-between font-mono text-xs text-[var(--mute)]">
              <span>Bookmarks: {summary.bookmarksCount}</span>
              <span>Incorrect Bank: {summary.incorrectBankCount}</span>
            </div>
          </aside>
        </div>
      </section>

      {/* Empty Question Bank Callout */}
      {store.questionBank.length === 0 ? (
        <EmptyState
          eyebrow="Step 01 // Question Bank Required"
          title="Your question bank is empty."
          description="REVIZO never fills your workspace with random or fake questions. Upload your own JSON question bank or load your attached MBAM 0002 question sets on the Import page to start revising."
          actionLabel="Open Question Importer"
          actionTo="/import"
          icon={<FileUp className="w-5 h-5" />}
        />
      ) : (
        <>
          {/* Quick Access Band: PYQs + Mock Tests + Practice + Incorrect */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Link
              to="/pyq"
              className="rv-panel rv-panel--hover p-5 no-underline flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-2xl font-bold text-[var(--blue)]">01</span>
                  <History className="w-5 h-5 text-[var(--orange)]" />
                </div>
                <h2 className="text-xl font-extrabold text-[var(--ink)] mt-2">
                  Previous Year Papers
                </h2>
                <p className="text-sm text-[var(--mute)] mt-1">
                  {summary.pyqCount} verified PYQs grouped by year and subject.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--blue)]">
                Open PYQs <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>

            <Link
              to="/mock-tests"
              className="rv-panel rv-panel--hover p-5 no-underline flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-2xl font-bold text-[var(--blue)]">02</span>
                  <ClipboardCheck className="w-5 h-5 text-[var(--orange)]" />
                </div>
                <h2 className="text-xl font-extrabold text-[var(--ink)] mt-2">
                  Timed Mock Tests
                </h2>
                <p className="text-sm text-[var(--mute)] mt-1">
                  Full-length, unit, topic, or custom exams. {summary.mockTestsTaken} completed.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--blue)]">
                Configure Test <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>

            <Link
              to="/practice"
              className="rv-panel rv-panel--hover p-5 no-underline flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-2xl font-bold text-[var(--blue)]">03</span>
                  <Target className="w-5 h-5 text-[var(--orange)]" />
                </div>
                <h2 className="text-xl font-extrabold text-[var(--ink)] mt-2">
                  MCQ Practice Engine
                </h2>
                <p className="text-sm text-[var(--mute)] mt-1">
                  Drill by difficulty with instant or end-of-set explanations.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--blue)]">
                Launch Practice <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>

            <Link
              to="/incorrect"
              className="rv-panel rv-panel--hover p-5 no-underline flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-2xl font-bold text-[var(--blue)]">04</span>
                  <BookOpen className="w-5 h-5 text-[var(--orange)]" />
                </div>
                <h2 className="text-xl font-extrabold text-[var(--ink)] mt-2">
                  Incorrect Bank
                </h2>
                <p className="text-sm text-[var(--mute)] mt-1">
                  {summary.incorrectBankCount} questions currently waiting for a clean reattempt.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--blue)]">
                Review Mistakes <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          </section>

          {/* Continue Learning + Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Continue Learning */}
            <section className="lg:col-span-6 rv-panel p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <span className="rv-eyebrow">Continue Learning</span>
                  <h2 className="text-2xl font-extrabold text-[var(--ink)] mt-1">
                    Priority Topics
                  </h2>
                </div>
                <Link to="/topics" className="rv-btn rv-btn--ghost rv-btn--sm">
                  All Topics
                </Link>
              </div>

              {continueLearningTopics.length === 0 ? (
                <p className="text-sm text-[var(--mute)]">
                  All topics are 100% attempted! Use Analytics or Mock Tests to sharpen speed.
                </p>
              ) : (
                <div className="rv-board">
                  {continueLearningTopics.map((t) => (
                    <div
                      key={`${t.subject}-${t.unit}-${t.topic}`}
                      className="rv-board__row py-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] text-[var(--mute)]">
                          {t.subject} · {t.status}
                        </div>
                        <h3 className="font-bold text-base text-[var(--ink)] truncate">
                          {t.topic}
                        </h3>
                        <div className="font-mono text-xs text-[var(--mute)] mt-0.5">
                          {t.attemptedQuestions}/{t.totalQuestions} done ({t.completionPercent}%) ·{' '}
                          {t.totalAttempts > 0 ? `${t.accuracy}% acc` : 'Not attempted'}
                        </div>
                      </div>
                      <Link
                        to={`/practice?subject=${encodeURIComponent(t.subject)}&topic=${encodeURIComponent(t.topic)}`}
                        className="rv-btn rv-btn--tint rv-btn--sm"
                      >
                        Practice
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Dark Ink Recent Activity Board (VisionX Schedule Board Adaptation) */}
            <section className="lg:col-span-6 rounded-xl bg-[var(--ink)] text-white border-2 border-[var(--ink)] p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <span className="rv-eyebrow rv-eyebrow--on-ink">Activity Log</span>
                  <h2 className="text-2xl font-extrabold text-white mt-1">Recent Activity</h2>
                </div>
                <Link
                  to="/analytics"
                  className="font-mono text-xs font-semibold text-[var(--orange)] hover:underline"
                >
                  Full Analytics →
                </Link>
              </div>

              {recentActivity.length === 0 && store.mockResults.length === 0 ? (
                <p className="text-sm text-[var(--on-ink)]">
                  No practice attempts or mock tests recorded yet. Start solving questions to see
                  your activity feed here.
                </p>
              ) : (
                <div className="rv-board rv-board--on-ink">
                  {store.mockResults.slice(0, 2).map((mock) => (
                    <div
                      key={mock.id}
                      className="rv-board__row py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] text-[var(--orange)] uppercase">
                          Mock Test · {new Date(mock.submittedAt).toLocaleDateString()}
                        </div>
                        <p className="font-bold text-sm text-white truncate">{mock.title}</p>
                      </div>
                      <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-[#20356b] text-white flex-shrink-0">
                        {mock.score}/{mock.totalQuestions} ({mock.accuracy}%)
                      </span>
                    </div>
                  ))}
                  {recentActivity.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className="rv-board__row py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {item.isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 text-[#34d399] flex-shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-[var(--orange)] flex-shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">
                            {item.question?.question ?? 'Question'}
                          </p>
                          <span className="font-mono text-[11px] text-[var(--on-ink)]">
                            {item.question?.topic ?? 'Topic'} · {item.mode.toUpperCase()}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-[var(--on-ink)] flex items-center gap-1 flex-shrink-0">
                        <Clock className="w-3 h-3" />
                        {new Date(item.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

