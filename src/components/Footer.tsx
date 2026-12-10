export function Footer() {
  return (
    <footer className="bg-[var(--ink)] text-[var(--on-ink)] border-t-4 border-[var(--orange)] px-4 sm:px-6 py-5">
      <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--orange)] inline-block" />
          <span className="font-display text-lg font-extrabold tracking-tight text-white">
            REVIZO
          </span>
          <span className="font-mono text-xs text-[var(--on-ink)]">/EXAM-PREP</span>
        </div>
        <p className="font-mono text-xs sm:text-sm font-medium text-white text-center sm:text-right">
          Made with ❤️ by Anant.
        </p>
      </div>
    </footer>
  );
}

