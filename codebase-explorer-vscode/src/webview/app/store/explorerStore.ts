import { create } from 'zustand';
import { ExplorerReport, FlowNode } from '../types/report';

interface ExplorerState {
  report: ExplorerReport | null;
  activeFlowId: string | null;
  selectedNode: FlowNode | null;
  isStale: boolean;

  setReport: (report: ExplorerReport) => void;
  setActiveFlow: (flowId: string) => void;
  selectNode: (node: FlowNode | null) => void;
  markStale: () => void;
}

export const useExplorerStore = create<ExplorerState>((set) => ({
  report: null,
  activeFlowId: null,
  selectedNode: null,
  isStale: false,

  setReport: (report) => set({
    report,
    activeFlowId: report.flows[0]?.id ?? null,
    selectedNode: null,
    isStale: false
  }),

  setActiveFlow: (flowId) => set({ activeFlowId: flowId, selectedNode: null }),

  selectNode: (node) => set({ selectedNode: node }),

  markStale: () => set({ isStale: true }),
}));
