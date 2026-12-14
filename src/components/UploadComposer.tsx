import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mail,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { SAMPLE_DOCUMENTS } from '../data/samples';
import type { SourceType, UploadDraft } from '../types';
import { formatFileSize } from '../utils/storage';

interface UploadComposerProps {
  onAnalyze: (draft: UploadDraft) => Promise<void>;
  isAnalyzing: boolean;
  progressStage: string;
  progressPercent: number;
  errorMessage: string | null;
  onClearError: () => void;
  initialSampleId?: string | null;
  onConsumeSample?: () => void;
}

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const ACCEPTED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/jpg', 'image/png']);

function inferFileTypeLabel(mime: string, name: string): string {
  const lower = mime.toLowerCase();
  if (lower === 'application/pdf' || name.toLowerCase().endsWith('.pdf')) return 'PDF';
  if (lower === 'image/png' || name.toLowerCase().endsWith('.png')) return 'PNG';
  if (lower === 'image/jpeg' || lower === 'image/jpg' || /\.(jpe?g)$/i.test(name)) return 'JPG';
  return 'FILE';
}

export function UploadComposer({
  onAnalyze,
  isAnalyzing,
  progressStage,
  progressPercent,
  errorMessage,
  onClearError,
  initialSampleId,
  onConsumeSample,
}: UploadComposerProps) {
  const [activeTab, setActiveTab] = useState<SourceType>('file');
  const [title, setTitle] = useState('');
  const [textContent, setTextContent] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    mimeType: string;
    fileType: string;
    size: number;
    base64Data: string;
    previewDataUrl: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!initialSampleId) return;
    const match = SAMPLE_DOCUMENTS.find((s) => s.id === initialSampleId);
    if (match) {
      setActiveTab(match.sourceType);
      setTitle(match.title);
      setTextContent(match.content);
      setSelectedFile(null);
      setLocalError(null);
      onClearError();
    }
    onConsumeSample?.();
  }, [initialSampleId, onClearError, onConsumeSample]);

  const handleLoadSample = (sampleId: string) => {
    const match = SAMPLE_DOCUMENTS.find((s) => s.id === sampleId);
    if (!match) return;
    setActiveTab(match.sourceType);
    setTitle(match.title);
    setTextContent(match.content);
    setSelectedFile(null);
    setLocalError(null);
    onClearError();
  };

  const processFile = (file: File) => {
    setLocalError(null);
    onClearError();

    const mime = file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : '');
    const extAllowed = /\.(pdf|jpe?g|png)$/i.test(file.name);
    if (!ACCEPTED_TYPES.has(mime.toLowerCase()) && !extAllowed) {
      setLocalError(
        `Unsupported file format (${file.name}). Please upload a PDF, JPG, or PNG file.`
      );
      return;
    }

    if (file.size === 0) {
      setLocalError('This file is empty. Please choose a valid document or image.');
      return;
    }

    if (file.size > MAX_BYTES) {
      setLocalError(
        `File size (${formatFileSize(file.size)}) exceeds the 10 MB limit. Please upload a smaller file.`
      );
      return;
    }

    const normalizedMime =
      mime.toLowerCase() === 'image/jpg'
        ? 'image/jpeg'
        : mime ||
          (file.name.toLowerCase().endsWith('.png')
            ? 'image/png'
            : file.name.toLowerCase().endsWith('.pdf')
              ? 'application/pdf'
              : 'image/jpeg');

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setLocalError('Could not read the selected file. Please try again.');
        return;
      }
      setSelectedFile({
        name: file.name,
        mimeType: normalizedMime,
        fileType: inferFileTypeLabel(normalizedMime, file.name),
        size: file.size,
        base64Data: dataUrl,
        previewDataUrl: dataUrl,
      });
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' '));
      }
    };
    reader.onerror = () => {
      setLocalError('Failed to read the file from your device.');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setActiveTab('file');
      processFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();

    if (activeTab === 'file') {
      if (!selectedFile) {
        setLocalError('Please select or drop a PDF, JPG, or PNG file first.');
        return;
      }
      await onAnalyze({
        title: title.trim() || selectedFile.name,
        fileName: selectedFile.name,
        fileType: selectedFile.fileType,
        mimeType: selectedFile.mimeType,
        sourceType: 'file',
        fileSizeBytes: selectedFile.size,
        base64Data: selectedFile.base64Data,
        previewDataUrl: selectedFile.previewDataUrl,
      });
      return;
    }

    const trimmed = textContent.trim();
    if (trimmed.length < 15) {
      setLocalError('Please paste at least 15 characters of text or email content.');
      return;
    }

    const defaultLabel = activeTab === 'email' ? 'Pasted Email Notice' : 'Pasted Document';
    const docTitle = title.trim() || defaultLabel;
    await onAnalyze({
      title: docTitle,
      fileName: activeTab === 'email' ? `${docTitle}.eml` : `${docTitle}.txt`,
      fileType: activeTab === 'email' ? 'Email' : 'Text',
      mimeType: 'text/plain',
      sourceType: activeTab,
      fileSizeBytes: new Blob([trimmed]).size,
      textContent: trimmed,
    });
  };

  const activeError = localError || errorMessage;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-white/10 bg-[#0F1623] p-6"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Analyze a new document
          </h2>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Upload a PDF or image, or paste a notice or email thread.
          </p>
        </div>

        {/* Segmented input mode control */}
        <div
          role="tablist"
          aria-label="Document input method"
          className="inline-flex items-center gap-1 rounded-lg bg-[#090D16] p-1 border border-white/10 self-start sm:self-auto"
        >
          {(
            [
              { id: 'file', label: 'Upload file' },
              { id: 'email', label: 'Paste email' },
              { id: 'text', label: 'Paste text' },
            ] as { id: SourceType; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setLocalError(null);
                onClearError();
              }}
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
      </div>

      {/* Document title */}
      <div className="mt-5">
        <label htmlFor="doc-title-input" className="block text-xs font-medium text-[#CBD5E1]">
          Document title
        </label>
        <input
          id="doc-title-input"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={isAnalyzing}
          placeholder={
            activeTab === 'email'
              ? 'e.g., Internship Offer Email'
              : activeTab === 'text'
                ? 'e.g., Scholarship Renewal Notice'
                : 'Auto-filled from file name if left blank'
          }
          className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#090D16] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#5B7CFA] focus:outline-none disabled:opacity-60"
        />
      </div>

      {/* Input body */}
      <div className="mt-4">
        {activeTab === 'file' ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`rounded-xl border border-dashed px-6 py-8 text-center transition-colors ${
              dragActive
                ? 'border-[#5B7CFA] bg-[#5B7CFA]/10'
                : 'border-white/20 bg-[#090D16]/60 hover:border-white/30'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              className="hidden"
              disabled={isAnalyzing}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) processFile(f);
                e.target.value = '';
              }}
            />

            {!selectedFile ? (
              <div className="flex flex-col items-center">
                <UploadCloud className="h-8 w-8 text-[#7CA0FF]" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-white">
                  Drag and drop your PDF, JPG, or PNG here
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  Maximum file size 10 MB · Scanned documents and photos supported
                </p>
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/[0.08] whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  Choose file from device
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-between gap-4 sm:flex-row text-left">
                <div className="flex items-center gap-3 min-w-0">
                  {selectedFile.mimeType === 'application/pdf' ? (
                    <FileText className="h-8 w-8 shrink-0 text-[#7CA0FF]" aria-hidden="true" />
                  ) : (
                    <ImageIcon className="h-8 w-8 shrink-0 text-[#A78BFA]" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {selectedFile.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#94A3B8] tabular-nums">
                      {selectedFile.fileType} · {formatFileSize(selectedFile.size)} · Ready to analyze
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:bg-white/5 whitespace-nowrap cursor-pointer"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => setSelectedFile(null)}
                    aria-label="Remove selected file"
                    className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-white/5 hover:text-[#F87171] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <label
              htmlFor="doc-content-textarea"
              className="flex items-center justify-between text-xs font-medium text-[#CBD5E1]"
            >
              <span className="inline-flex items-center gap-1.5">
                {activeTab === 'email' ? (
                  <Mail className="h-3.5 w-3.5 text-[#7CA0FF]" aria-hidden="true" />
                ) : (
                  <FileText className="h-3.5 w-3.5 text-[#7CA0FF]" aria-hidden="true" />
                )}
                {activeTab === 'email' ? 'Email content (headers & body)' : 'Document text'}
              </span>
              <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                {textContent.length.toLocaleString()} chars
              </span>
            </label>
            <textarea
              id="doc-content-textarea"
              rows={7}
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              disabled={isAnalyzing}
              placeholder={
                activeTab === 'email'
                  ? 'Paste the full email including sender, subject, dates, and body text...'
                  : 'Paste a notice, lease clause, scholarship policy, instruction sheet, or bill text...'
              }
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#090D16] px-3.5 py-3 text-sm leading-relaxed text-white placeholder-[#64748B] focus:border-[#5B7CFA] focus:outline-none disabled:opacity-60"
            />
          </div>
        )}
      </div>

      {/* Quick sample loaders */}
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#64748B]">
        <span>Load sample text:</span>
        {SAMPLE_DOCUMENTS.map((s) => (
          <button
            key={s.id}
            type="button"
            disabled={isAnalyzing}
            onClick={() => handleLoadSample(s.id)}
            className="text-[#93B4FF] underline-offset-4 hover:text-white hover:underline whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Processing progress */}
      {isAnalyzing && (
        <div className="mt-5 rounded-lg border border-[#5B7CFA]/30 bg-[#5B7CFA]/10 p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 text-sm font-medium text-white">
              <Loader2 className="h-4 w-4 animate-spin text-[#93B4FF]" aria-hidden="true" />
              {progressStage}
            </span>
            <span className="font-mono text-xs text-[#CBD5E1] tabular-nums">
              {progressPercent}%
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#5B7CFA] to-[#8B7CF6] transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(8, progressPercent))}%` }}
            />
          </div>
        </div>
      )}

      {/* Error banner */}
      {activeError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-lg border border-[#F87171]/35 bg-[#F87171]/10 p-3.5 text-sm text-[#FCA5A5]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" aria-hidden="true" />
          <p className="leading-relaxed">{activeError}</p>
        </div>
      )}

      <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-5">
        <p className="text-xs text-[#64748B]">
          Analyzed live with Gemini multimodal intelligence. Keys stay server-side.
        </p>
        <button
          type="submit"
          disabled={isAnalyzing}
          className="inline-flex items-center gap-2 rounded-lg bg-[#5B7CFA] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4B6CF0] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isAnalyzing ? 'Analyzing…' : 'Analyze Document'}
        </button>
      </div>
    </form>
  );
}
