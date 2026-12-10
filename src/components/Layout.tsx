import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  Bookmark,
  BookOpen,
  ClipboardCheck,
  FileUp,
  History,
  Home,
  Layers,
  Maximize2,
  Menu,
  Minimize2,
  Target,
  X,
} from 'lucide-react';
import { useRevizo } from '../context/RevizoContext';
import { Footer } from './Footer';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
  badge?: number;
}

export function Layout({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { store, summary, storageError, updatePreferences } = useRevizo();
  const location = useLocation();
  const navigate = useNavigate();

  const isExamRoute = location.pathname.startsWith('/exam');
  const focusMode = store.preferences.focusMode && location.pathname.startsWith('/practice');

  const navItems: NavItem[] = [
    { to: '/', label: 'Dashboard', icon: Home },
    { to: '/subjects', label: 'Subjects', icon: Layers },
    { to: '/topics', label: 'Topic Revision', icon: BookOpen },
    { to: '/practice', label: 'MCQ Practice', icon: Target },
    { to: '/pyq', label: 'Previous Years', icon: History, badge: summary.pyqCount || undefined },
    { to: '/mock-tests', label: 'Mock Tests', icon: ClipboardCheck },
    { to: '/bookmarks', label: 'Bookmarks', icon: Bookmark, badge: summary.bookmarksCount || undefined },
    {
      to: '/incorrect',
      label: 'Incorrect',
      icon: AlertCircle,
      badge: summary.incorrectBankCount || undefined,
    },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/import', label: 'Import & Data', icon: FileUp },
  ];

  // Distraction-free Exam Mode shell
  if (isExamRoute) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
        <div className="flex-1 flex flex-col">{children}</div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      {/* Sticky Top Bar (VisionX inspired) */}
      <header className="sticky top-0 z-40 bg-[var(--paper)] border-b-2 border-[var(--ink)]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 min-h-14 sm:h-16 py-2 sm:py-0 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 flex-shrink-0 rounded-lg border-2 border-[var(--ink)] bg-white text-[var(--ink)] cursor-pointer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link to="/" className="inline-flex items-center gap-2 sm:gap-2.5 no-underline min-w-0">
              <span className="w-3 h-3 rounded-full bg-[var(--orange)] inline-block flex-shrink-0" />
              <span className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--ink)]">
                REVIZO
              </span>
              <span className="font-mono text-xs font-semibold text-[var(--mute)] hidden sm:inline">
                /EXAM-PREP
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
            {store.activeExamDraft && (
              <button
                type="button"
                onClick={() => navigate('/exam')}
                className="rv-btn rv-btn--orange rv-btn--sm"
              >
                <span className="sm:hidden">Resume Exam</span>
                <span className="hidden sm:inline">Resume Active Exam</span>
              </button>
            )}

            {location.pathname.startsWith('/practice') && (
              <button
                type="button"
                onClick={() => updatePreferences({ focusMode: !store.preferences.focusMode })}
                className="rv-btn rv-btn--ghost rv-btn--sm hidden sm:inline-flex"
                title="Toggle distraction-free solving mode"
              >
                {store.preferences.focusMode ? (
                  <>
                    <Minimize2 className="w-4 h-4" />
                    <span>Exit Focus</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-4 h-4" />
                    <span>Focus Mode</span>
                  </>
                )}
              </button>
            )}

            <div className="flex md:hidden items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border-2 border-[var(--ink)] font-mono text-[11px]">
              <strong className="text-[var(--blue)]">{summary.totalQuestions}Q</strong>
              <span className="text-[var(--line)]">/</span>
              <strong className="text-[var(--ink)]">{summary.accuracy}%</strong>
            </div>

            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border-2 border-[var(--ink)] font-mono text-xs">
              <span className="text-[var(--mute)]">BANK</span>
              <strong className="text-[var(--blue)]">{summary.totalQuestions}</strong>
              <span className="text-[var(--line)]">|</span>
              <span className="text-[var(--mute)]">ACC</span>
              <strong className="text-[var(--ink)]">{summary.accuracy}%</strong>
            </div>
          </div>
        </div>

        {/* Mobile & Tablet Drawer */}
        {mobileOpen && (
          <nav
            className="lg:hidden border-t-2 border-[var(--line)] bg-[var(--paper)] px-3 sm:px-6 py-3 space-y-2 max-h-[80dvh] overflow-y-auto"
            aria-label="Mobile Navigation"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3 py-3 rounded-lg border-2 font-display font-bold text-sm no-underline transition-colors ${
                        isActive
                          ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                          : 'bg-white text-[var(--ink)] border-transparent hover:border-[var(--ink)]'
                      }`
                    }
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-[var(--orange)] text-[var(--ink)]">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>

            <div className="p-3 rounded-lg bg-[var(--ink)] text-white flex items-center justify-between font-mono text-xs">
              <span>Coverage: {summary.completionPercent}% ({summary.attemptedQuestions}/{summary.totalQuestions})</span>
              <span>Topics: {summary.topicsCompleted}/{summary.totalTopics}</span>
            </div>
          </nav>
        )}
      </header>

      {storageError && (
        <div className="bg-[var(--err-bg)] border-b-2 border-[var(--err)] px-4 py-2 text-center font-mono text-xs text-[var(--err)]">
          Storage warning: {storageError}
        </div>
      )}

      {/* Main Workspace Grid */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex">
        {!focusMode && (
          <aside className="hidden lg:flex flex-col w-64 flex-shrink-0 border-r-2 border-[var(--ink)] bg-[var(--paper)] p-4">
            <div className="mb-3 px-2">
              <span className="rv-eyebrow">Navigation</span>
            </div>
            <nav className="space-y-1 flex-1" aria-label="Primary Sidebar">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3 py-2.5 rounded-lg border-2 font-display font-bold text-[15px] no-underline transition-all ${
                        isActive
                          ? 'bg-[var(--blue)] text-white border-[var(--ink)] shadow-[3px_3px_0_#0b1b3a]'
                          : 'bg-transparent text-[var(--ink)] border-transparent hover:bg-white hover:border-[var(--ink)]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 flex-shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        {item.badge !== undefined && (
                          <span
                            className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                              isActive
                                ? 'bg-[var(--orange)] text-[var(--ink)]'
                                : 'bg-[var(--tint)] text-[var(--ink)] border border-[var(--line)]'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            {/* Sidebar Progress Snapshot */}
            <div className="mt-6 p-4 rounded-xl bg-[var(--ink)] text-white border-2 border-[var(--ink)]">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--on-ink)]">
                Revision Coverage
              </div>
              <div className="flex items-baseline justify-between mt-1">
                <span className="font-display text-2xl font-extrabold">
                  {summary.completionPercent}%
                </span>
                <span className="font-mono text-xs text-[var(--on-ink)]">
                  {summary.attemptedQuestions}/{summary.totalQuestions}
                </span>
              </div>
              <div className="h-2 w-full bg-[#20356b] rounded-full mt-2 overflow-hidden">
                <div
                  className="h-full bg-[var(--orange)]"
                  style={{ width: `${summary.completionPercent}%` }}
                />
              </div>
              <div className="mt-3 pt-2.5 border-t border-[#2a3c66] flex items-center justify-between font-mono text-[11px] text-[var(--on-ink)]">
                <span>Topics Done</span>
                <strong className="text-white">
                  {summary.topicsCompleted}/{summary.totalTopics}
                </strong>
              </div>
            </div>
          </aside>
        )}

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <Footer />
    </div>
  );
}

