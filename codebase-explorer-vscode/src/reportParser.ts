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
  for (const field of ['meta', 'overview', 'flows']) {
    if (!(field in report)) {
      throw new Error(`Missing required field: ${field}`);
    }
  }

  return report as unknown as ExplorerReport;
}
