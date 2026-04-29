import { ExplorerProvider } from '../../src/sidebar/ExplorerProvider';
import { ExplorerReport } from '../../src/webview/app/types/report';
import sampleReport from '../fixtures/sample-report.json';

describe('ExplorerProvider', () => {
  let provider: ExplorerProvider;

  beforeEach(() => {
    provider = new ExplorerProvider();
  });

  it('returns empty array when no report loaded', async () => {
    const items = await provider.getChildren();
    expect(items).toHaveLength(0);
  });

  it('returns 3 section items when report is loaded', async () => {
    provider.setReport(sampleReport as unknown as ExplorerReport, false);
    const items = await provider.getChildren();
    expect(items).toHaveLength(3);
  });

  it('returns flow items under Core Flows section', async () => {
    provider.setReport(sampleReport as unknown as ExplorerReport, false);
    const root = await provider.getChildren();
    const flowsSection = root.find(i => i.label?.toString().includes('Core Flows'));
    expect(flowsSection).toBeDefined();
    const flowItems = await provider.getChildren(flowsSection!);
    expect(flowItems).toHaveLength(1);
    expect(flowItems[0].label).toBe('Natural Language to SQL Execution');
  });

  it('shows stale warning in Core Flows label when isStale=true', async () => {
    provider.setReport(sampleReport as unknown as ExplorerReport, true);
    const items = await provider.getChildren();
    const flowsSection = items.find(i => i.label?.toString().includes('⚠'));
    expect(flowsSection).toBeDefined();
  });

  it('shows normal Core Flows label when isStale=false', async () => {
    provider.setReport(sampleReport as unknown as ExplorerReport, false);
    const items = await provider.getChildren();
    const flowsSection = items.find(i => i.label?.toString() === 'Core Flows');
    expect(flowsSection).toBeDefined();
  });
});
