import { ExplorerReport } from './webview/app/types/report';

export function parseReport(json: string): ExplorerReport {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('Invalid report JSON');
  }

  const report = data as Record<string, unknown>;
  for (const field of ['meta', 'summary', 'architecture', 'flows']) {
    if (!(field in report)) {
      throw new Error(`Missing required field: ${field}`);
    }
  }

  return report as unknown as ExplorerReport;
}

export function isReportStale(report: ExplorerReport, currentCommit: string): boolean {
  return report.meta.git_commit !== currentCommit;
}
