export type ExplanationMode = 'simple' | 'hinglish' | 'detailed';

export type TaskPriority = 'High' | 'Medium' | 'Low';

export type RiskSeverity = 'potential-warning' | 'needs-review' | 'info';

export type SourceType = 'file' | 'text' | 'email';

export type PageId =
  | 'landing'
  | 'dashboard'
  | 'analysis'
  | 'assistant'
  | 'deadlines'
  | 'history'
  | 'settings';

export interface ExtractedFact {
  label: string;
  value: string;
  classification: 'verified' | 'unknown';
}

export interface DocumentDate {
  id: string;
  label: string;
  dateText: string;
  isoDate: string; // YYYY-MM-DD or empty string if unspecified
  isDeadline: boolean;
  note: string;
}

export interface FinancialItem {
  label: string;
  amount: string;
  currencyOrContext: string;
  required: string;
  sourceQuote: string;
}

export interface ActionItem {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  deadlineText: string;
  isoDate: string; // YYYY-MM-DD or empty string
  sourceQuote: string;
  completed: boolean;
  completedAt?: string;
}

export interface RiskIndicator {
  id: string;
  title: string;
  severity: RiskSeverity;
  category: string;
  explanation: string;
  supportingText: string;
  recommendation: string;
}

export interface DocumentAnalysis {
  documentType: string;
  mainPurpose: string;
  explanations: {
    simpleEnglish: string;
    hinglish: string;
    detailed: string;
  };
  extractedFacts: ExtractedFact[];
  importantInformation: string[];
  importantDates: DocumentDate[];
  financialAmounts: FinancialItem[];
  eligibilityRequirements: string[];
  importantConditions: string[];
  actionItems: ActionItem[];
  riskIndicators: RiskIndicator[];
  missingInformation: string[];
  extractedTextSummary: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  groundedStatus?: 'found' | 'partial' | 'not_specified';
  supportingQuotes?: string[];
  mode?: ExplanationMode;
}

export interface StoredDocument {
  id: string;
  title: string;
  fileName: string;
  fileType: string; // e.g., "PDF", "PNG", "JPG", "Email", "Pasted Text"
  mimeType: string;
  sourceType: SourceType;
  fileSizeBytes: number;
  uploadedAt: string; // ISO timestamp
  textContent?: string;
  // Optional inline preview data URL for small images/PDFs persisted cautiously in localStorage
  previewDataUrl?: string;
  previewOmitted?: boolean;
  analysis: DocumentAnalysis;
  chatHistory: ChatMessage[];
}

export interface UserPreferences {
  language: 'english' | 'hinglish' | 'hindi';
  defaultExplanationMode: ExplanationMode;
  compactMode: boolean;
}

export interface UploadDraft {
  title: string;
  fileName: string;
  fileType: string;
  mimeType: string;
  sourceType: SourceType;
  fileSizeBytes: number;
  base64Data?: string;
  textContent?: string;
  previewDataUrl?: string;
}
