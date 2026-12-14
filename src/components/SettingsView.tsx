import { useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import type { ExplanationMode, StoredDocument, UserPreferences } from '../types';
import {
  estimateStorageBytes,
  exportDocumentsJson,
  formatFileSize,
} from '../utils/storage';

interface SettingsViewProps {
  preferences: UserPreferences;
  onUpdatePreferences: (next: UserPreferences) => void;
  documents: StoredDocument[];
  onClearAllData: () => void;
}

export function SettingsView({
  preferences,
  onUpdatePreferences,
  documents,
  onClearAllData,
}: SettingsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const storageBytes = estimateStorageBytes();

  const handleExport = () => {
    exportDocumentsJson(documents);
    setNotice('Exported your saved analyses as a JSON backup file.');
  };

  const handleConfirmClear = () => {
    onClearAllData();
    setConfirmClear(false);
    setNotice('All saved documents and preferences were cleared from this browser.');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white">Settings</h1>
        <p className="mt-1.5 text-sm text-[#94A3B8]">
          Customize your default explanation style and manage locally stored documents.
        </p>
      </div>

      {notice && (
        <div className="rounded-lg border border-[#34D399]/30 bg-[#34D399]/10 px-4 py-3 text-sm text-[#A7F3D0]">
          {notice}
        </div>
      )}

      {/* Language & explanation preferences */}
      <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6 space-y-6">
        <div className="border-b border-white/10 pb-4">
          <h2 className="font-display text-base font-semibold text-white">
            Language &amp; explanation preferences
          </h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Choose how ClearBrief AI presents summaries and replies by default.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="pref-language" className="block text-xs font-medium text-[#CBD5E1]">
              Preferred language
            </label>
            <select
              id="pref-language"
              value={preferences.language}
              onChange={(e) => {
                const language = e.target.value as UserPreferences['language'];
                const nextMode: ExplanationMode =
                  language === 'hinglish' || language === 'hindi'
                    ? 'hinglish'
                    : preferences.defaultExplanationMode;
                onUpdatePreferences({
                  ...preferences,
                  language,
                  defaultExplanationMode: nextMode,
                });
              }}
              className="mt-2 w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2.5 text-sm text-white focus:border-[#5B7CFA] focus:outline-none"
            >
              <option value="english">English</option>
              <option value="hinglish">Hinglish (Roman Hindi + English)</option>
              <option value="hindi">Simple Hindi / Hinglish</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-mode" className="block text-xs font-medium text-[#CBD5E1]">
              Default explanation mode
            </label>
            <select
              id="pref-mode"
              value={preferences.defaultExplanationMode}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  defaultExplanationMode: e.target.value as ExplanationMode,
                })
              }
              className="mt-2 w-full rounded-lg border border-white/15 bg-[#090D16] px-3.5 py-2.5 text-sm text-white focus:border-[#5B7CFA] focus:outline-none"
            >
              <option value="simple">Simple English</option>
              <option value="hinglish">Hinglish</option>
              <option value="detailed">Detailed Explanation</option>
            </select>
          </div>
        </div>
      </section>

      {/* Local storage & data management */}
      <section className="rounded-xl border border-white/10 bg-[#0F1623] p-6 space-y-5">
        <div className="border-b border-white/10 pb-4">
          <h2 className="font-display text-base font-semibold text-white">Data management</h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Saved documents, extracted tasks, and chat threads are persisted in your browser’s
            local storage only.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
          <div>
            <p className="font-medium text-white">Local storage usage</p>
            <p className="mt-0.5 text-xs text-[#94A3B8] tabular-nums">
              {documents.length} saved document{documents.length === 1 ? '' : 's'} ·{' '}
              {formatFileSize(storageBytes)} estimated
            </p>
          </div>
          <button
            type="button"
            disabled={documents.length === 0}
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export JSON backup
          </button>
        </div>

        <div className="border-t border-white/10 pt-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-white">Clear all saved data</p>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Permanently removes every document analysis, task checklist, and chat thread from
              this browser.
            </p>
          </div>

          {!confirmClear ? (
            <button
              type="button"
              disabled={documents.length === 0}
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[#F87171]/35 bg-[#F87171]/10 px-4 py-2 text-xs font-medium text-[#FCA5A5] transition-colors hover:bg-[#F87171]/20 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete all data
            </button>
          ) : (
            <div className="inline-flex items-center gap-3">
              <button
                type="button"
                onClick={handleConfirmClear}
                className="rounded-lg bg-[#DC2626] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
              >
                Confirm delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="text-xs text-[#94A3B8] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
