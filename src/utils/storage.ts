import type { StoredDocument, UserPreferences } from '../types';

const DOCS_STORAGE_KEY = 'clearbrief_documents_v1';
const PREFS_STORAGE_KEY = 'clearbrief_preferences_v1';
const MAX_INLINE_PREVIEW_CHARS = 700_000; // ~500KB binary safe for localStorage

export const DEFAULT_PREFERENCES: UserPreferences = {
  language: 'english',
  defaultExplanationMode: 'simple',
  compactMode: false,
};

export function loadDocuments(): StoredDocument[] {
  try {
    const raw = localStorage.getItem(DOCS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDocuments(docs: StoredDocument[]): { ok: boolean; warning?: string } {
  try {
    localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(docs));
    return { ok: true };
  } catch {
    // Strip large preview data URLs so structured analyses and task progress always persist
    try {
      const stripped = docs.map((doc) => {
        if (doc.previewDataUrl && doc.previewDataUrl.length > 20_000) {
          return { ...doc, previewDataUrl: undefined, previewOmitted: true };
        }
        return doc;
      });
      localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(stripped));
      return {
        ok: true,
        warning: 'Browser storage was nearly full, so a large file preview was not cached locally. Your full analysis, tasks, and chat remain saved.',
      };
    } catch {
      return {
        ok: false,
        warning: 'Could not save to browser storage because the storage quota is full. Delete older documents in History or Settings.',
      };
    }
  }
}

export function prepareDocumentForStorage(doc: StoredDocument): StoredDocument {
  if (doc.previewDataUrl && doc.previewDataUrl.length > MAX_INLINE_PREVIEW_CHARS) {
    return {
      ...doc,
      previewDataUrl: undefined,
      previewOmitted: true,
    };
  }
  return doc;
}

export function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      language:
        parsed.language === 'hinglish' || parsed.language === 'hindi' || parsed.language === 'english'
          ? parsed.language
          : 'english',
      defaultExplanationMode:
        parsed.defaultExplanationMode === 'simple' ||
        parsed.defaultExplanationMode === 'hinglish' ||
        parsed.defaultExplanationMode === 'detailed'
          ? parsed.defaultExplanationMode
          : 'simple',
      compactMode: Boolean(parsed.compactMode),
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors for tiny preferences object
  }
}

export function clearAllStoredData(): void {
  try {
    localStorage.removeItem(DOCS_STORAGE_KEY);
    localStorage.removeItem(PREFS_STORAGE_KEY);
  } catch {
    // Ignore errors
  }
}

export function estimateStorageBytes(): number {
  try {
    const docsLen = (localStorage.getItem(DOCS_STORAGE_KEY) || '').length;
    const prefsLen = (localStorage.getItem(PREFS_STORAGE_KEY) || '').length;
    return (docsLen + prefsLen) * 2; // UTF-16 byte estimate
  } catch {
    return 0;
  }
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatShortDate(isoOrTimestamp: string): string {
  if (!isoOrTimestamp) return 'Not specified';
  // Handle pure YYYY-MM-DD in local time without UTC shift
  const dateOnlyMatch = isoOrTimestamp.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const date = dateOnlyMatch
    ? new Date(Number(dateOnlyMatch[1]), Number(dateOnlyMatch[2]) - 1, Number(dateOnlyMatch[3]))
    : new Date(isoOrTimestamp);
  if (Number.isNaN(date.getTime())) return isoOrTimestamp;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getDaysUntil(isoDate: string): number | null {
  if (!isoDate) return null;
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function getRelativeDeadlineLabel(isoDate: string): {
  label: string;
  tone: 'overdue' | 'soon' | 'upcoming' | 'none';
} {
  const days = getDaysUntil(isoDate);
  if (days === null) return { label: 'Date unparsed', tone: 'none' };
  if (days < 0) return { label: `${Math.abs(days)}d overdue`, tone: 'overdue' };
  if (days === 0) return { label: 'Due today', tone: 'soon' };
  if (days === 1) return { label: 'Due tomorrow', tone: 'soon' };
  if (days <= 7) return { label: `In ${days} days`, tone: 'soon' };
  return { label: `In ${days} days`, tone: 'upcoming' };
}

export function exportDocumentsJson(docs: StoredDocument[]): void {
  const blob = new Blob([JSON.stringify(docs, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `clearbrief-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
