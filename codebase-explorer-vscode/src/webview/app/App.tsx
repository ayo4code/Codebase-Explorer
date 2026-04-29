import React, { useEffect } from 'react';
import { useExplorerStore } from './store/explorerStore';
import { FlowDiagram } from './components/FlowDiagram';
import { SummaryCard } from './components/SummaryCard';
import { ArchDiagram } from './components/ArchDiagram';
import { NodeDetail } from './components/NodeDetail';
import { ExplorerReport } from './types/report';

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
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Tab bar */}
        <div className="flex border-b px-4 gap-2 pt-2" style={{ borderColor: 'var(--vscode-panel-border)' }}>
          <button
            onClick={() => setActiveFlow('__summary')}
            className={`px-3 py-1.5 text-sm rounded-t ${activeFlowId === '__summary' ? 'font-medium' : 'opacity-60 hover:opacity-100'}`}
            style={activeFlowId === '__summary' ? { background: 'var(--vscode-sideBar-background)' } : {}}
          >
            Summary
          </button>
          <button
            onClick={() => setActiveFlow('__arch')}
            className={`px-3 py-1.5 text-sm rounded-t ${activeFlowId === '__arch' ? 'font-medium' : 'opacity-60 hover:opacity-100'}`}
            style={activeFlowId === '__arch' ? { background: 'var(--vscode-sideBar-background)' } : {}}
          >
            Architecture
          </button>
          {report.flows.map(flow => (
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

        {/* Content area */}
        <div className="flex-1 overflow-hidden">
          {activeFlowId === '__summary' && <SummaryCard summary={report.summary} />}
          {activeFlowId === '__arch' && <ArchDiagram architecture={report.architecture} />}
          {activeFlow && <FlowDiagram flow={activeFlow} />}
        </div>
      </div>

      {/* Node detail panel */}
      {selectedNode && (
        <div className="w-96 border-l overflow-y-auto" style={{ borderColor: 'var(--vscode-panel-border)' }}>
          <NodeDetail node={selectedNode} vscode={vscode} />
        </div>
      )}
    </div>
  );
}
