import { useState } from 'react';
import { CalendarClock, CalendarPlus, Check } from 'lucide-react';
import type { StoredDocument } from '../types';
import { downloadDeadlineIcs } from '../utils/ics';
import {
  formatShortDate,
  getDaysUntil,
  getRelativeDeadlineLabel,
} from '../utils/storage';

interface DeadlinesViewProps {
  documents: StoredDocument[];
  onOpenDocument: (docId: string) => void;
  onToggleTask: (docId: string, taskId: string) => void;
  onGoToDashboard: () => void;
}

type DeadlineFilter = 'upcoming' | 'overdue' | 'completed' | 'dates';

export function DeadlinesView({
  documents,
  onOpenDocument,
  onToggleTask,
  onGoToDashboard,
}: DeadlinesViewProps) {
  const [filter, setFilter] = useState<DeadlineFilter>('upcoming');

  const upcomingTasks: {
    id: string;
    docId: string;
    docTitle: string;
    title: string;
    description: string;
    deadlineText: string;
    isoDate: string;
    priority: string;
  }[] = [];

  const overdueTasks: typeof upcomingTasks = [];
  const completedTasks: {
    id: string;
    docId: string;
    docTitle: string;
    title: string;
    deadlineText: string;
    completedAt?: string;
  }[] = [];

  const importantDates: {
    id: string;
    docId: string;
    docTitle: string;
    label: string;
    dateText: string;
    isoDate: string;
    isDeadline: boolean;
    note: string;
  }[] = [];

  for (const doc of documents) {
    for (const task of doc.analysis.actionItems) {
      if (task.completed) {
        completedTasks.push({
          id: task.id,
          docId: doc.id,
          docTitle: doc.title,
          title: task.title,
          deadlineText: task.deadlineText,
          completedAt: task.completedAt,
        });
      } else {
        const days = getDaysUntil(task.isoDate);
        const entry = {
          id: task.id,
          docId: doc.id,
          docTitle: doc.title,
          title: task.title,
          description: task.description,
          deadlineText: task.deadlineText,
          isoDate: task.isoDate,
          priority: task.priority,
        };
        if (days !== null && days < 0) {
          overdueTasks.push(entry);
        } else {
          upcomingTasks.push(entry);
        }
      }
    }

    for (const d of doc.analysis.importantDates) {
      importantDates.push({
        id: d.id,
        docId: doc.id,
        docTitle: doc.title,
        label: d.label,
        dateText: d.dateText,
        isoDate: d.isoDate,
        isDeadline: d.isDeadline,
        note: d.note,
      });
    }
  }

  upcomingTasks.sort((a, b) => {
    if (a.isoDate && b.isoDate) return a.isoDate.localeCompare(b.isoDate);
    if (a.isoDate) return -1;
    if (b.isoDate) return 1;
    return 0;
  });

  overdueTasks.sort((a, b) => a.isoDate.localeCompare(b.isoDate));
  importantDates.sort((a, b) => {
    if (a.isoDate && b.isoDate) return a.isoDate.localeCompare(b.isoDate);
    if (a.isoDate) return -1;
    return 1;
  });

  if (documents.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#0F1623] p-12 text-center">
        <CalendarClock className="mx-auto h-10 w-10 text-[#64748B]" aria-hidden="true" />
        <h2 className="mt-4 font-display text-lg font-semibold text-white">
          No deadlines tracked yet
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#94A3B8]">
          Once you analyze a document, all extracted dates, deadlines, and action tasks appear
          here with one-click calendar (.ics) export.
        </p>
        <button
          type="button"
          onClick={onGoToDashboard}
          className="mt-6 rounded-lg bg-[#5B7CFA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4B6CF0] cursor-pointer"
        >
          Analyze a Document
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white">
          Deadline Intelligence
        </h1>
        <p className="mt-1.5 text-sm text-[#94A3B8]">
          Track upcoming deadlines, overdue actions, and export any date directly to your calendar.
        </p>
      </div>

      {/* Quiet summary row */}
      <div className="grid grid-cols-2 divide-x divide-y divide-white/10 rounded-xl border border-white/10 bg-[#0F1623] sm:grid-cols-4 sm:divide-y-0">
        {[
          { label: 'Upcoming tasks', value: upcomingTasks.length, tone: 'text-white' },
          { label: 'Overdue tasks', value: overdueTasks.length, tone: overdueTasks.length > 0 ? 'text-[#F87171]' : 'text-white' },
          { label: 'Completed tasks', value: completedTasks.length, tone: 'text-[#34D399]' },
          { label: 'Important dates', value: importantDates.length, tone: 'text-[#93B4FF]' },
        ].map((stat) => (
          <div key={stat.label} className="p-5">
            <p className="text-xs text-[#94A3B8]">{stat.label}</p>
            <p className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${stat.tone}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div
        role="tablist"
        aria-label="Deadline categories"
        className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#0C1220] p-1"
      >
        {(
          [
            { id: 'upcoming', label: `Upcoming (${upcomingTasks.length})` },
            { id: 'overdue', label: `Overdue (${overdueTasks.length})` },
            { id: 'completed', label: `Completed (${completedTasks.length})` },
            { id: 'dates', label: `Important Dates (${importantDates.length})` },
          ] as { id: DeadlineFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            onClick={() => setFilter(tab.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              filter === tab.id
                ? 'bg-[#1A2438] text-white'
                : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6">
        {(filter === 'upcoming' || filter === 'overdue') && (() => {
          const list = filter === 'upcoming' ? upcomingTasks : overdueTasks;
          if (list.length === 0) {
            return (
              <p className="py-10 text-center text-sm text-[#94A3B8]">
                {filter === 'overdue'
                  ? 'No overdue tasks across your saved documents.'
                  : 'No open upcoming tasks remaining.'}
              </p>
            );
          }

          return (
            <div className="divide-y divide-white/10">
              {list.map((item) => {
                const rel = item.isoDate ? getRelativeDeadlineLabel(item.isoDate) : null;
                return (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleTask(item.docId, item.id)}
                        aria-label={`Mark "${item.title}" complete`}
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-white/25 bg-[#090D16] text-transparent hover:border-[#5B7CFA] cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white">{item.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-[#94A3B8]">
                          {item.description}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B] tabular-nums">
                          <span
                            className={
                              rel?.tone === 'overdue'
                                ? 'text-[#F87171]'
                                : rel?.tone === 'soon'
                                  ? 'text-[#FBBF24]'
                                  : 'text-[#CBD5E1]'
                            }
                          >
                            {item.isoDate ? formatShortDate(item.isoDate) : item.deadlineText}
                            {rel && rel.tone !== 'none' ? ` · ${rel.label}` : ''}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.priority} priority</span>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => onOpenDocument(item.docId)}
                            className="text-[#93B4FF] hover:text-white hover:underline cursor-pointer"
                          >
                            {item.docTitle}
                          </button>
                        </div>
                      </div>
                    </div>

                    {item.isoDate && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadDeadlineIcs({
                            title: item.title,
                            isoDate: item.isoDate,
                            description: item.description,
                            documentTitle: item.docTitle,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        Export .ics
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })()}

        {filter === 'completed' &&
          (completedTasks.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#94A3B8]">
              No tasks completed yet. Check off action items in any document to track progress here.
            </p>
          ) : (
            <div className="divide-y divide-white/10">
              {completedTasks.map((item) => (
                <div key={item.id} className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onToggleTask(item.docId, item.id)}
                    aria-label={`Reopen "${item.title}"`}
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#34D399] bg-[#34D399] text-[#090D16] cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  </button>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#94A3B8] line-through">{item.title}</p>
                    <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                      {item.completedAt ? `Completed ${formatShortDate(item.completedAt)} · ` : ''}
                      <button
                        type="button"
                        onClick={() => onOpenDocument(item.docId)}
                        className="hover:text-white hover:underline cursor-pointer"
                      >
                        {item.docTitle}
                      </button>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ))}

        {filter === 'dates' &&
          (importantDates.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#94A3B8]">
              No specific dates were extracted from your saved documents.
            </p>
          ) : (
            <div className="divide-y divide-white/10">
              {importantDates.map((d) => {
                const rel = d.isoDate ? getRelativeDeadlineLabel(d.isoDate) : null;
                return (
                  <div
                    key={d.id}
                    className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">{d.label}</p>
                      <p className="mt-1 font-mono text-xs text-[#94A3B8] tabular-nums">
                        {d.dateText}
                        {d.isDeadline ? ' · Deadline' : ''}
                        {rel && rel.tone !== 'none' ? ` · ${rel.label}` : ''}
                      </p>
                      {d.note && <p className="mt-1 text-xs text-[#64748B]">{d.note}</p>}
                      <button
                        type="button"
                        onClick={() => onOpenDocument(d.docId)}
                        className="mt-1.5 text-xs text-[#93B4FF] hover:text-white hover:underline cursor-pointer"
                      >
                        {d.docTitle}
                      </button>
                    </div>
                    {d.isoDate && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadDeadlineIcs({
                            title: d.label,
                            isoDate: d.isoDate,
                            description: d.note || d.dateText,
                            documentTitle: d.docTitle,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:bg-white/5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        Export .ics
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
      </section>
    </div>
  );
}
