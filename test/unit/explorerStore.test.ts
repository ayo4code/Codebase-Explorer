import { useExplorerStore } from '../../src/webview/app/store/explorerStore';
import sampleReport from '../fixtures/sample-report.json';
import { ExplorerReport } from '../../src/webview/app/types/report';

const report = sampleReport as unknown as ExplorerReport;

describe('explorerStore', () => {
  beforeEach(() => {
    useExplorerStore.setState({
      report: null,
      activeFlowId: null,
      selectedNode: null,
    });
  });

  describe('setReport', () => {
    it('sets the report', () => {
      useExplorerStore.getState().setReport(report);
      expect(useExplorerStore.getState().report).toBe(report);
    });

    it('sets activeFlowId to __overview', () => {
      useExplorerStore.getState().setReport(report);
      expect(useExplorerStore.getState().activeFlowId).toBe('__overview');
    });

    it('clears selectedNode', () => {
      useExplorerStore.setState({ selectedNode: report.flows[0].nodes[0] });
      useExplorerStore.getState().setReport(report);
      expect(useExplorerStore.getState().selectedNode).toBeNull();
    });
  });

  describe('setActiveFlow', () => {
    it('sets activeFlowId', () => {
      useExplorerStore.getState().setActiveFlow('some-flow');
      expect(useExplorerStore.getState().activeFlowId).toBe('some-flow');
    });

    it('clears selectedNode', () => {
      useExplorerStore.setState({ selectedNode: report.flows[0].nodes[0] });
      useExplorerStore.getState().setActiveFlow('some-flow');
      expect(useExplorerStore.getState().selectedNode).toBeNull();
    });
  });

  describe('selectNode', () => {
    it('sets selectedNode', () => {
      const node = report.flows[0].nodes[0];
      useExplorerStore.getState().selectNode(node);
      expect(useExplorerStore.getState().selectedNode).toBe(node);
    });

    it('clears selectedNode when called with null', () => {
      useExplorerStore.setState({ selectedNode: report.flows[0].nodes[0] });
      useExplorerStore.getState().selectNode(null);
      expect(useExplorerStore.getState().selectedNode).toBeNull();
    });
  });
});
