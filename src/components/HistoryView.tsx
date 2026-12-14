import { useMemo, useState } from 'react';
import { ArrowRight, History, Search, Trash2 } from 'lucide-react';
import type { StoredDocument } from '../types';
import { formatFileSize, formatShortDate } from '../utils/storage';

interface HistoryViewProps {
  documents: StoredDocument[];
  onOpenDocument: (docId: string) => void;
  onDeleteDocument: (docId: string) => void;
  onGoToDashboard: () => void;
}

type TypeFilter = 'All' | 'PDF' | 'Image' | 'Email' | 'Text' | 'Warnings';

export function HistoryView({
  documents,
  onOpenDocument,
  onDeleteDocument,
  onGoToDashboard,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('All');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter((doc) => {
      if (typeFilter === 'PDF' && doc.fileType !== 'PDF') return false;
      if (typeFilter === 'Image' && doc.fileType !== 'PNG' && doc.fileType !== 'JPG') return false;
      if (typeFilter === 'Email' && doc.sourceType !== 'email') return false;
      if (typeFilter === 'Text' && doc.sourceType !== 'text') return false;
      if (
        typeFilter === 'Warnings' &&
        !doc.analysis.riskIndicators.some((r) => r.severity === 'potential-warning')
      ) {
        return false;
      }

      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.analysis.documentType.toLowerCase().includes(q) ||
        doc.analysis.mainPurpose.toLowerCase().includes(q) ||
        doc.fileName.toLowerCase().includes(q)
      );
    });
  }, [documents, query, typeFilter]);

  if (documents.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#0F1623] p-12 text-center">
        <History className="mx-auto h-10 w-10 text-[#64748B]" aria-hidden="true" />
        <h2 className="mt-4 font-display text-lg font-semibold text-white">
          No saved documents yet
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#94A3B8]">
          Documents you analyze are stored locally in your browser so you can reopen summaries,
          risk notes, and task progress anytime.
        </p>
        <button
          type="button"
          onClick={onGoToDashboard}
          className="mt-6 rounded-lg bg-[#5B7CFA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4B6CF0] cursor-pointer"
        >
          Analyze your first document
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white">
          Document History
        </h1>
        <p className="mt-1.5 text-sm text-[#94A3B8]">
          Search, filter, reopen, or remove previously analyzed documents saved in local storage.
        </p>
      </div>

      {/* Search + filter toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, type, or summary…"
            className="w-full rounded-lg border border-white/10 bg-[#0F1623] pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#5B7CFA] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#0C1220] p-1">
          {(['All', 'PDF', 'Image', 'Email', 'Text', 'Warnings'] as TypeFilter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setTypeFilter(f)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                typeFilter === f
                  ? 'bg-[#1A2438] text-white'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Table list */}
      <section className="rounded-xl border border-white/10 bg-[#0F1623] overflow-hidden">
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#94A3B8]">
            No documents match your current search and filter.
          </p>
        ) : (
          <div className="divide-y divide-white/10">
            {filtered.map((doc) => {
              const total = doc.analysis.actionItems.length;
              const done = doc.analysis.actionItems.filter((t) => t.completed).length;
              const warnings = doc.analysis.riskIndicators.filter(
                (r) => r.severity === 'potential-warning'
              ).length;

              return (
                <div
                  key={doc.id}
                  className="flex flex-col justify-between gap-4 px-6 py-4 transition-colors hover:bg-white/[0.02] sm:flex-row sm:items-center"
                >
                  <button
                    type="button"
                    onClick={() => onOpenDocument(doc.id)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <p className="truncate text-sm font-semibold text-white hover:text-[#93B4FF]">
                      {doc.title}
                    </p>
                    <p className="mt-1 truncate text-xs text-[#94A3B8]">
                      {doc.analysis.documentType} · {doc.fileType} ·{' '}
                      {formatFileSize(doc.fileSizeBytes)} · {formatShortDate(doc.uploadedAt)}
                      {warnings > 0 && (
                        <span className="text-[#FBBF24]">
                          {' '}
                          · {warnings} warning{warnings > 1 ? 's' : ''}
                        </span>
                      )}
                    </p>
                  </button>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-xs text-[#CBD5E1] tabular-nums">
                      {done}/{total} tasks done
                    </span>

                    <button
                      type="button"
                      onClick={() => onOpenDocument(doc.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#93B4FF] hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      Open
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {confirmId === doc.id ? (
                      <div className="inline-flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteDocument(doc.id);
                            setConfirmId(null);
                          }}
                          className="font-semibold text-[#F87171] hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="text-[#94A3B8] hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(doc.id)}
                        aria-label={`Delete ${doc.title}`}
                        className="rounded-lg p-1.5 text-[#64748B] hover:bg-white/5 hover:text-[#F87171] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
