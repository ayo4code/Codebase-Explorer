import React, { useCallback } from 'react';
import ReactFlow, {
  Node, Edge, Background, Controls,
  useNodesState, useEdgesState, NodeProps
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Flow, FlowNode } from '../types/report';
import { useExplorerStore } from '../store/explorerStore';

function techColor(tech: string[]): string {
  if (tech.some(t => ['GPT-4', 'LangChain', 'OpenAI', 'LLM', 'Claude'].includes(t))) return '#7c3aed';
  if (tech.some(t => ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'SQLite'].includes(t))) return '#0369a1';
  if (tech.some(t => ['SSE', 'WebSocket', 'HTTP', 'FastAPI', 'Express'].includes(t))) return '#065f46';
  return '#374151';
}

function FlowNodeComponent({ data }: NodeProps<{ flowNode: FlowNode }>) {
  return (
    <div
      className="px-4 py-2 rounded-lg border-2 cursor-pointer min-w-[140px] text-center"
      style={{
        borderColor: techColor(data.flowNode.tech),
        background: 'var(--vscode-editor-background)',
        color: 'var(--vscode-editor-foreground)',
      }}
    >
      <div className="font-medium text-sm">{data.flowNode.label}</div>
      {data.flowNode.tech.length > 0 && (
        <div className="flex gap-1 flex-wrap justify-center mt-1">
          {data.flowNode.tech.map(t => (
            <span
              key={t}
              className="text-xs px-1 rounded"
              style={{ background: techColor(data.flowNode.tech), color: 'white', opacity: 0.85 }}
            >
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

const nodeTypes = { flowNode: FlowNodeComponent };

export function FlowDiagram({ flow }: { flow: Flow }) {
  const selectNode = useExplorerStore(s => s.selectNode);

  const initialNodes: Node[] = flow.nodes.map((n, i) => ({
    id: n.id,
    type: 'flowNode',
    position: { x: 260 * (i % 3), y: 160 * Math.floor(i / 3) },
    data: { flowNode: n },
  }));

  const initialEdges: Edge[] = flow.edges.map((e, i) => ({
    id: `e${i}`,
    source: e.from,
    target: e.to,
    label: e.label,
    animated: true,
    style: { stroke: 'var(--vscode-focusBorder)' },
  }));

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    const flowNode = flow.nodes.find(n => n.id === node.id);
    if (flowNode) selectNode(flowNode);
  }, [flow, selectNode]);

  return (
    <div className="w-full h-full">
      <div className="px-6 pt-4 pb-2">
        <h2 className="text-lg font-semibold" style={{ color: 'var(--vscode-editor-foreground)' }}>{flow.title}</h2>
        <p className="text-sm mt-1" style={{ color: 'var(--vscode-editor-foreground)', opacity: 0.7 }}>{flow.description}</p>
      </div>
      <div style={{ height: 'calc(100% - 80px)' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={onNodeClick}
          nodeTypes={nodeTypes}
          fitView
        >
          <Background color="var(--vscode-panel-border)" />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}
