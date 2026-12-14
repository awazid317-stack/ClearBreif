import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  MessageSquareText,
  Send,
} from 'lucide-react';
import type { ChatMessage, ExplanationMode, StoredDocument } from '../types';

interface AssistantViewProps {
  documents: StoredDocument[];
  activeDocument: StoredDocument | null;
  onSelectDocument: (docId: string) => void;
  explanationMode: ExplanationMode;
  onChangeMode: (mode: ExplanationMode) => void;
  onSendMessage: (docId: string, question: string, mode: ExplanationMode) => Promise<void>;
  isSending: boolean;
  errorMessage: string | null;
  onClearError: () => void;
  onGoToDashboard: () => void;
}

const SUGGESTED_QUESTIONS = [
  'What exactly do I need to do?',
  'Is there any payment required?',
  'What is my last date?',
  'Explain this document in simple Hindi.',
  'What happens if I miss the deadline?',
  'Are there any potential warning signs or missing details?',
];

export function AssistantView({
  documents,
  activeDocument,
  onSelectDocument,
  explanationMode,
  onChangeMode,
  onSendMessage,
  isSending,
  errorMessage,
  onClearError,
  onGoToDashboard,
}: AssistantViewProps) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeDocument?.chatHistory.length, isSending]);

  if (documents.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#0F1623] p-12 text-center">
        <MessageSquareText className="mx-auto h-10 w-10 text-[#64748B]" aria-hidden="true" />
        <h2 className="mt-4 font-display text-lg font-semibold text-white">
          Upload a document to start asking questions
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#94A3B8]">
          Every answer in the AI Assistant is grounded strictly in the document you select.
          When information is missing, it explicitly tells you.
        </p>
        <button
          type="button"
          onClick={onGoToDashboard}
          className="mt-6 rounded-lg bg-[#5B7CFA] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4B6CF0] cursor-pointer"
        >
          Upload a Document
        </button>
      </div>
    );
  }

  const doc = activeDocument || documents[0];
  const messages: ChatMessage[] = doc.chatHistory;

  const handleAsk = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;
    onClearError();
    setInput('');
    await onSendMessage(doc.id, trimmed, explanationMode);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleAsk(input);
  };

  return (
    <div className="flex h-[calc(100vh-140px)] min-h-[540px] flex-col space-y-5">
      {/* Header & document selector */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white">
            Ask Your Document
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Answers are grounded strictly in the selected source in English or Hinglish.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select document context"
            value={doc.id}
            onChange={(e) => {
              onClearError();
              onSelectDocument(e.target.value);
            }}
            className="rounded-lg border border-white/15 bg-[#0F1623] px-3 py-2 text-xs font-medium text-white focus:border-[#5B7CFA] focus:outline-none max-w-[260px]"
          >
            {documents.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({d.fileType})
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Reply style"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#0C1220] p-1"
          >
            {(
              [
                { id: 'simple', label: 'Simple' },
                { id: 'hinglish', label: 'Hinglish' },
                { id: 'detailed', label: 'Detailed' },
              ] as { id: ExplanationMode; label: string }[]
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChangeMode(mode.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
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
      </div>

      {/* Chat container */}
      <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0F1623]">
        <div className="border-b border-white/10 px-5 py-3 text-xs text-[#94A3B8]">
          Context: <span className="font-medium text-white">{doc.title}</span> ·{' '}
          {doc.analysis.documentType}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col justify-center">
              <p className="text-sm font-medium text-white">
                Suggested questions for “{doc.title}”
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Click any prompt below or ask your own question in English, Hinglish, or Hindi.
              </p>
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isSending}
                    onClick={() => handleAsk(q)}
                    className="rounded-lg border border-white/10 bg-[#090D16] px-4 py-3 text-left text-sm text-[#CBD5E1] transition-colors hover:border-[#5B7CFA]/50 hover:text-white cursor-pointer disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#5B7CFA] text-white'
                      : 'border border-white/10 bg-[#090D16] text-[#E2E8F0]'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.text}</p>

                  {msg.role === 'model' && msg.groundedStatus && (
                    <div className="mt-3 border-t border-white/10 pt-2.5 text-xs">
                      <span
                        className={
                          msg.groundedStatus === 'found'
                            ? 'text-[#34D399]'
                            : msg.groundedStatus === 'partial'
                              ? 'text-[#FBBF24]'
                              : 'text-[#94A3B8]'
                        }
                      >
                        {msg.groundedStatus === 'found'
                          ? 'Grounded in document'
                          : msg.groundedStatus === 'partial'
                            ? 'Partially specified in document'
                            : 'Not specified in document'}
                      </span>
                      {msg.supportingQuotes && msg.supportingQuotes.length > 0 && (
                        <div className="mt-2 space-y-1 text-[#94A3B8] italic">
                          {msg.supportingQuotes.map((quote, idx) => (
                            <p key={idx}>“{quote}”</p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {isSending && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#090D16] px-4 py-3 text-sm text-[#94A3B8]">
                <Loader2 className="h-4 w-4 animate-spin text-[#7CA0FF]" aria-hidden="true" />
                Checking document source…
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Inline error */}
        {errorMessage && (
          <div
            role="alert"
            className="mx-5 mb-3 flex items-start gap-2.5 rounded-lg border border-[#F87171]/35 bg-[#F87171]/10 px-3.5 py-2.5 text-xs text-[#FCA5A5]"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F87171]" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Quick suggestions bar once chat started */}
        {messages.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto border-t border-white/10 px-5 py-2.5 text-xs">
            <span className="text-[#64748B] shrink-0">Quick ask:</span>
            {SUGGESTED_QUESTIONS.slice(0, 4).map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => handleAsk(q)}
                className="text-[#93B4FF] hover:text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 border-t border-white/10 bg-[#0C1220] px-4 py-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isSending}
            placeholder="Ask about fees, deadlines, conditions, or request a Hinglish summary…"
            className="flex-1 rounded-lg border border-white/10 bg-[#090D16] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#5B7CFA] focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#5B7CFA] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4B6CF0] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
