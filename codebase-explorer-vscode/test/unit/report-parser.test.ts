import { parseReport } from '../../src/reportParser';
import sampleReport from '../fixtures/sample-report.json';

describe('parseReport', () => {
  it('parses a valid report JSON string', () => {
    const json = JSON.stringify(sampleReport);
    const result = parseReport(json);
    expect(result.meta.project).toBe('study-project');
    expect(result.overview.modules).toHaveLength(2);
    expect(result.flows).toHaveLength(1);
  });

  it('throws on invalid JSON', () => {
    expect(() => parseReport('not json')).toThrow('Invalid report JSON');
  });

  it('throws when required fields are missing', () => {
    const invalid = JSON.stringify({ meta: sampleReport.meta });
    expect(() => parseReport(invalid)).toThrow('Missing required field');
  });
});
