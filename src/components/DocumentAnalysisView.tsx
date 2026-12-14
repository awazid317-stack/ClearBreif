import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarPlus,
  Check,
  FileText,
  Info,
  MessageSquareText,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type {
  ExplanationMode,
  RiskSeverity,
  StoredDocument,
  TaskPriority,
} from '../types';
import { downloadDeadlineIcs } from '../utils/ics';
import {
  formatFileSize,
  formatShortDate,
  getRelativeDeadlineLabel,
} from '../utils/storage';

interface DocumentAnalysisViewProps {
  document: StoredDocument | null;
  explanationMode: ExplanationMode;
  onChangeMode: (mode: ExplanationMode) => void;
  onToggleTask: (docId: string, taskId: string) => void;
  onAskAssistant: () => void;
  onDeleteDocument: (docId: string) => void;
  onBackToDashboard: () => void;
}

type AnalysisTab = 'overview' | 'actions' | 'risks' | 'facts' | 'preview';

export function DocumentAnalysisView({
  document: doc,
  explanationMode,
  onChangeMode,
  onToggleTask,
  onAskAssistant,
  onDeleteDocument,
  onBackToDashboard,
}: DocumentAnalysisViewProps) {
  const [activeTab, setActiveTab] = useState<AnalysisTab>('overview');
  const [priorityFilter, setPriorityFilter] = useState<'All' | TaskPriority>('All');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const taskStats = useMemo(() => {
    if (!doc) return { total: 0, done: 0, pct: 0 };
    const total = doc.analysis.actionItems.length;
    const done = doc.analysis.actionItems.filter((t) => t.completed).length;
    return { total, done, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  }, [doc]);

  if (!doc) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#0F1623] p-12 text-center">
        <FileText className="mx-auto h-10 w-10 text-[#64748B]" aria-hidden="true" />
        <h2 className="mt-4 font-display text-lg font-semibold text-white">
          No document selected
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#94A3B8]">
          Upload a PDF, image, notice, or email on the Dashboard—or reopen a previously analyzed
          document from History.
        </p>
        <button
          type="button"
          onClick={onBackToDashboard}
          className="mt-6 rounded-lg bg-[#5B7CFA] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4B6CF0] cursor-pointer"
        >
          Go to Dashboard
        </button>
      </div>
    );
  }

  const a = doc.analysis;
  const warningCount = a.riskIndicators.filter((r) => r.severity === 'potential-warning').length;
  const reviewCount = a.riskIndicators.filter((r) => r.severity === 'needs-review').length;

  const activeExplanation =
    explanationMode === 'hinglish'
      ? a.explanations.hinglish
      : explanationMode === 'detailed'
        ? a.explanations.detailed
        : a.explanations.simpleEnglish;

  const filteredTasks = a.actionItems.filter((t) =>
    priorityFilter === 'All' ? true : t.priority === priorityFilter
  );

  const severityMeta: Record<RiskSeverity, { label: string; colorClass: string; icon: typeof AlertTriangle }> = {
    'potential-warning': {
      label: 'Potential warning sign',
      colorClass: 'text-[#FBBF24]',
      icon: ShieldAlert,
    },
    'needs-review': {
      label: 'Needs verification',
      colorClass: 'text-[#93B4FF]',
      icon: AlertTriangle,
    },
    info: {
      label: 'Helpful note',
      colorClass: 'text-[#94A3B8]',
      icon: Info,
    },
  };

  return (
    <div className="space-y-6">
      {/* Top document header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 lg:flex-row lg:items-start">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Dashboard
          </button>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {doc.title}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#94A3B8] tabular-nums">
            <span>{a.documentType}</span>
            <span aria-hidden="true">·</span>
            <span>{doc.fileType}</span>
            <span aria-hidden="true">·</span>
            <span>{formatFileSize(doc.fileSizeBytes)}</span>
            <span aria-hidden="true">·</span>
            <span>Analyzed {formatShortDate(doc.uploadedAt)}</span>
            <span aria-hidden="true">·</span>
            <span>
              {taskStats.done}/{taskStats.total} tasks completed
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onAskAssistant}
            className="inline-flex items-center gap-2 rounded-lg bg-[#5B7CFA] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4B6CF0] whitespace-nowrap cursor-pointer"
          >
            <MessageSquareText className="h-4 w-4" aria-hidden="true" />
            Ask Document
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3.5 py-2 text-sm font-medium text-[#94A3B8] transition-colors hover:border-[#F87171]/40 hover:text-[#FCA5A5] whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#F87171]/40 bg-[#F87171]/10 px-3 py-1.5">
              <span className="text-xs text-[#FCA5A5]">Remove?</span>
              <button
                type="button"
                onClick={() => {
                  onDeleteDocument(doc.id);
                  setConfirmDelete(false);
                }}
                className="text-xs font-semibold text-white hover:underline cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="text-xs text-[#CBD5E1] hover:underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Navigation tabs + Simplify Mode switcher */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label="Analysis sections"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#0C1220] p-1"
        >
          {(
            [
              { id: 'overview', label: 'Summary' },
              { id: 'actions', label: `Actions (${taskStats.done}/${taskStats.total})` },
              { id: 'risks', label: `Risk Review (${a.riskIndicators.length})` },
              { id: 'facts', label: 'Extracted Facts' },
              { id: 'preview', label: 'Source Preview' },
            ] as { id: AnalysisTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#1A2438] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Simplify Mode */}
        <div
          role="group"
          aria-label="Explanation mode"
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#0C1220] p-1 self-start sm:self-auto"
        >
          {(
            [
              { id: 'simple', label: 'Simple English' },
              { id: 'hinglish', label: 'Hinglish' },
              { id: 'detailed', label: 'Detailed' },
            ] as { id: ExplanationMode; label: string }[]
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => onChangeMode(mode.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                explanationMode === mode.id
                  ? 'bg-[#5B7CFA]/20 text-[#93B4FF]'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB: Overview & Summary */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-8">
            <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-white">
                  {explanationMode === 'hinglish'
                    ? 'Hinglish explanation'
                    : explanationMode === 'detailed'
                      ? 'Detailed explanation'
                      : 'Plain-language summary'}
                </h2>
                <span className="text-xs text-[#64748B]">Grounded in uploaded source</span>
              </div>
              <p className="mt-2 text-sm font-medium text-[#CBD5E1]">{a.mainPurpose}</p>
              <div className="mt-4 space-y-3 border-t border-white/10 pt-4 text-sm leading-relaxed text-[#CBD5E1] whitespace-pre-line">
                {activeExplanation}
              </div>
            </section>

            {/* Financial amounts */}
            <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6">
              <h2 className="font-display text-base font-semibold text-white">
                Financial amounts
              </h2>
              {a.financialAmounts.length === 0 ? (
                <p className="mt-3 text-sm text-[#64748B]">Not specified in document.</p>
              ) : (
                <div className="mt-4 divide-y divide-white/10">
                  {a.financialAmounts.map((item, idx) => (
                    <div key={`${item.label}-${idx}`} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-medium text-white">{item.label}</p>
                        <p className="font-mono text-sm font-semibold text-white tabular-nums">
                          {item.amount}
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-[#94A3B8]">
                        {item.required} · {item.currencyOrContext}
                      </p>
                      {item.sourceQuote && item.sourceQuote !== 'Not specified in document' && (
                        <p className="mt-1.5 text-xs italic text-[#64748B]">
                          “{item.sourceQuote}”
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Important info & conditions */}
            <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6">
              <h2 className="font-display text-base font-semibold text-white">
                Key information &amp; conditions
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold text-[#CBD5E1]">Important points</h3>
                  <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[#94A3B8] list-disc pl-4">
                    {a.importantInformation.length > 0 ? (
                      a.importantInformation.map((pt, i) => <li key={i}>{pt}</li>)
                    ) : (
                      <li>Not specified in document</li>
                    )}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#CBD5E1]">Important conditions</h3>
                  <ul className="mt-2.5 space-y-2 text-sm leading-relaxed text-[#94A3B8] list-disc pl-4">
                    {a.importantConditions.length > 0 ? (
                      a.importantConditions.map((pt, i) => <li key={i}>{pt}</li>)
                    ) : (
                      <li>Not specified in document</li>
                    )}
                  </ul>
                </div>
              </div>
            </section>
          </div>

          {/* Right overview rail */}
          <div className="space-y-6 xl:col-span-4">
            {/* Risk snapshot */}
            <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-white">Risk snapshot</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('risks')}
                  className="text-xs font-medium text-[#93B4FF] hover:text-white cursor-pointer"
                >
                  Inspect all
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#94A3B8] tabular-nums">
                {warningCount} potential warning{warningCount === 1 ? '' : 's'} · {reviewCount}{' '}
                verification item{reviewCount === 1 ? '' : 's'} · {a.missingInformation.length}{' '}
                missing detail{a.missingInformation.length === 1 ? '' : 's'}
              </p>
              {a.riskIndicators.slice(0, 2).map((risk) => {
                const meta = severityMeta[risk.severity];
                return (
                  <div key={risk.id} className="mt-4 border-t border-white/10 pt-3.5">
                    <p className={`text-xs font-semibold ${meta.colorClass}`}>{meta.label}</p>
                    <p className="mt-1 text-sm font-medium text-white">{risk.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                      {risk.explanation}
                    </p>
                  </div>
                );
              })}
            </section>

            {/* Important dates */}
            <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6">
              <h2 className="font-display text-base font-semibold text-white">
                Dates &amp; deadlines
              </h2>
              {a.importantDates.length === 0 ? (
                <p className="mt-3 text-sm text-[#64748B]">Not specified in document.</p>
              ) : (
                <div className="mt-4 divide-y divide-white/10">
                  {a.importantDates.map((d) => {
                    const rel = d.isoDate ? getRelativeDeadlineLabel(d.isoDate) : null;
                    return (
                      <div key={d.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white">{d.label}</p>
                          <p className="mt-0.5 font-mono text-xs text-[#94A3B8] tabular-nums">
                            {d.dateText}
                            {d.isDeadline ? ' · Deadline' : ''}
                            {rel && rel.tone !== 'none' ? ` · ${rel.label}` : ''}
                          </p>
                          {d.note && <p className="mt-1 text-xs text-[#64748B]">{d.note}</p>}
                        </div>
                        {d.isoDate && (
                          <button
                            type="button"
                            onClick={() =>
                              downloadDeadlineIcs({
                                title: d.label,
                                isoDate: d.isoDate,
                                description: d.note || d.dateText,
                                documentTitle: doc.title,
                              })
                            }
                            aria-label={`Export ${d.label} as calendar file`}
                            title="Export .ics"
                            className="rounded-lg border border-white/10 p-1.5 text-[#94A3B8] hover:bg-white/5 hover:text-white shrink-0 cursor-pointer"
                          >
                            <CalendarPlus className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Eligibility */}
            <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6">
              <h2 className="font-display text-base font-semibold text-white">
                Eligibility requirements
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#94A3B8] list-disc pl-4">
                {a.eligibilityRequirements.length > 0 ? (
                  a.eligibilityRequirements.map((req, idx) => <li key={idx}>{req}</li>)
                ) : (
                  <li>Not specified in document</li>
                )}
              </ul>
            </section>
          </div>
        </div>
      )}

      {/* TAB: Action Planner */}
      {activeTab === 'actions' && (
        <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Smart Action Planner
              </h2>
              <p className="mt-1 text-xs text-[#94A3B8] tabular-nums">
                {taskStats.done} of {taskStats.total} tasks completed ({taskStats.pct}%)
              </p>
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#090D16] p-1 self-start sm:self-auto">
              {(['All', 'High', 'Medium', 'Low'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setPriorityFilter(level)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    priorityFilter === level
                      ? 'bg-[#1A2438] text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#34D399] transition-all duration-300"
              style={{ width: `${taskStats.pct}%` }}
            />
          </div>

          {filteredTasks.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#64748B]">
              No tasks match this priority filter.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-white/10">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-start justify-between gap-4 py-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => onToggleTask(doc.id, task.id)}
                      aria-label={
                        task.completed
                          ? `Mark "${task.title}" incomplete`
                          : `Mark "${task.title}" complete`
                      }
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                        task.completed
                          ? 'border-[#34D399] bg-[#34D399] text-[#090D16]'
                          : 'border-white/25 bg-[#090D16] text-transparent hover:border-[#5B7CFA]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    </button>

                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold ${
                          task.completed ? 'text-[#64748B] line-through' : 'text-white'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-[#94A3B8]">
                        {task.description}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B] tabular-nums">
                        <span
                          className={
                            task.priority === 'High'
                              ? 'text-[#F87171]'
                              : task.priority === 'Medium'
                                ? 'text-[#FBBF24]'
                                : 'text-[#94A3B8]'
                          }
                        >
                          {task.priority} priority
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Deadline: {task.deadlineText}</span>
                        {task.completed && task.completedAt && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#34D399]">
                              Completed {formatShortDate(task.completedAt)}
                            </span>
                          </>
                        )}
                      </div>
                      {task.sourceQuote && task.sourceQuote !== 'Not specified in document' && (
                        <p className="mt-1.5 text-xs italic text-[#64748B]">
                          Supporting text: “{task.sourceQuote}”
                        </p>
                      )}
                    </div>
                  </div>

                  {task.isoDate && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadDeadlineIcs({
                          title: task.title,
                          isoDate: task.isoDate,
                          description: task.description,
                          documentTitle: doc.title,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      .ics
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: Risk Review */}
      {activeTab === 'risks' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-white/10 bg-[#0C1220] px-5 py-4 text-xs leading-relaxed text-[#CBD5E1]">
            ClearBrief AI never declares a document or sender fraudulent. Items below distinguish
            verified excerpts, potential warning signs worth checking independently, and unknown
            or missing details.
          </div>

          <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6">
            <h2 className="font-display text-lg font-semibold text-white">
              Risk &amp; verification indicators
            </h2>
            {a.riskIndicators.length === 0 ? (
              <p className="mt-4 text-sm text-[#94A3B8]">
                No notable risk indicators were detected in the provided text. Still verify
                critical terms directly with the official issuer.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-white/10">
                {a.riskIndicators.map((risk) => {
                  const meta = severityMeta[risk.severity];
                  const Icon = meta.icon;
                  return (
                    <div key={risk.id} className="py-5 first:pt-2 last:pb-0">
                      <div className="flex items-start gap-3">
                        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${meta.colorClass}`} aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                            <span className={`font-semibold ${meta.colorClass}`}>{meta.label}</span>
                            <span aria-hidden="true" className="text-[#64748B]">·</span>
                            <span className="text-[#94A3B8]">{risk.category}</span>
                          </div>
                          <h3 className="mt-1 text-base font-semibold text-white">{risk.title}</h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
                            {risk.explanation}
                          </p>
                          <div className="mt-3 rounded-lg border border-white/10 bg-[#090D16] p-3.5 text-xs">
                            <p className="font-medium text-[#94A3B8]">Supporting document text</p>
                            <p className="mt-1 leading-relaxed text-[#E2E8F0] italic">
                              “{risk.supportingText}”
                            </p>
                          </div>
                          <p className="mt-3 text-xs text-[#93B4FF]">
                            Suggested check: <span className="text-[#CBD5E1]">{risk.recommendation}</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6">
            <h2 className="font-display text-base font-semibold text-white">
              Missing or unspecified information
            </h2>
            {a.missingInformation.length === 0 ? (
              <p className="mt-3 text-sm text-[#94A3B8]">
                No critical omissions were flagged.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#94A3B8] list-disc pl-5">
                {a.missingInformation.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* TAB: Extracted Facts */}
      {activeTab === 'facts' && (
        <section className="rounded-xl border border-white/10 bg-[#0F1623] overflow-hidden">
          <div className="border-b border-white/10 px-6 py-4">
            <h2 className="font-display text-base font-semibold text-white">
              Extracted facts table
            </h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Every field is labeled as either explicitly verified in the document or unknown.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-[#0C1220] text-xs font-medium text-[#94A3B8]">
                <tr>
                  <th className="px-6 py-3">Field</th>
                  <th className="px-6 py-3">Extracted value</th>
                  <th className="px-6 py-3">Evidence status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {a.extractedFacts.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-6 py-8 text-center text-[#64748B]">
                      Not specified in document
                    </td>
                  </tr>
                ) : (
                  a.extractedFacts.map((fact, idx) => (
                    <tr key={`${fact.label}-${idx}`} className="hover:bg-white/[0.02]">
                      <td className="px-6 py-3.5 font-medium text-[#CBD5E1] whitespace-nowrap">
                        {fact.label}
                      </td>
                      <td className="px-6 py-3.5 text-white">{fact.value}</td>
                      <td
                        className={`px-6 py-3.5 text-xs font-medium whitespace-nowrap ${
                          fact.classification === 'verified'
                            ? 'text-[#34D399]'
                            : 'text-[#94A3B8]'
                        }`}
                      >
                        {fact.classification === 'verified' ? 'Verified in source' : 'Unknown / missing'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB: Source Preview */}
      {activeTab === 'preview' && (
        <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
            <h2 className="font-display text-base font-semibold text-white">
              Original source preview
            </h2>
            <span className="text-xs text-[#64748B] tabular-nums">
              {doc.fileName} · {doc.fileType} · {formatFileSize(doc.fileSizeBytes)}
            </span>
          </div>

          <div className="mt-5">
            {doc.textContent ? (
              <pre className="max-h-[560px] overflow-auto rounded-lg border border-white/10 bg-[#090D16] p-5 font-mono text-xs leading-relaxed text-[#E2E8F0] whitespace-pre-wrap">
                {doc.textContent}
              </pre>
            ) : doc.previewDataUrl && doc.mimeType.startsWith('image/') ? (
              <div className="overflow-hidden rounded-lg border border-white/10 bg-[#090D16] p-4 flex justify-center">
                <img
                  src={doc.previewDataUrl}
                  alt={`Uploaded image preview for ${doc.title}`}
                  referrerPolicy="no-referrer"
                  className="max-h-[600px] w-auto rounded object-contain"
                />
              </div>
            ) : doc.previewDataUrl && doc.mimeType === 'application/pdf' ? (
              <iframe
                title={`PDF preview for ${doc.title}`}
                src={doc.previewDataUrl}
                className="h-[600px] w-full rounded-lg border border-white/10 bg-[#090D16]"
              />
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-[#94A3B8]">
                  {doc.previewOmitted
                    ? 'The original binary preview exceeded browser localStorage limits and was not cached locally. Below is the extracted source transcript saved from analysis.'
                    : 'Below is the extracted source transcript saved from analysis.'}
                </p>
                <pre className="max-h-[480px] overflow-auto rounded-lg border border-white/10 bg-[#090D16] p-5 font-mono text-xs leading-relaxed text-[#CBD5E1] whitespace-pre-wrap">
                  {a.extractedTextSummary || 'Not specified in document'}
                </pre>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
