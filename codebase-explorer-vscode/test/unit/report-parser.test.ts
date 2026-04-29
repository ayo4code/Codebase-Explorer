import { parseReport, isReportStale } from '../../src/reportParser';
import sampleReport from '../fixtures/sample-report.json';

describe('parseReport', () => {
  it('parses a valid report JSON string', () => {
    const json = JSON.stringify(sampleReport);
    const result = parseReport(json);
    expect(result.meta.project).toBe('chatbi-service');
    expect(result.flows).toHaveLength(1);
    expect(result.flows[0].nodes).toHaveLength(5);
  });

  it('throws on invalid JSON', () => {
    expect(() => parseReport('not json')).toThrow('Invalid report JSON');
  });

  it('throws when required fields are missing', () => {
    const invalid = JSON.stringify({ meta: sampleReport.meta });
    expect(() => parseReport(invalid)).toThrow('Missing required field');
  });
});

describe('isReportStale', () => {
  it('returns false when commit matches', () => {
    expect(isReportStale(sampleReport as any, 'abc123def456')).toBe(false);
  });

  it('returns true when commit differs', () => {
    expect(isReportStale(sampleReport as any, 'different123')).toBe(true);
  });
});
