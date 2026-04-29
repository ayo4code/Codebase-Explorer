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

  it('returns Overview and Core Flows when report is loaded', async () => {
    provider.setReport(sampleReport as unknown as ExplorerReport);
    const items = await provider.getChildren();
    expect(items).toHaveLength(2);
    expect(items[0].label).toBe('Overview');
    expect(items[1].label).toBe('Core Flows');
  });

  it('returns flow items under Core Flows', async () => {
    provider.setReport(sampleReport as unknown as ExplorerReport);
    const root = await provider.getChildren();
    const flowsSection = root.find(i => i.label?.toString() === 'Core Flows');
    expect(flowsSection).toBeDefined();
    const flowItems = await provider.getChildren(flowsSection!);
    expect(flowItems).toHaveLength(1);
    expect(flowItems[0].label).toBe('Sidebar Click to Node Detail');
  });
});
