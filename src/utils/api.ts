import type {
  ActionItem,
  ChatMessage,
  DocumentAnalysis,
  DocumentDate,
  ExplanationMode,
  RiskIndicator,
  SourceType,
  StoredDocument,
} from '../types';

function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeAnalysis(raw: Partial<DocumentAnalysis>): DocumentAnalysis {
  const importantDates: DocumentDate[] = (raw.importantDates ?? []).map((d) => ({
    id: createId('date'),
    label: d.label || 'Important Date',
    dateText: d.dateText || 'Not specified in document',
    isoDate: d.isoDate || '',
    isDeadline: Boolean(d.isDeadline),
    note: d.note || '',
  }));

  const actionItems: ActionItem[] = (raw.actionItems ?? []).map((a) => ({
    id: createId('task'),
    title: a.title || 'Review document',
    description: a.description || '',
    priority: a.priority === 'High' || a.priority === 'Medium' || a.priority === 'Low' ? a.priority : 'Medium',
    deadlineText: a.deadlineText || 'Not specified in document',
    isoDate: a.isoDate || '',
    sourceQuote: a.sourceQuote || '',
    completed: false,
  }));

  const riskIndicators: RiskIndicator[] = (raw.riskIndicators ?? []).map((r) => ({
    id: createId('risk'),
    title: r.title || 'Item to verify',
    severity:
      r.severity === 'potential-warning' || r.severity === 'needs-review' || r.severity === 'info'
        ? r.severity
        : 'needs-review',
    category: r.category || 'General Review',
    explanation: r.explanation || '',
    supportingText: r.supportingText || 'Not specified in document',
    recommendation: r.recommendation || 'Verify directly with the issuing organization.',
  }));

  return {
    documentType: raw.documentType || 'General Document',
    mainPurpose: raw.mainPurpose || 'Not specified in document',
    explanations: {
      simpleEnglish: raw.explanations?.simpleEnglish || 'Not specified in document',
      hinglish: raw.explanations?.hinglish || 'Is document ki detailed summary available nahi hai.',
      detailed: raw.explanations?.detailed || 'Not specified in document',
    },
    extractedFacts: raw.extractedFacts ?? [],
    importantInformation: raw.importantInformation ?? [],
    importantDates,
    financialAmounts: raw.financialAmounts ?? [],
    eligibilityRequirements: raw.eligibilityRequirements ?? ['Not specified in document'],
    importantConditions: raw.importantConditions ?? [],
    actionItems,
    riskIndicators,
    missingInformation: raw.missingInformation ?? [],
    extractedTextSummary: raw.extractedTextSummary || '',
  };
}

export async function checkApiHealth(): Promise<{ ok: boolean; model: string; configured: boolean }> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error('Could not reach the ClearBrief backend server.');
  }
  return res.json();
}

export async function analyzeDocument(payload: {
  title: string;
  sourceType: SourceType;
  mimeType?: string;
  base64Data?: string;
  textContent?: string;
  defaultMode?: ExplanationMode;
}): Promise<{ analysis: DocumentAnalysis; model: string }> {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({ error: 'Failed to parse server response.' }));
  if (!res.ok) {
    throw new Error(data.error || `Document analysis failed (HTTP ${res.status}).`);
  }

  return {
    analysis: normalizeAnalysis(data.analysis),
    model: data.model,
  };
}

export function buildAnalysisSummaryForChat(doc: StoredDocument): string {
  const a = doc.analysis;
  const sections = [
    `Title: ${doc.title}`,
    `Document Type: ${a.documentType}`,
    `Purpose: ${a.mainPurpose}`,
    `Summary (Simple English): ${a.explanations.simpleEnglish}`,
    `Detailed Analysis: ${a.explanations.detailed}`,
    `Extracted Facts:\n${a.extractedFacts.map((f) => `- ${f.label}: ${f.value} (${f.classification})`).join('\n')}`,
    `Important Dates:\n${a.importantDates.map((d) => `- ${d.label}: ${d.dateText} (${d.isoDate || 'unparsed'}) — ${d.note}`).join('\n')}`,
    `Financial Amounts:\n${a.financialAmounts.map((m) => `- ${m.label}: ${m.amount} (${m.required}) | Quote: "${m.sourceQuote}"`).join('\n')}`,
    `Eligibility:\n${a.eligibilityRequirements.map((e) => `- ${e}`).join('\n')}`,
    `Conditions:\n${a.importantConditions.map((c) => `- ${c}`).join('\n')}`,
    `Action Items:\n${a.actionItems.map((t) => `- [${t.priority}] ${t.title} (Due: ${t.deadlineText}): ${t.description}`).join('\n')}`,
    `Risk Indicators:\n${a.riskIndicators.map((r) => `- [${r.severity}] ${r.title}: ${r.explanation} | Quote: "${r.supportingText}"`).join('\n')}`,
    `Missing Information:\n${a.missingInformation.map((m) => `- ${m}`).join('\n')}`,
    a.extractedTextSummary ? `Source Excerpt:\n${a.extractedTextSummary}` : '',
  ];
  return sections.filter(Boolean).join('\n\n').slice(0, 29_000);
}

export async function askDocumentAssistant(payload: {
  document: StoredDocument;
  base64Data?: string;
  history: ChatMessage[];
  question: string;
  explanationMode: ExplanationMode;
}): Promise<{
  answer: string;
  groundedStatus: 'found' | 'partial' | 'not_specified';
  supportingQuotes: string[];
}> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      documentTitle: payload.document.title,
      sourceType: payload.document.sourceType,
      mimeType: payload.document.mimeType,
      base64Data: payload.base64Data,
      textContent: payload.document.textContent,
      analysisSummary: buildAnalysisSummaryForChat(payload.document),
      messages: payload.history.map((m) => ({ role: m.role, text: m.text })),
      question: payload.question,
      explanationMode: payload.explanationMode,
    }),
  });

  const data = await res.json().catch(() => ({ error: 'Failed to parse server response.' }));
  if (!res.ok) {
    throw new Error(data.error || `Assistant request failed (HTTP ${res.status}).`);
  }

  return {
    answer: data.answer || 'Not specified in document.',
    groundedStatus:
      data.groundedStatus === 'found' ||
      data.groundedStatus === 'partial' ||
      data.groundedStatus === 'not_specified'
        ? data.groundedStatus
        : 'partial',
    supportingQuotes: Array.isArray(data.supportingQuotes) ? data.supportingQuotes : [],
  };
}
