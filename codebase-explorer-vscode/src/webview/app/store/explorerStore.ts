import { create } from 'zustand';
import { ExplorerReport, FlowNode } from '../types/report';

interface ExplorerState {
  report: ExplorerReport | null;
  activeFlowId: string | null;
  selectedNode: FlowNode | null;

  setReport: (report: ExplorerReport) => void;
  setActiveFlow: (flowId: string) => void;
  selectNode: (node: FlowNode | null) => void;
}

export const useExplorerStore = create<ExplorerState>((set) => ({
  report: null,
  activeFlowId: null,
  selectedNode: null,

  setReport: (report) => set({
    report,
    activeFlowId: '__overview',
    selectedNode: null,
  }),

  setActiveFlow: (flowId) => set({ activeFlowId: flowId, selectedNode: null }),

  selectNode: (node) => set({ selectedNode: node }),
}));
