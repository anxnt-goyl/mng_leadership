import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  FileUp,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { Corners } from '../components/Corners';
import { DifficultyBadge } from '../components/DifficultyBadge';
import { useRevizo } from '../context/RevizoContext';
import type { ParsedImportResult } from '../types/revizo';
import { parseAndValidateImport, SAMPLE_TEMPLATE_JSON } from '../utils/importParser';

export function ImportPage() {
  const {
    store,
    appendQuestions,
    exportProgressJson,
    importProgressJson,
    resetProgressOnly,
    clearQuestionBankAll,
  } = useRevizo();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const progressFileRef = useRef<HTMLInputElement | null>(null);

  const [rawJson, setRawJson] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<ParsedImportResult | null>(null);
  const [importBanner, setImportBanner] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [loadingPack, setLoadingPack] = useState(false);

  const [progressMsg, setProgressMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmClearBankOpen, setConfirmClearBankOpen] = useState(false);

  const runValidation = (jsonText: string) => {
    setImportBanner(null);
    setParseError(null);
    setParsedResult(null);

    if (!jsonText.trim()) {
      setParseError('Please upload a JSON file or paste JSON content first.');
      return;
    }

    try {
      const result = parseAndValidateImport(jsonText, store.questionBank);
      setParsedResult(result);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse JSON.');
    }
  };

  const handleFileSelected = async (file: File) => {
    const text = await file.text();
    setRawJson(text);
    runValidation(text);
  };

  const onFileInputChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await handleFileSelected(file);
    }
    e.target.value = '';
  };

  const onDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await handleFileSelected(file);
    }
  };

  const handleConfirmImport = () => {
    if (!parsedResult || parsedResult.newQuestions.length === 0) return;
    const count = parsedResult.newQuestions.length;
    appendQuestions(parsedResult.newQuestions);
    setImportBanner(
      `Imported ${count} new question${count === 1 ? '' : 's'} into REVIZO. Existing questions and progress were preserved.`
    );
    setParsedResult(null);
    setRawJson('');
  };

  const handleLoadAttachedMbamPack = async () => {
    setLoadingPack(true);
    setParseError(null);
    setImportBanner(null);
    try {
      const res = await fetch('/revizo-default-bank.json');
      if (!res.ok) throw new Error('Could not load /revizo-default-bank.json');
      const text = await res.text();
      setRawJson(text);
      runValidation(text);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Failed to load default MBAM bank.');
    } finally {
      setLoadingPack(false);
    }
  };

  const downloadSampleTemplate = () => {
    const blob = new Blob([JSON.stringify(SAMPLE_TEMPLATE_JSON, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'revizo-sample-template.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportProgress = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revizo-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setProgressMsg({ type: 'ok', text: 'Progress backup downloaded as JSON.' });
  };

  const handleImportProgressFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      importProgressJson(text);
      setProgressMsg({ type: 'ok', text: 'Student progress successfully restored from JSON.' });
    } catch (err) {
      setProgressMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to import progress backup.',
      });
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <header className="space-y-2">
        <span className="rv-eyebrow">Question Bank &amp; Persistence</span>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-[var(--ink)]">
          Import Questions &amp; Backup
        </h1>
        <p className="text-sm sm:text-base text-[var(--mute)] max-w-2xl">
          Upload structured MCQ or Case Study JSON banks. REVIZO validates every option, answer
          index, and PYQ tag, previews the payload, and prevents duplicates without overwriting your
          existing bank.
        </p>
      </header>

      {/* Quick Actions Strip */}
      <section className="relative rv-panel rv-panel--shadow-blue p-6 flex flex-wrap items-center justify-between gap-4">
        <Corners />
        <div className="space-y-1">
          <div className="font-mono text-xs font-semibold uppercase text-[var(--blue)]">
            Current Bank Status · {store.questionBank.length} Questions Stored Locally
          </div>
          <p className="text-sm text-[var(--mute)]">
            Need the exact JSON format? Download the sample template or reload the default MBAM 0001
            &amp; 0002 question bank.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={downloadSampleTemplate}
            className="rv-btn rv-btn--ghost rv-btn--sm"
          >
            <Download className="w-4 h-4" />
            <span>Sample JSON Template</span>
          </button>
          <button
            type="button"
            disabled={loadingPack}
            onClick={handleLoadAttachedMbamPack}
            className="rv-btn rv-btn--orange rv-btn--sm"
          >
            <Database className="w-4 h-4" />
            <span>{loadingPack ? 'Loading...' : 'Load Default MBAM 0001 + 0002 Bank'}</span>
          </button>
        </div>
      </section>

      {importBanner && (
        <div className="p-4 rounded-xl bg-[var(--ok-bg)] border-2 border-[var(--ok)] flex items-center gap-3 text-sm font-semibold text-[var(--ok)]">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>{importBanner}</span>
        </div>
      )}

      {/* Upload & Paste Section */}
      <section className="rv-panel p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="rv-eyebrow">Step 01 // Upload or Paste JSON</span>
            <h2 className="text-xl font-extrabold text-[var(--ink)] mt-1">
              Question Bank Importer
            </h2>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={onFileInputChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rv-btn rv-btn--blue rv-btn--sm"
          >
            <Upload className="w-4 h-4" />
            <span>Choose JSON File</span>
          </button>
        </div>

        {/* Drag and drop zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={onDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
          }}
          className={`p-6 rounded-xl border-2 border-dashed text-center cursor-pointer transition-colors ${
            dragActive
              ? 'bg-[var(--blue-soft)] border-[var(--blue)]'
              : 'bg-[var(--paper)] border-[var(--ink)] hover:bg-[var(--tint)]'
          }`}
        >
          <FileJson className="w-8 h-8 mx-auto text-[var(--blue)] mb-2" />
          <p className="font-bold text-sm text-[var(--ink)]">
            Drop a `.json` question bank file here, or click to browse
          </p>
          <p className="font-mono text-xs text-[var(--mute)] mt-1">
            Supports flat question arrays and Case Study grouped passages
          </p>
        </div>

        <div>
          <label className="block font-mono text-[11px] font-semibold uppercase text-[var(--mute)] mb-1">
            Or Paste JSON Directly
          </label>
          <textarea
            rows={7}
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            placeholder='[{"subject": "...", "unit": "...", "topic": "...", "type": "MCQ", "difficulty": "Easy", "isPYQ": false, "year": null, "question": "...", "options": ["A", "B", "C", "D"], "correctAnswer": 0, "explanation": "..."}]'
            className="rv-textarea font-mono text-xs"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2.5">
          {rawJson && (
            <button
              type="button"
              onClick={() => {
                setRawJson('');
                setParsedResult(null);
                setParseError(null);
              }}
              className="rv-btn rv-btn--ghost rv-btn--sm"
            >
              Clear Editor
            </button>
          )}
          <button
            type="button"
            onClick={() => runValidation(rawJson)}
            className="rv-btn rv-btn--blue"
          >
            <FileUp className="w-4 h-4" />
            <span>Validate &amp; Preview Questions</span>
          </button>
        </div>

        {parseError && (
          <div className="p-4 rounded-xl bg-[var(--err-bg)] border-2 border-[var(--err)] flex items-start gap-2.5 text-sm text-[var(--err)]">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{parseError}</span>
          </div>
        )}
      </section>

      {/* Validation & Preview Results */}
      {parsedResult && (
        <section className="rv-panel rv-panel--shadow-ink p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b-2 border-[var(--ink)]">
            <div>
              <span className="rv-eyebrow">Step 02 // Validation Report</span>
              <h2 className="text-2xl font-extrabold text-[var(--ink)] mt-1">
                Ready to Review Import
              </h2>
            </div>

            <button
              type="button"
              disabled={parsedResult.newQuestions.length === 0}
              onClick={handleConfirmImport}
              className="rv-btn rv-btn--blue"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Import {parsedResult.newQuestions.length} New Questions</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono text-xs">
            <div className="p-3 rounded-lg bg-[var(--tint)]">
              <div className="text-[var(--mute)]">Detected</div>
              <div className="font-display text-2xl font-extrabold text-[var(--ink)]">
                {parsedResult.totalDetected}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[var(--ok-bg)] border border-[var(--ok)]/50">
              <div className="text-[var(--ok)]">Valid</div>
              <div className="font-display text-2xl font-extrabold text-[var(--ok)]">
                {parsedResult.validQuestions.length}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[var(--blue-soft)] border border-[var(--blue)]/50">
              <div className="text-[var(--blue)]">New to Add</div>
              <div className="font-display text-2xl font-extrabold text-[var(--blue)]">
                {parsedResult.newQuestions.length}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[var(--warn-bg)] border border-[var(--warn)]/50">
              <div className="text-[var(--warn)]">Duplicates Skipped</div>
              <div className="font-display text-2xl font-extrabold text-[var(--warn)]">
                {parsedResult.duplicateInBankCount + parsedResult.duplicateInPayloadCount}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[var(--err-bg)] border border-[var(--err)]/50">
              <div className="text-[var(--err)]">Errors</div>
              <div className="font-display text-2xl font-extrabold text-[var(--err)]">
                {parsedResult.issues.length}
              </div>
            </div>
          </div>

          {/* Validation Errors */}
          {parsedResult.issues.length > 0 && (
            <div className="p-4 rounded-xl bg-[var(--err-bg)] border-2 border-[var(--err)] space-y-2 max-h-60 overflow-y-auto">
              <h3 className="font-mono text-xs font-bold uppercase text-[var(--err)]">
                Validation Errors ({parsedResult.issues.length})
              </h3>
              {parsedResult.issues.map((issue) => (
                <div
                  key={issue.index}
                  className="p-2.5 rounded bg-white border border-[var(--err)]/40 text-xs"
                >
                  <div className="font-bold text-[var(--ink)]">
                    Item #{issue.index}: {issue.label}
                  </div>
                  <ul className="list-disc pl-5 text-[var(--err)] mt-1">
                    {issue.errors.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {/* Question Preview Table */}
          {parsedResult.newQuestions.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-mono text-xs font-bold uppercase text-[var(--mute)]">
                Preview of New Questions (showing first {Math.min(25, parsedResult.newQuestions.length)} of{' '}
                {parsedResult.newQuestions.length})
              </h3>
              <div className="overflow-x-auto border-2 border-[var(--ink)] rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[var(--tint)] border-b-2 border-[var(--ink)] font-mono uppercase">
                    <tr>
                      <th className="p-2.5">#</th>
                      <th className="p-2.5">Subject / Topic</th>
                      <th className="p-2.5">Difficulty</th>
                      <th className="p-2.5">PYQ</th>
                      <th className="p-2.5">Question</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedResult.newQuestions.slice(0, 25).map((q, i) => (
                      <tr key={q.id} className="border-b border-[var(--line)] bg-white">
                        <td className="p-2.5 font-mono">{i + 1}</td>
                        <td className="p-2.5">
                          <div className="font-bold text-[var(--ink)]">{q.topic}</div>
                          <div className="text-[var(--mute)]">{q.subject}</div>
                        </td>
                        <td className="p-2.5">
                          <DifficultyBadge difficulty={q.difficulty} />
                        </td>
                        <td className="p-2.5 font-mono">
                          {q.isPYQ ? `PYQ ${q.year ?? ''}` : 'Practice'}
                        </td>
                        <td className="p-2.5 max-w-md truncate">{q.question}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Progress Backup & Reset Controls */}
      <section className="rv-panel p-6 space-y-5">
        <div>
          <span className="rv-eyebrow">LocalStorage Data Control</span>
          <h2 className="text-2xl font-extrabold text-[var(--ink)] mt-1">
            Export, Restore &amp; Reset Progress
          </h2>
          <p className="text-sm text-[var(--mute)] mt-1">
            Export your attempt history, bookmarks, incorrect bank, and mock test scores to JSON.
            Resetting student progress keeps your imported question bank completely intact.
          </p>
        </div>

        {progressMsg && (
          <div
            className={`p-3.5 rounded-lg border-2 text-sm font-medium ${
              progressMsg.type === 'ok'
                ? 'bg-[var(--ok-bg)] border-[var(--ok)] text-[var(--ok)]'
                : 'bg-[var(--err-bg)] border-[var(--err)] text-[var(--err)]'
            }`}
          >
            {progressMsg.text}
          </div>
        )}

        <input
          ref={progressFileRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportProgressFile}
          className="hidden"
        />

        <div className="flex flex-col sm:flex-row flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportProgress}
            className="rv-btn rv-btn--ghost rv-btn--sm w-full sm:w-auto"
          >
            <Download className="w-4 h-4" />
            <span>Export Progress JSON</span>
          </button>

          <button
            type="button"
            onClick={() => progressFileRef.current?.click()}
            className="rv-btn rv-btn--ghost rv-btn--sm w-full sm:w-auto"
          >
            <Upload className="w-4 h-4" />
            <span>Import Progress JSON</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="rv-btn rv-btn--danger rv-btn--sm w-full sm:w-auto"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Student Progress</span>
          </button>

          {store.questionBank.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearBankOpen(true)}
              className="rv-btn rv-btn--danger rv-btn--sm w-full sm:w-auto"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear Question Bank</span>
            </button>
          )}
        </div>
      </section>

      <ConfirmationModal
        open={confirmResetOpen}
        title="Reset All Student Progress?"
        description="This will erase your attempt history, bookmarks, incorrect questions, and mock test results. Your imported question bank will NOT be deleted."
        confirmLabel="Reset Progress"
        variant="danger"
        onConfirm={() => {
          resetProgressOnly();
          setConfirmResetOpen(false);
          setProgressMsg({
            type: 'ok',
            text: 'Student progress reset. Your imported question bank remains intact.',
          });
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <ConfirmationModal
        open={confirmClearBankOpen}
        title="Clear Entire Question Bank?"
        description={`This removes all ${store.questionBank.length} imported questions from LocalStorage. Export a backup first if needed.`}
        confirmLabel="Clear Question Bank"
        variant="danger"
        onConfirm={() => {
          clearQuestionBankAll();
          setConfirmClearBankOpen(false);
          setImportBanner('Question bank cleared.');
        }}
        onCancel={() => setConfirmClearBankOpen(false)}
      />
    </div>
  );
}

