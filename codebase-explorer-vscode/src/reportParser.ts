import { ExplorerReport } from './webview/app/types/report';

export function parseReport(json: string): ExplorerReport {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('Invalid report JSON');
  }

  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Missing required field: meta');
  }

  const report = data as Record<string, unknown>;
  for (const field of ['meta', 'summary', 'architecture', 'flows']) {
    if (!(field in report)) {
      throw new Error(`Missing required field: ${field}`);
    }
  }

  // Shallow validation only — presence of top-level fields is verified,
  // but field types are not. Callers receive TypeScript type guarantees
  // only if the JSON was produced by the explore-codebase skill.
  return report as unknown as ExplorerReport;
}

export function isReportStale(report: ExplorerReport, currentCommit: string): boolean {
  return report.meta.git_commit !== currentCommit;
}
