import React, { useEffect } from 'react';
import { useExplorerStore } from './store/explorerStore';
import { FlowDiagram } from './components/FlowDiagram';
import { NodeDetail } from './components/NodeDetail';
import { ExplorerReport } from './types/report';
import { OverviewPage } from './components/OverviewPage';

declare const acquireVsCodeApi: () => { postMessage: (msg: unknown) => void };
const vscode = acquireVsCodeApi();

export function App() {
  const { report, activeFlowId, selectedNode, setReport, setActiveFlow } = useExplorerStore();

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const msg = event.data as { type: string; report?: ExplorerReport; flowId?: string };
      if (msg.type === 'setReport' && msg.report) {
        setReport(msg.report);
      }
      if (msg.type === 'openFlow' && msg.flowId) {
        setActiveFlow(msg.flowId);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [setReport, setActiveFlow]);

  if (!report) {
    return (
      <div className="flex items-center justify-center h-screen" style={{ color: 'var(--vscode-editor-foreground)', opacity: 0.5 }}>
        <p>Run the explore-codebase skill to generate a report.</p>
      </div>
    );
  }

  const activeFlow = report.flows.find(f => f.id === activeFlowId);

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--vscode-editor-background)' }}>
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex border-b px-4 gap-2 pt-2" style={{ borderColor: 'var(--vscode-panel-border)' }}>
          <button
            onClick={() => setActiveFlow('__overview')}
            className={`px-3 py-1.5 text-sm rounded-t ${activeFlowId === '__overview' ? 'font-medium' : 'opacity-60 hover:opacity-100'}`}
            style={activeFlowId === '__overview' ? { background: 'var(--vscode-sideBar-background)' } : {}}
          >
            Overview
          </button>
          {report.flows.map((flow) => (
            <button
              key={flow.id}
              onClick={() => setActiveFlow(flow.id)}
              className={`px-3 py-1.5 text-sm rounded-t ${activeFlowId === flow.id ? 'font-medium' : 'opacity-60 hover:opacity-100'}`}
              style={activeFlowId === flow.id ? { background: 'var(--vscode-sideBar-background)' } : {}}
            >
              {flow.title}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-hidden">
          {activeFlowId === '__overview' && <OverviewPage overview={report.overview} />}
          {activeFlow && <FlowDiagram flow={activeFlow} />}
        </div>
      </div>

      {selectedNode && (
        <div className="w-[420px] border-l overflow-y-auto" style={{ borderColor: 'var(--vscode-panel-border)' }}>
          <NodeDetail node={selectedNode} vscode={vscode} />
        </div>
      )}
    </div>
  );
}
