import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Plus, X } from 'lucide-react';
import { AssistantView } from './components/AssistantView';
import { DashboardView } from './components/DashboardView';
import { DeadlinesView } from './components/DeadlinesView';
import { DocumentAnalysisView } from './components/DocumentAnalysisView';
import { HistoryView } from './components/HistoryView';
import { LandingPage } from './components/LandingPage';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import type {
  ChatMessage,
  ExplanationMode,
  PageId,
  StoredDocument,
  UploadDraft,
  UserPreferences,
} from './types';
import { analyzeDocument, askDocumentAssistant } from './utils/api';
import {
  clearAllStoredData,
  DEFAULT_PREFERENCES,
  loadDocuments,
  loadPreferences,
  prepareDocumentForStorage,
  saveDocuments,
  savePreferences,
} from './utils/storage';

const PAGE_LABELS: Record<PageId, string> = {
  landing: 'Overview',
  dashboard: 'Dashboard',
  analysis: 'Document Analysis',
  assistant: 'AI Assistant',
  deadlines: 'Deadlines',
  history: 'History',
  settings: 'Settings',
};

export default function App() {
  const [documents, setDocuments] = useState<StoredDocument[]>(() => loadDocuments());
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [activePage, setActivePage] = useState<PageId>('landing');
  const [activeDocId, setActiveDocId] = useState<string | null>(() => {
    const initial = loadDocuments();
    return initial[0]?.id ?? null;
  });
  const [explanationMode, setExplanationMode] = useState<ExplanationMode>(
    () => loadPreferences().defaultExplanationMode
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Upload & analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progressStage, setProgressStage] = useState('');
  const [progressPercent, setProgressPercent] = useState(0);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [pendingSampleId, setPendingSampleId] = useState<string | null>(null);

  // Chat state
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Non-blocking storage warning toast
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  // Keep original session binary payloads in memory so large PDFs/images remain available to follow-up Q&A
  const sessionFilesRef = useRef<Map<string, string>>(new Map());

  const persistDocuments = useCallback((nextDocs: StoredDocument[]) => {
    setDocuments(nextDocs);
    const result = saveDocuments(nextDocs);
    if (result.warning) {
      setStorageWarning(result.warning);
    }
  }, []);

  useEffect(() => {
    savePreferences(preferences);
  }, [preferences]);

  const activeDocument = useMemo(() => {
    if (!activeDocId) return documents[0] ?? null;
    return documents.find((d) => d.id === activeDocId) ?? documents[0] ?? null;
  }, [documents, activeDocId]);

  const openTaskCount = useMemo(() => {
    let count = 0;
    for (const doc of documents) {
      for (const task of doc.analysis.actionItems) {
        if (!task.completed) count++;
      }
    }
    return count;
  }, [documents]);

  const navigate = useCallback((page: PageId) => {
    setActivePage(page);
    setChatError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenDocument = useCallback((docId: string) => {
    setActiveDocId(docId);
    setActivePage('analysis');
    setChatError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleTrySample = useCallback((sampleId: string) => {
    setPendingSampleId(sampleId);
    setActivePage('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAnalyze = useCallback(
    async (draft: UploadDraft) => {
      setIsAnalyzing(true);
      setAnalyzeError(null);
      setStorageWarning(null);
      setProgressStage('Preparing document content…');
      setProgressPercent(22);

      const ticker = window.setInterval(() => {
        setProgressPercent((prev) => (prev < 84 ? prev + 6 : prev));
      }, 650);

      try {
        setProgressStage('Extracting facts, risks, and action items with Gemini…');
        setProgressPercent(42);

        const { analysis } = await analyzeDocument({
          title: draft.title,
          sourceType: draft.sourceType,
          mimeType: draft.mimeType,
          base64Data: draft.base64Data,
          textContent: draft.textContent,
          defaultMode: preferences.defaultExplanationMode,
        });

        setProgressStage('Saving structured analysis…');
        setProgressPercent(94);

        const docId = `doc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        if (draft.base64Data) {
          sessionFilesRef.current.set(docId, draft.base64Data);
        }

        const newDoc: StoredDocument = prepareDocumentForStorage({
          id: docId,
          title: draft.title,
          fileName: draft.fileName,
          fileType: draft.fileType,
          mimeType: draft.mimeType,
          sourceType: draft.sourceType,
          fileSizeBytes: draft.fileSizeBytes,
          uploadedAt: new Date().toISOString(),
          textContent: draft.textContent,
          previewDataUrl: draft.previewDataUrl,
          analysis,
          chatHistory: [],
        });

        const nextDocs = [newDoc, ...documents];
        persistDocuments(nextDocs);
        setActiveDocId(docId);
        setExplanationMode(preferences.defaultExplanationMode);
        setProgressPercent(100);
        setActivePage('analysis');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to analyze this document. Please try again.';
        setAnalyzeError(msg);
      } finally {
        window.clearInterval(ticker);
        setIsAnalyzing(false);
        setProgressStage('');
        setProgressPercent(0);
      }
    },
    [documents, persistDocuments, preferences.defaultExplanationMode]
  );

  const handleToggleTask = useCallback(
    (docId: string, taskId: string) => {
      const nextDocs = documents.map((doc) => {
        if (doc.id !== docId) return doc;
        return {
          ...doc,
          analysis: {
            ...doc.analysis,
            actionItems: doc.analysis.actionItems.map((task) => {
              if (task.id !== taskId) return task;
              const nextCompleted = !task.completed;
              return {
                ...task,
                completed: nextCompleted,
                completedAt: nextCompleted ? new Date().toISOString() : undefined,
              };
            }),
          },
        };
      });
      persistDocuments(nextDocs);
    },
    [documents, persistDocuments]
  );

  const handleDeleteDocument = useCallback(
    (docId: string) => {
      sessionFilesRef.current.delete(docId);
      const nextDocs = documents.filter((d) => d.id !== docId);
      persistDocuments(nextDocs);
      if (activeDocId === docId) {
        setActiveDocId(nextDocs[0]?.id ?? null);
        if (activePage === 'analysis') {
          setActivePage(nextDocs.length > 0 ? 'history' : 'dashboard');
        }
      }
    },
    [activeDocId, activePage, documents, persistDocuments]
  );

  const handleSendChat = useCallback(
    async (docId: string, question: string, mode: ExplanationMode) => {
      const targetDoc = documents.find((d) => d.id === docId);
      if (!targetDoc) return;

      const userMsg: ChatMessage = {
        id: `msg_${Date.now().toString(36)}_u`,
        role: 'user',
        text: question,
        timestamp: new Date().toISOString(),
        mode,
      };

      const withUser = documents.map((d) =>
        d.id === docId ? { ...d, chatHistory: [...d.chatHistory, userMsg] } : d
      );
      persistDocuments(withUser);
      setIsSendingChat(true);
      setChatError(null);

      try {
        const base64Data =
          sessionFilesRef.current.get(docId) ||
          (targetDoc.sourceType === 'file' ? targetDoc.previewDataUrl : undefined);

        const result = await askDocumentAssistant({
          document: targetDoc,
          base64Data,
          history: targetDoc.chatHistory,
          question,
          explanationMode: mode,
        });

        const botMsg: ChatMessage = {
          id: `msg_${Date.now().toString(36)}_m`,
          role: 'model',
          text: result.answer,
          timestamp: new Date().toISOString(),
          groundedStatus: result.groundedStatus,
          supportingQuotes: result.supportingQuotes,
          mode,
        };

        setDocuments((current) => {
          const updated = current.map((d) =>
            d.id === docId ? { ...d, chatHistory: [...d.chatHistory, botMsg] } : d
          );
          saveDocuments(updated);
          return updated;
        });
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to get an answer from the document assistant.';
        setChatError(msg);
      } finally {
        setIsSendingChat(false);
      }
    },
    [documents, persistDocuments]
  );

  const handleUpdatePreferences = useCallback((next: UserPreferences) => {
    setPreferences(next);
    setExplanationMode(next.defaultExplanationMode);
  }, []);

  const handleClearAllData = useCallback(() => {
    sessionFilesRef.current.clear();
    clearAllStoredData();
    setDocuments([]);
    setPreferences(DEFAULT_PREFERENCES);
    setExplanationMode(DEFAULT_PREFERENCES.defaultExplanationMode);
    setActiveDocId(null);
    setStorageWarning(null);
  }, []);

  if (activePage === 'landing') {
    return (
      <LandingPage
        onGetStarted={() => navigate('dashboard')}
        onTrySample={handleTrySample}
        savedCount={documents.length}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#090D16] text-[#F1F5F9]">
      <Sidebar
        activePage={activePage}
        onNavigate={navigate}
        hasActiveDoc={Boolean(activeDocument)}
        openTaskCount={openTaskCount}
        docCount={documents.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-[248px]">
        {/* Workspace contextual top bar */}
        <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-white/10 bg-[#090D16]/90 px-5 py-3.5 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-white/5 hover:text-white lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#64748B] whitespace-nowrap">
                ClearBrief AI
              </span>
              <span className="hidden sm:inline text-[#475569]" aria-hidden="true">
                /
              </span>
              <span className="truncate font-medium text-white">
                {PAGE_LABELS[activePage]}
              </span>
            </div>
          </div>

          {activePage !== 'dashboard' && (
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#5B7CFA] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4B6CF0] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Analysis
            </button>
          )}
        </header>

        {/* Storage notice banner if browser quota trimmed a preview */}
        {storageWarning && (
          <div className="mx-5 mt-4 flex items-start justify-between gap-3 rounded-lg border border-[#FBBF24]/30 bg-[#FBBF24]/10 px-4 py-3 text-xs text-[#FDE68A] lg:mx-8">
            <p>{storageWarning}</p>
            <button
              type="button"
              onClick={() => setStorageWarning(null)}
              aria-label="Dismiss notice"
              className="text-[#FDE68A] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Main page viewport */}
        <main className="mx-auto w-full max-w-[1240px] flex-1 px-5 py-7 lg:px-8 lg:py-8">
          {activePage === 'dashboard' && (
            <DashboardView
              documents={documents}
              onAnalyze={handleAnalyze}
              isAnalyzing={isAnalyzing}
              progressStage={progressStage}
              progressPercent={progressPercent}
              errorMessage={analyzeError}
              onClearError={() => setAnalyzeError(null)}
              onOpenDocument={handleOpenDocument}
              onToggleTask={handleToggleTask}
              onNavigateDeadlines={() => navigate('deadlines')}
              onNavigateHistory={() => navigate('history')}
              initialSampleId={pendingSampleId}
              onConsumeSample={() => setPendingSampleId(null)}
            />
          )}

          {activePage === 'analysis' && (
            <DocumentAnalysisView
              document={activeDocument}
              explanationMode={explanationMode}
              onChangeMode={setExplanationMode}
              onToggleTask={handleToggleTask}
              onAskAssistant={() => navigate('assistant')}
              onDeleteDocument={handleDeleteDocument}
              onBackToDashboard={() => navigate('dashboard')}
            />
          )}

          {activePage === 'assistant' && (
            <AssistantView
              documents={documents}
              activeDocument={activeDocument}
              onSelectDocument={(id) => setActiveDocId(id)}
              explanationMode={explanationMode}
              onChangeMode={setExplanationMode}
              onSendMessage={handleSendChat}
              isSending={isSendingChat}
              errorMessage={chatError}
              onClearError={() => setChatError(null)}
              onGoToDashboard={() => navigate('dashboard')}
            />
          )}

          {activePage === 'deadlines' && (
            <DeadlinesView
              documents={documents}
              onOpenDocument={handleOpenDocument}
              onToggleTask={handleToggleTask}
              onGoToDashboard={() => navigate('dashboard')}
            />
          )}

          {activePage === 'history' && (
            <HistoryView
              documents={documents}
              onOpenDocument={handleOpenDocument}
              onDeleteDocument={handleDeleteDocument}
              onGoToDashboard={() => navigate('dashboard')}
            />
          )}

          {activePage === 'settings' && (
            <SettingsView
              preferences={preferences}
              onUpdatePreferences={handleUpdatePreferences}
              documents={documents}
              onClearAllData={handleClearAllData}
            />
          )}
        </main>
      </div>
    </div>
  );
}
