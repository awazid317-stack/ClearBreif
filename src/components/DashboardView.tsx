import { useState } from 'react';
import {
  ArrowRight,
  CalendarPlus,
  Check,
  FileText,
} from 'lucide-react';
import type { ActionItem, StoredDocument, UploadDraft } from '../types';
import { downloadDeadlineIcs } from '../utils/ics';
import {
  formatShortDate,
  getDaysUntil,
  getRelativeDeadlineLabel,
} from '../utils/storage';
import { UploadComposer } from './UploadComposer';

interface DashboardViewProps {
  documents: StoredDocument[];
  onAnalyze: (draft: UploadDraft) => Promise<void>;
  isAnalyzing: boolean;
  progressStage: string;
  progressPercent: number;
  errorMessage: string | null;
  onClearError: () => void;
  onOpenDocument: (docId: string) => void;
  onToggleTask: (docId: string, taskId: string) => void;
  onNavigateDeadlines: () => void;
  onNavigateHistory: () => void;
  initialSampleId?: string | null;
  onConsumeSample?: () => void;
}

const EMPTY_IMAGE = '/src/assets/images/upload_desk_calm_1797231862401.jpg';

export function DashboardView({
  documents,
  onAnalyze,
  isAnalyzing,
  progressStage,
  progressPercent,
  errorMessage,
  onClearError,
  onOpenDocument,
  onToggleTask,
  onNavigateDeadlines,
  onNavigateHistory,
  initialSampleId,
  onConsumeSample,
}: DashboardViewProps) {
  const [emptyImgError, setEmptyImgError] = useState(false);

  const pendingTasks: { docId: string; docTitle: string; task: ActionItem }[] = [];
  const upcomingDeadlines: {
    id: string;
    docId: string;
    docTitle: string;
    title: string;
    dateText: string;
    isoDate: string;
    note: string;
  }[] = [];
  let warningCount = 0;

  for (const doc of documents) {
    for (const risk of doc.analysis.riskIndicators) {
      if (risk.severity === 'potential-warning') warningCount++;
    }
    for (const task of doc.analysis.actionItems) {
      if (!task.completed) {
        pendingTasks.push({ docId: doc.id, docTitle: doc.title, task });
      }
    }
    for (const d of doc.analysis.importantDates) {
      if (d.isDeadline && d.isoDate) {
        upcomingDeadlines.push({
          id: d.id,
          docId: doc.id,
          docTitle: doc.title,
          title: d.label,
          dateText: d.dateText,
          isoDate: d.isoDate,
          note: d.note,
        });
      }
    }
  }

  pendingTasks.sort((a, b) => {
    const rank = { High: 0, Medium: 1, Low: 2 };
    return rank[a.task.priority] - rank[b.task.priority];
  });

  upcomingDeadlines.sort((a, b) => a.isoDate.localeCompare(b.isoDate));

  const soonDeadlineCount = upcomingDeadlines.filter((d) => {
    const days = getDaysUntil(d.isoDate);
    return days !== null && days <= 14;
  }).length;

  return (
    <div className="space-y-8">
      {/* Welcome heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Workspace Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Turn complicated notices, policies, and emails into verified facts and next steps.
          </p>
        </div>
        {documents.length > 0 && (
          <div className="flex items-center gap-4 text-xs text-[#94A3B8] tabular-nums">
            <span>{documents.length} analyzed</span>
            <span aria-hidden="true">·</span>
            <span>{pendingTasks.length} pending tasks</span>
            <span aria-hidden="true">·</span>
            <span>{soonDeadlineCount} due within 14d</span>
            {warningCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#FBBF24]">{warningCount} warnings</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Main upload & paste card */}
      <UploadComposer
        onAnalyze={onAnalyze}
        isAnalyzing={isAnalyzing}
        progressStage={progressStage}
        progressPercent={progressPercent}
        errorMessage={errorMessage}
        onClearError={onClearError}
        initialSampleId={initialSampleId}
        onConsumeSample={onConsumeSample}
      />

      {documents.length === 0 ? (
        <div className="grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-white/10 bg-[#0F1623] md:grid-cols-12">
          <div className="relative min-h-[200px] md:col-span-5">
            {!emptyImgError ? (
              <img
                src={EMPTY_IMAGE}
                alt="Minimalist desk with a folded white document and brushed metal pen"
                referrerPolicy="no-referrer"
                onError={() => setEmptyImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#141D2E]">
                <FileText className="h-10 w-10 text-[#5B7CFA]" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="flex flex-col justify-center p-7 md:col-span-7">
            <h2 className="font-display text-lg font-semibold text-white">
              Your analyzed documents will appear here
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
              Upload a PDF, photo, or screenshot above—or click one of the sample text links to
              test the full workflow live: structured summary, evidence-backed risk review,
              prioritized action checklist, calendar deadlines, and grounded Q&amp;A.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Recent documents */}
          <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6 xl:col-span-7">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <h2 className="font-display text-base font-semibold text-white">
                Recent documents
              </h2>
              <button
                type="button"
                onClick={onNavigateHistory}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#93B4FF] hover:text-white whitespace-nowrap cursor-pointer"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="divide-y divide-white/10">
              {documents.slice(0, 5).map((doc) => {
                const total = doc.analysis.actionItems.length;
                const done = doc.analysis.actionItems.filter((t) => t.completed).length;
                const warnings = doc.analysis.riskIndicators.filter(
                  (r) => r.severity === 'potential-warning'
                ).length;

                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => onOpenDocument(doc.id)}
                    className="flex w-full items-center justify-between gap-4 py-4 text-left transition-colors hover:bg-white/[0.02] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{doc.title}</p>
                      <p className="mt-1 truncate text-xs text-[#94A3B8]">
                        {doc.analysis.documentType} · {doc.fileType} ·{' '}
                        {formatShortDate(doc.uploadedAt)}
                        {warnings > 0 && (
                          <span className="text-[#FBBF24]">
                            {' '}
                            · {warnings} warning{warnings > 1 ? 's' : ''}
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-xs text-[#CBD5E1] tabular-nums">
                        {done}/{total} done
                      </span>
                      <ArrowRight className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Upcoming deadlines */}
          <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6 xl:col-span-5">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <h2 className="font-display text-base font-semibold text-white">
                Upcoming deadlines
              </h2>
              <button
                type="button"
                onClick={onNavigateDeadlines}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#93B4FF] hover:text-white whitespace-nowrap cursor-pointer"
              >
                Deadline desk
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <p className="py-8 text-sm text-[#64748B]">
                No explicit calendar deadlines were specified in your saved documents.
              </p>
            ) : (
              <div className="divide-y divide-white/10">
                {upcomingDeadlines.slice(0, 4).map((d) => {
                  const rel = getRelativeDeadlineLabel(d.isoDate);
                  return (
                    <div
                      key={d.id}
                      className="flex items-start justify-between gap-3 py-4"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenDocument(d.docId)}
                        className="min-w-0 text-left cursor-pointer"
                      >
                        <p className="truncate text-sm font-medium text-white hover:text-[#93B4FF]">
                          {d.title}
                        </p>
                        <p className="mt-1 truncate text-xs text-[#94A3B8] tabular-nums">
                          {formatShortDate(d.isoDate)} ·{' '}
                          <span
                            className={
                              rel.tone === 'overdue'
                                ? 'text-[#F87171]'
                                : rel.tone === 'soon'
                                  ? 'text-[#FBBF24]'
                                  : 'text-[#94A3B8]'
                            }
                          >
                            {rel.label}
                          </span>
                          {' · '}
                          {d.docTitle}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadDeadlineIcs({
                            title: d.title,
                            isoDate: d.isoDate,
                            description: d.note || d.dateText,
                            documentTitle: d.docTitle,
                          })
                        }
                        title="Export deadline to calendar (.ics)"
                        aria-label={`Export ${d.title} to calendar`}
                        className="rounded-lg border border-white/10 p-2 text-[#94A3B8] transition-colors hover:bg-white/5 hover:text-white shrink-0 cursor-pointer"
                      >
                        <CalendarPlus className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Pending actions */}
          <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6 xl:col-span-12">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <h2 className="font-display text-base font-semibold text-white">
                Pending action items
              </h2>
              <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                {pendingTasks.length} open
              </span>
            </div>

            {pendingTasks.length === 0 ? (
              <p className="py-6 text-sm text-[#94A3B8]">
                Every extracted action item is marked complete.
              </p>
            ) : (
              <div className="divide-y divide-white/10">
                {pendingTasks.slice(0, 6).map(({ docId, docTitle, task }) => (
                  <div
                    key={task.id}
                    className="flex items-start justify-between gap-4 py-3.5"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleTask(docId, task.id)}
                        aria-label={`Mark "${task.title}" as completed`}
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-white/25 bg-[#090D16] text-transparent transition-colors hover:border-[#5B7CFA] cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white">{task.title}</p>
                        <p className="mt-0.5 text-xs text-[#94A3B8] tabular-nums">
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
                          {' · '}
                          Due: {task.deadlineText}
                          {' · '}
                          <button
                            type="button"
                            onClick={() => onOpenDocument(docId)}
                            className="hover:text-white underline-offset-2 hover:underline cursor-pointer"
                          >
                            {docTitle}
                          </button>
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
