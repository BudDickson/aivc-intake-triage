import type { BenchmarkJob } from "./types";

const jobs = new Map<string, BenchmarkJob>();
let activeJobId: string | null = null;

export function createJob(job: BenchmarkJob): BenchmarkJob {
  if (activeJobId) {
    throw new Error("A benchmark is already running");
  }

  jobs.set(job.jobId, job);
  activeJobId = job.jobId;
  return job;
}

export function getJob(jobId: string): BenchmarkJob | undefined {
  return jobs.get(jobId);
}

export function getActiveJobId(): string | null {
  return activeJobId;
}

export function updateJob(
  jobId: string,
  patch: Partial<BenchmarkJob>
): BenchmarkJob | undefined {
  const current = jobs.get(jobId);
  if (!current) {
    return undefined;
  }

  const next = { ...current, ...patch };
  jobs.set(jobId, next);
  return next;
}

export function completeJob(jobId: string): void {
  if (activeJobId === jobId) {
    activeJobId = null;
  }
}

export function clearJobsForTests(): void {
  jobs.clear();
  activeJobId = null;
}
