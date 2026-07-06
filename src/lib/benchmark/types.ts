export type BenchmarkModelStatus = "queued" | "running" | "complete" | "error";

export interface EnquiryScore {
  enquiryId: string;
  expectedServiceLine: string;
  expectedComplexity: string;
  predictedServiceLine?: string;
  predictedComplexity?: string;
  serviceLineCorrect: boolean;
  complexityCorrect: boolean;
  valid: boolean;
  latencyMs: number;
  error?: string;
}

export interface ModelBenchmarkResult {
  model: string;
  status: BenchmarkModelStatus;
  serviceLineAccuracy: number;
  complexityAccuracy: number;
  combinedAccuracy: number;
  validRate: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  balancedScore: number;
  recommended?: boolean;
  recommendationReason?: string;
  enquiryScores: EnquiryScore[];
  error?: string;
}

export type BenchmarkJobStatus = "pending" | "running" | "complete" | "error";

export interface BenchmarkJob {
  jobId: string;
  status: BenchmarkJobStatus;
  models: string[];
  currentModelIndex: number;
  currentModel?: string;
  currentEnquiryIndex: number;
  totalEnquiries: number;
  startedAt: string;
  completedAt?: string;
  results: ModelBenchmarkResult[];
  error?: string;
}

export interface BenchmarkRunResult {
  jobId: string;
  completedAt: string;
  models: string[];
  results: ModelBenchmarkResult[];
  recommendedModel?: string;
}
