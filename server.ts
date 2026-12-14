import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, type Content, type Part } from '@google/genai';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB binary limit
const MAX_TEXT_CHARS = 150_000;

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

function normalizeMimeType(mime: string): string {
  const lower = mime.toLowerCase().trim();
  return lower === 'image/jpg' ? 'image/jpeg' : lower;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  if (error && typeof error === 'object' && 'statusCode' in error) {
    const statusCode = Number((error as { statusCode?: number }).statusCode || 500);
    const message = error instanceof Error ? error.message : 'Server configuration error.';
    return { status: statusCode, message };
  }

  const rawMsg = error instanceof Error ? error.message : String(error);
  const statusMatch = rawMsg.match(/\b(400|401|403|404|429|500|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;

  if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED') || status === 403) {
    return {
      status: 403,
      message:
        'The Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (rawMsg.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message:
        'Gemini API quota or rate limit exceeded. Please wait a moment and try again, or check your billing tier in Settings > Secrets.',
    };
  }
  if (rawMsg.includes('NOT_FOUND') || status === 404) {
    return {
      status: 404,
      message: `The requested Gemini model (${MODEL_NAME}) was not found or is unavailable in this environment.`,
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMsg || 'An unexpected error occurred while processing the document.',
  };
}

function validateBase64Size(base64Data: string): number {
  const clean = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  return Math.floor((clean.length * 3) / 4) - padding;
}

function stripDataUrlPrefix(base64Data: string): string {
  return base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('DEADLINE_EXCEEDED');
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

const AnalyzeRequestSchema = z.object({
  title: z.string().min(1).max(200),
  sourceType: z.enum(['file', 'text', 'email']),
  mimeType: z.string().optional(),
  base64Data: z.string().optional(),
  textContent: z.string().max(MAX_TEXT_CHARS).optional(),
  defaultMode: z.enum(['simple', 'hinglish', 'detailed']).optional(),
});

const ChatRequestSchema = z.object({
  documentTitle: z.string().min(1).max(200),
  sourceType: z.enum(['file', 'text', 'email']),
  mimeType: z.string().optional(),
  base64Data: z.string().optional(),
  textContent: z.string().max(MAX_TEXT_CHARS).optional(),
  analysisSummary: z.string().max(30_000).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        text: z.string().max(10_000),
      })
    )
    .max(40),
  question: z.string().min(1).max(4000),
  explanationMode: z.enum(['simple', 'hinglish', 'detailed']).optional(),
});

const analysisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    documentType: {
      type: Type.STRING,
      description: 'Concise document category (e.g., University Notice, Rental Lease, Internship Offer, Insurance Policy, Utility Bill, Legal Notice, Email Thread).',
    },
    mainPurpose: {
      type: Type.STRING,
      description: 'One clear sentence describing the primary purpose of this document.',
    },
    explanations: {
      type: Type.OBJECT,
      properties: {
        simpleEnglish: {
          type: Type.STRING,
          description: 'Clear, jargon-free explanation in everyday English (2-4 short paragraphs).',
        },
        hinglish: {
          type: Type.STRING,
          description: 'Friendly, clear explanation in natural Hinglish (Hindi written in Roman script mixed with simple English terms, e.g., "Is document ka main matlab yeh hai...").',
        },
        detailed: {
          type: Type.STRING,
          description: 'Comprehensive, structured explanation covering obligations, nuances, conditions, and implications in plain English.',
        },
      },
      required: ['simpleEnglish', 'hinglish', 'detailed'],
    },
    extractedFacts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          value: { type: Type.STRING, description: 'Exact value from document, or "Not specified in document" if missing.' },
          classification: {
            type: Type.STRING,
            enum: ['verified', 'unknown'],
            description: 'Use "verified" strictly when explicitly present in the document, and "unknown" when missing or unspecified.',
          },
        },
        required: ['label', 'value', 'classification'],
      },
    },
    importantInformation: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Key takeaways stated explicitly in the document.',
    },
    importantDates: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          dateText: { type: Type.STRING, description: 'Original date wording from the document.' },
          isoDate: { type: Type.STRING, description: 'Normalized YYYY-MM-DD date if unambiguously specified (including year), otherwise empty string "".' },
          isDeadline: { type: Type.BOOLEAN },
          note: { type: Type.STRING, description: 'Brief context on what happens on this date.' },
        },
        required: ['label', 'dateText', 'isoDate', 'isDeadline', 'note'],
      },
    },
    financialAmounts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          amount: { type: Type.STRING, description: 'Exact amount with currency symbol/code, or "Not specified in document".' },
          currencyOrContext: { type: Type.STRING },
          required: { type: Type.STRING, description: 'e.g., Required, Optional, Refundable Deposit, Penalty, Stipend, or Not specified in document.' },
          sourceQuote: { type: Type.STRING, description: 'Short verbatim quote from the document supporting this financial item.' },
        },
        required: ['label', 'amount', 'currencyOrContext', 'required', 'sourceQuote'],
      },
    },
    eligibilityRequirements: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Explicit eligibility criteria. If none stated, return ["Not specified in document"].',
    },
    importantConditions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Terms, restrictions, penalties, or special conditions explicitly stated.',
    },
    actionItems: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Short action-oriented task title (imperative verb).' },
          description: { type: Type.STRING, description: 'Specific step-by-step guidance based strictly on the document.' },
          priority: { type: Type.STRING, enum: ['High', 'Medium', 'Low'] },
          deadlineText: { type: Type.STRING, description: 'Exact deadline wording or "Not specified in document".' },
          isoDate: { type: Type.STRING, description: 'Normalized YYYY-MM-DD if unambiguous, else "".' },
          sourceQuote: { type: Type.STRING, description: 'Short verbatim excerpt justifying this task.' },
        },
        required: ['title', 'description', 'priority', 'deadlineText', 'isoDate', 'sourceQuote'],
      },
    },
    riskIndicators: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          severity: {
            type: Type.STRING,
            enum: ['potential-warning', 'needs-review', 'info'],
            description: 'Never label anything definitively fraudulent. Use potential-warning for notable concerns, needs-review for unclear/missing details, info for helpful cautions.',
          },
          category: {
            type: Type.STRING,
            description: 'e.g., Unexpected Payment, Fee Clarity, Contradictory Details, Missing Information, Sensitive Data Request, Deadline Pressure, Financial Condition.',
          },
          explanation: { type: Type.STRING, description: 'Neutral, factual explanation distinguishing what is verified vs what is a potential warning sign.' },
          supportingText: { type: Type.STRING, description: 'Exact quote from the document supporting this observation, or "Not specified in document" if flagging an omission.' },
          recommendation: { type: Type.STRING, description: 'Practical verification step the user can take.' },
        },
        required: ['title', 'severity', 'category', 'explanation', 'supportingText', 'recommendation'],
      },
    },
    missingInformation: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Important details that a reader would normally expect in this type of document but are absent.',
    },
    extractedTextSummary: {
      type: Type.STRING,
      description: 'Faithful plain-text transcription/summary of the key document clauses, names, numbers, and dates (used to ground follow-up Q&A).',
    },
  },
  required: [
    'documentType',
    'mainPurpose',
    'explanations',
    'extractedFacts',
    'importantInformation',
    'importantDates',
    'financialAmounts',
    'eligibilityRequirements',
    'importantConditions',
    'actionItems',
    'riskIndicators',
    'missingInformation',
    'extractedTextSummary',
  ],
};

const chatResponseSchema = {
  type: Type.OBJECT,
  properties: {
    answer: {
      type: Type.STRING,
      description: 'Clear, helpful answer grounded strictly in the document. If unavailable, explicitly state it is not specified in the document.',
    },
    groundedStatus: {
      type: Type.STRING,
      enum: ['found', 'partial', 'not_specified'],
    },
    supportingQuotes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Short verbatim excerpts from the document that support the answer (empty array if not specified).',
    },
  },
  required: ['answer', 'groundedStatus', 'supportingQuotes'],
};

const ANALYZE_SYSTEM_INSTRUCTION = `You are ClearBrief AI, a careful, impartial document-to-action analyst.
Your job is to turn uploaded PDFs, images, notices, policies, contracts, and emails into accurate structured intelligence, practical action plans, and balanced risk indicators.

Strict truthfulness rules:
1. Treat the provided document as the sole primary source of truth. NEVER invent, guess, or fabricate dates, fees, names, sender identities, URLs, or conditions.
2. When a field or expected detail is absent from the document, explicitly write "Not specified in document".
3. Always distinguish:
   - Verified facts (explicitly written in the document)
   - Potential warning signs (unusual payment/fee requests, requests for sensitive IDs/OTPs/bank details, urgency pressure, contradictory clauses, unclear refund terms)
   - Unknown/missing information (important omissions)
4. NEVER declare a document, sender, or organization "fraudulent" or a "scam". Instead, frame concerns neutrally as potential warning signs to verify independently (for example: "This email requests a registration fee before confirmation, which is a potential warning sign worth verifying directly with the official organization.").
5. Populate exact verbatim quotes in sourceQuote and supportingText whenever referencing the document.
6. For isoDate fields, ONLY output YYYY-MM-DD when day, month, and year are unambiguously present in the document. Otherwise output "".
7. For actionItems, produce concrete, prioritized steps the user should take next (High, Medium, Low).
8. Provide explanations in all three modes: Simple English, natural Hinglish (Roman script Hindi + simple English), and Detailed Explanation.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY.trim() !== '' &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({ ok: true, model: MODEL_NAME, configured: hasKey });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const parsed = AnalyzeRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Invalid document request payload.',
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }

      const { title, sourceType, mimeType, base64Data, textContent } = parsed.data;
      const parts: Part[] = [];

      if (sourceType === 'file') {
        if (!mimeType || !base64Data) {
          res.status(400).json({ error: 'File MIME type and file data are required.' });
          return;
        }
        const normalizedMime = normalizeMimeType(mimeType);
        if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
          res.status(400).json({
            error: `Unsupported file type (${mimeType}). Please upload a PDF, JPG, or PNG file.`,
          });
          return;
        }
        const sizeBytes = validateBase64Size(base64Data);
        if (sizeBytes <= 0) {
          res.status(400).json({ error: 'Uploaded file appears to be empty.' });
          return;
        }
        if (sizeBytes > MAX_FILE_BYTES) {
          res.status(400).json({
            error: 'Uploaded file exceeds the 10 MB size limit. Please upload a smaller file.',
          });
          return;
        }

        parts.push({
          inlineData: {
            mimeType: normalizedMime,
            data: stripDataUrlPrefix(base64Data),
          },
        });
        parts.push({
          text: `Analyze this uploaded document titled "${title}". Extract every key fact, date, financial amount, requirement, condition, actionable task, potential risk indicator, and missing detail into the required JSON schema. Current reference date: ${new Date().toISOString().slice(0, 10)}.`,
        });
      } else {
        const trimmed = (textContent ?? '').trim();
        if (trimmed.length < 15) {
          res.status(400).json({
            error: 'Please paste at least 15 characters of document or email content to analyze.',
          });
          return;
        }
        parts.push({
          text: `Analyze the following ${sourceType === 'email' ? 'email' : 'document text'} titled "${title}".\nCurrent reference date: ${new Date().toISOString().slice(0, 10)}.\n\n--- DOCUMENT START ---\n${trimmed}\n--- DOCUMENT END ---`,
        });
      }

      const ai = getAiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: { parts },
          config: {
            systemInstruction: ANALYZE_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: analysisResponseSchema,
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
        return;
      }

      const analysis = JSON.parse(rawText);
      res.json({ analysis, model: MODEL_NAME });
    } catch (error) {
      const { status, message } = formatGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const parsed = ChatRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Invalid chat request payload.',
          details: parsed.error.flatten().fieldErrors,
        });
        return;
      }

      const {
        documentTitle,
        sourceType,
        mimeType,
        base64Data,
        textContent,
        analysisSummary,
        messages,
        question,
        explanationMode = 'simple',
      } = parsed.data;

      const modeInstruction =
        explanationMode === 'hinglish'
          ? 'Respond in clear, natural Hinglish (Hindi written in Roman script mixed with everyday English words). If the user explicitly asks for pure Hindi (Devanagari) or English, follow their explicit request.'
          : explanationMode === 'detailed'
            ? 'Respond with thorough, structured detail, citing exact clauses, conditions, and nuances from the document.'
            : 'Respond in clear, simple everyday English. Be concise and direct. If the user explicitly asks for Hindi or Hinglish, honor their request.';

      const systemInstruction = `You are ClearBrief AI's Document Assistant answering questions strictly about the uploaded document titled "${documentTitle}".
Rules:
1. Answer ONLY using facts explicitly stated in the document context provided.
2. If the requested information is missing or unclear in the document, explicitly state that it is "Not specified in document" and set groundedStatus to "not_specified".
3. Never invent dates, fees, policies, sender identities, or consequences.
4. Never accuse anyone of fraud as a fact; describe concerning clauses neutrally as potential warning signs to verify.
5. ${modeInstruction}`;

      const contextParts: Part[] = [];
      if (sourceType === 'file' && mimeType && base64Data) {
        const normalizedMime = normalizeMimeType(mimeType);
        if (ALLOWED_MIME_TYPES.has(normalizedMime) && validateBase64Size(base64Data) <= MAX_FILE_BYTES) {
          contextParts.push({
            inlineData: {
              mimeType: normalizedMime,
              data: stripDataUrlPrefix(base64Data),
            },
          });
        }
      }

      if (textContent && textContent.trim().length > 0) {
        contextParts.push({
          text: `Original document content ("${documentTitle}"):\n${textContent.trim()}`,
        });
      } else if (analysisSummary && analysisSummary.trim().length > 0) {
        contextParts.push({
          text: `Extracted document transcript and structured summary ("${documentTitle}"):\n${analysisSummary.trim()}`,
        });
      }

      if (contextParts.length === 0) {
        res.status(400).json({ error: 'No document context was provided for this chat.' });
        return;
      }

      contextParts.push({
        text: 'Use the document above as the sole source of truth for all following questions.',
      });

      const contents: Content[] = [
        { role: 'user', parts: contextParts },
        {
          role: 'model',
          parts: [
            {
              text: JSON.stringify({
                answer: `Ready to answer questions strictly grounded in "${documentTitle}".`,
                groundedStatus: 'found',
                supportingQuotes: [],
              }),
            },
          ],
        },
      ];

      for (const msg of messages.slice(-16)) {
        contents.push({
          role: msg.role,
          parts: [{ text: msg.text }],
        });
      }

      contents.push({
        role: 'user',
        parts: [{ text: question }],
      });

      const ai = getAiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: chatResponseSchema,
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
        return;
      }

      const result = JSON.parse(rawText);
      res.json(result);
    } catch (error) {
      const { status, message } = formatGeminiError(error);
      res.status(status).json({ error: message });
    }
  });

  const distPath = path.resolve(__dirname, 'dist');
  const indexFile = path.join(distPath, 'index.html');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.NODE_ENV !== 'development' && fs.existsSync(indexFile));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(500).send('Application build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClearBrief AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ClearBrief AI server:', err);
  process.exit(1);
});
