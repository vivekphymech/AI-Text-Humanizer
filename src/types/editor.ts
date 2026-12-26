export type TonePreset = "editorial" | "conversational" | "technical" | "concise";

export type RewriteStrength = "light" | "balanced" | "deep";

export type HumanQuirksLevel = "off" | "natural" | "bold";

export type EngineMode = "auto" | "local" | "openrouter";

export type RiskBand = "low" | "moderate" | "high";

export type PatternCategory =
  | "opener"
  | "cliche"
  | "transition"
  | "filler"
  | "conclusion"
  | "hedge"
  | "structure";

export interface RewriteOptions {
  tone: TonePreset;
  strength: RewriteStrength;
  useContractions: boolean;
  varyRhythm: boolean;
  preserveCodeAndUrls: boolean;
  maxPasses: number;
  quirks: HumanQuirksLevel;
  engine: EngineMode;
  voiceSample?: string;
  targetScore?: number;
}

export interface TextMetrics {
  wordCount: number;
  charCount: number;
  sentenceCount: number;
  paragraphCount: number;
  readingTimeMinutes: number;
  avgSentenceLength: number;
  sentenceLengthStdDev: number;
  burstinessRatio: number;
  lexicalDiversity: number;
  contractionRate: number;
  passiveRatio: number;
  repeatedOpenerCount: number;
  fleschReadingEase: number;
  fleschKincaidGrade: number;
}

export interface FlaggedPhrase {
  id: string;
  phrase: string;
  category: PatternCategory;
  reason: string;
  suggestion: string;
  startIndex: number;
  endIndex: number;
  sentenceIndex: number;
}

export interface SentenceDiagnostic {
  index: number;
  text: string;
  wordCount: number;
  flags: string[];
}

export interface SubScore {
  key:
    | "burstiness"
    | "phraseNaturalness"
    | "lexicalVariety"
    | "voiceDirectness"
    | "openerVariety";
  label: string;
  score: number;
  weight: number;
  summary: string;
}

export interface AnalysisResult {
  naturalnessScore: number;
  aiSignalScore: number;
  riskBand: RiskBand;
  metrics: TextMetrics;
  subScores: SubScore[];
  flaggedPhrases: FlaggedPhrase[];
  sentenceDiagnostics: SentenceDiagnostic[];
}

export interface DiffToken {
  type: "equal" | "added" | "removed";
  value: string;
}

export interface AppliedChange {
  category: string;
  label: string;
  count: number;
}

export interface MeaningReport {
  retentionScore: number;
  lockedTotal: number;
  lockedPreserved: number;
  keywordOverlap: number;
  lengthRatio: number;
  passed: boolean;
}

export interface IterationPassRecord {
  pass: number;
  score: number;
  meaningRetention: number;
  flaggedCount: number;
  strategy: string;
  status: "baseline" | "accepted" | "rejected" | "skipped";
  note: string;
}

export interface ParagraphTrace {
  index: number;
  preview: string;
  beforeScore: number;
  afterScore: number;
  meaningRetention: number;
  passesRun: number;
  acceptedPass: number;
  rolledBack: boolean;
  history: IterationPassRecord[];
}

export interface RewriteResult {
  originalText: string;
  revisedText: string;
  options: RewriteOptions;
  before: AnalysisResult;
  after: AnalysisResult;
  delta: {
    naturalness: number;
    burstiness: number;
    flaggedPhrases: number;
    wordCount: number;
  };
  meaning: MeaningReport;
  iterations: IterationPassRecord[];
  paragraphTraces: ParagraphTrace[];
  lockedSpanCount: number;
  changes: AppliedChange[];
  diff: DiffToken[];
  providerId: string;
  usedFallback?: boolean;
  fallbackReason?: string;
}

export interface HealthStatus {
  status: string;
  engine: string;
  openRouterConfigured: boolean;
  openRouterModel: string;
  maxPasses: number;
  timestamp: string;
}

export interface HistoryEntry {
  id: string;
  title: string;
  createdAt: string;
  originalText: string;
  revisedText: string;
  beforeScore: number;
  afterScore: number;
  options: RewriteOptions;
}

export interface SampleDraft {
  id: string;
  label: string;
  description: string;
  text: string;
}
