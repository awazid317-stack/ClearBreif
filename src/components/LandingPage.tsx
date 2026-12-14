import { useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckSquare,
  FileSearch,
  MessageSquareText,
  ShieldAlert,
  Languages,
} from 'lucide-react';
import { motion } from 'motion/react';

interface LandingPageProps {
  onGetStarted: () => void;
  onTrySample: (sampleId: string) => void;
  savedCount: number;
}

const HERO_IMAGE = '/src/assets/images/hero_document_clarity_1797231860385.jpg';
const LAYERS_IMAGE = '/src/assets/images/workflow_risk_layers_1797231862749.jpg';

export function LandingPage({ onGetStarted, onTrySample, savedCount }: LandingPageProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [layersImgError, setLayersImgError] = useState(false);

  return (
    <div className="min-h-screen bg-[#090D16] text-[#F1F5F9]">
      {/* Top Bar: strict 3-zone contract */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090D16]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            ClearBrief AI
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#94A3B8]">
            <a
              href="#features"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#how-it-works"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#risk-approach"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Risk Review
            </a>
            <a
              href="#samples"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Sample Cases
            </a>
          </nav>

          <button
            type="button"
            onClick={onGetStarted}
            className="inline-flex items-center gap-2 rounded-lg bg-[#5B7CFA] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#4B6CF0] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {savedCount > 0 ? 'Open Workspace' : 'Get Started'}
          </button>
        </div>
      </header>

      <main>
        {/* Hero Split */}
        <section className="relative overflow-hidden border-b border-white/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 right-0 h-[520px] w-[720px] rounded-full bg-gradient-to-bl from-[#5B7CFA]/18 via-[#8B7CF6]/10 to-transparent blur-3xl"
          />

          <div className="relative mx-auto grid max-w-[1200px] grid-cols-1 items-stretch gap-12 px-6 py-20 lg:grid-cols-12 lg:py-28">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-center lg:col-span-6"
            >
              <p className="mb-4 text-sm font-medium text-[#93B4FF]">
                Document-to-action intelligence
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4.2vw,3.5rem)] font-bold leading-[1.08] tracking-[-0.025em] text-white">
                Don’t just understand information. Know what to do next.
              </h1>
              <p className="mt-6 max-w-[54ch] text-base leading-relaxed text-[#94A3B8]">
                Upload PDF notices, screenshots, policies, or emails. ClearBrief AI extracts every
                deadline, fee, condition, and potential warning sign—then builds a prioritized
                action plan grounded strictly in your original document.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#5B7CFA] to-[#6E6BF7] px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Analyze a document
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href="#samples"
                  className="inline-flex items-center rounded-lg border border-white/15 bg-white/[0.03] px-5 py-3 text-sm font-medium text-[#E2E8F0] transition-colors hover:bg-white/[0.07] whitespace-nowrap shrink-0"
                >
                  Try a sample notice
                </a>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#64748B]">
                <span>PDF, JPG, PNG &amp; email text</span>
                <span aria-hidden="true">·</span>
                <span>Simple English, Hinglish &amp; Detailed modes</span>
                <span aria-hidden="true">·</span>
                <span>Calendar (.ics) deadline export</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-white/12 bg-[#0F1623]">
                {!heroImgError ? (
                  <img
                    src={HERO_IMAGE}
                    alt="Layered translucent glass sheets and dark charcoal folders arranged cleanly on a navy desk"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0F1623] via-[#152036] to-[#1D2542] p-10">
                    <FileSearch className="h-14 w-14 text-[#5B7CFA]" aria-hidden="true" />
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D16]/75 via-[#090D16]/15 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-sm font-semibold text-white">
                    From dense notice to structured checklist in one pass
                  </p>
                  <p className="mt-1 text-xs text-[#CBD5E1]">
                    Facts separated from assumptions · Verbatim supporting quotes · Missing details surfaced
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Value strip */}
        <section className="border-b border-white/10 bg-[#0C1220]">
          <div className="mx-auto grid max-w-[1200px] grid-cols-2 divide-x divide-y divide-white/10 sm:grid-cols-4 sm:divide-y-0">
            {[
              { title: 'Multimodal intake', desc: 'PDFs, screenshots, photos, and pasted email threads' },
              { title: 'Three explanation modes', desc: 'Simple English, natural Hinglish, or detailed breakdown' },
              { title: 'Impartial risk review', desc: 'Flags payment demands, missing info, and sensitive requests' },
              { title: 'Local-first privacy', desc: 'Saved analyses and tasks stay in your browser storage' },
            ].map((item) => (
              <div key={item.title} className="px-6 py-6">
                <p className="text-sm font-semibold text-white">{item.title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Asymmetric Capabilities Bento */}
        <section id="features" className="mx-auto max-w-[1200px] px-6 py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#93B4FF]">Core capabilities</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
              Built for real decisions, not generic chat replies
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#94A3B8]">
              Every upload is parsed into structured sections so you can verify numbers, review
              conditions, and execute tasks without re-reading five pages of fine print.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-[#0F1623] p-7 md:col-span-2">
              <FileSearch className="h-5 w-5 text-[#7CA0FF]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-white">
                Structured Document Intelligence
              </h3>
              <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[#94A3B8]">
                Automatically separates document type, main purpose, key dates, financial amounts,
                eligibility criteria, and binding conditions. Whenever a detail is absent, it
                reports “Not specified in document” instead of guessing.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0F1623] p-7">
              <ShieldAlert className="h-5 w-5 text-[#FBBF24]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-white">
                Evidence-Backed Risk Signals
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                Highlights unexpected fees, sensitive data requests, unclear refund rules, or
                contradictions alongside the exact supporting sentence from the document.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0F1623] p-7">
              <CheckSquare className="h-5 w-5 text-[#34D399]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-white">
                Smart Action Planner
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                Converts clauses into prioritized High, Medium, and Low tasks with deadlines and
                persistent completion tracking across sessions.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0F1623] p-7">
              <Languages className="h-5 w-5 text-[#A78BFA]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-white">
                Instant Simplify Modes
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                Switch seamlessly between Simple English, Hinglish, and Detailed Explanation
                without losing accuracy or re-uploading your file.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0F1623] p-7">
              <CalendarDays className="h-5 w-5 text-[#60A5FA]" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold text-white">
                Deadline Intelligence &amp; .ics
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                Monitor upcoming and overdue deadlines across all documents and export any
                date straight into Google, Apple, or Outlook Calendar.
              </p>
            </div>
          </div>
        </section>

        {/* How it works + Risk Philosophy */}
        <section id="how-it-works" className="border-t border-white/10 bg-[#0C1220]">
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-stretch gap-12 px-6 py-24 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-medium text-[#93B4FF]">Workflow</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
                From upload to clear next step
              </h2>

              <ol className="mt-9 space-y-7 border-t border-white/10 pt-7">
                {[
                  {
                    num: '01.',
                    title: 'Upload or paste your source',
                    desc: 'Drop a PDF, JPG, or PNG—or paste raw text or an email message directly into the analyzer.',
                  },
                  {
                    num: '02.',
                    title: 'Review structured facts and warning signs',
                    desc: 'Verified details, financial obligations, missing information, and potential concerns are presented with verbatim citations.',
                  },
                  {
                    num: '03.',
                    title: 'Track actions and export deadlines',
                    desc: 'Check off prioritized tasks as you finish them and download .ics reminders for every firm date.',
                  },
                  {
                    num: '04.',
                    title: 'Ask grounded follow-up questions',
                    desc: 'Query your document in English or Hinglish. When a detail is not in the source, ClearBrief says so explicitly.',
                  },
                ].map((step) => (
                  <li key={step.num} className="grid grid-cols-[40px_1fr] gap-3">
                    <span className="font-mono text-sm font-medium text-[#7CA0FF] tabular-nums">
                      {step.num}
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-white">{step.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-[#94A3B8]">{step.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div id="risk-approach" className="flex flex-col gap-6 lg:col-span-6">
              <div className="relative min-h-[260px] flex-1 overflow-hidden rounded-2xl border border-white/12 bg-[#0F1623]">
                {!layersImgError ? (
                  <img
                    src={LAYERS_IMAGE}
                    alt="Three aligned smoked glass layers representing verified facts, warning signs, and unknown details"
                    referrerPolicy="no-referrer"
                    onError={() => setLayersImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#141D2E] p-10">
                    <MessageSquareText className="h-12 w-12 text-[#8B7CF6]" aria-hidden="true" />
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D16]/85 via-[#090D16]/25 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="font-display text-lg font-semibold text-white">
                    Three-layer evidence standard
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                    ClearBrief never labels a sender fraudulent by assumption. It separates
                    verified facts, potential warning signs, and missing details so you stay in
                    control of the judgment.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 divide-y divide-white/10 rounded-xl border border-white/10 bg-[#0F1623] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                <div className="p-5">
                  <p className="text-xs font-semibold text-[#34D399]">Verified facts</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
                    Clauses, amounts, and dates explicitly quoted from your document.
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs font-semibold text-[#FBBF24]">Potential warnings</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
                    Unusual fees, pressure tactics, or sensitive requests to verify independently.
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs font-semibold text-[#94A3B8]">Unknown details</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
                    Important omissions explicitly marked “Not specified in document”.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Try a sample case */}
        <section id="samples" className="mx-auto max-w-[1200px] px-6 py-24">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <p className="text-sm font-medium text-[#93B4FF]">Live evaluation</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
                Test ClearBrief with a realistic notice
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                Load any sample straight into the upload form and run a live analysis—or drop in
                your own PDF, screenshot, or email.
              </p>
            </div>
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 self-start rounded-lg bg-[#5B7CFA] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4B6CF0] whitespace-nowrap shrink-0 cursor-pointer sm:self-auto"
            >
              Open Workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                id: 'internship-email',
                meta: 'Email · Fee & data review',
                title: 'Internship Selection Notice',
                desc: 'Inspect an urgent remote offer asking for a refundable registration fee, passport scan, and bank details within 48 hours.',
              },
              {
                id: 'scholarship-notice',
                meta: 'Notice · Eligibility & deadlines',
                title: 'Merit Scholarship Renewal',
                desc: 'Extract GPA rules, endorsement deadlines, zero-fee confirmation, and late-submission policies into a clear checklist.',
              },
              {
                id: 'lease-notice',
                meta: 'Contract · Financial terms',
                title: 'Apartment Lease Renewal',
                desc: 'Spot the rent increase percentage, deposit top-up due date, uncapped utility clause, and auto-renewal deadline.',
              },
            ].map((sample) => (
              <div
                key={sample.id}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#0F1623] p-6"
              >
                <div>
                  <p className="text-xs text-[#64748B]">{sample.meta}</p>
                  <h3 className="mt-2 font-display text-lg font-semibold text-white">
                    {sample.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{sample.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onTrySample(sample.id)}
                  className="mt-6 inline-flex items-center gap-2 self-start text-sm font-medium text-[#93B4FF] transition-colors hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Load in analyzer
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#070A12]">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-6 py-8 sm:flex-row sm:items-center">
          <div>
            <p className="font-display text-sm font-bold text-white">ClearBrief AI</p>
            <p className="mt-1 text-xs text-[#64748B]">
              Don’t just understand information. Know what to do next.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#94A3B8]">
            <a href="#features" className="hover:text-white transition-colors whitespace-nowrap">
              Capabilities
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors whitespace-nowrap">
              How It Works
            </a>
            <button
              type="button"
              onClick={onGetStarted}
              className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Open Workspace
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
