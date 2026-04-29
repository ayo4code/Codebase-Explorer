import React, { useCallback } from 'react';
import ReactFlow, {
  Background,
  Controls,
  Edge,
  Node,
  NodeProps,
  useEdgesState,
  useNodesState
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Flow, FlowNode } from '../types/report';
import { useExplorerStore } from '../store/explorerStore';
import { MarkdownRenderer } from './MarkdownRenderer';

function techColor(tech: string[]): string {
  if (tech.some((t) => ['GPT-4', 'LangChain', 'OpenAI', 'LLM', 'Claude'].includes(t))) return '#7c3aed';
  if (tech.some((t) => ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'SQLite'].includes(t))) return '#0369a1';
  if (tech.some((t) => ['SSE', 'WebSocket', 'HTTP', 'FastAPI', 'Express'].includes(t))) return '#065f46';
  return '#374151';
}

function FlowNodeComponent({ data }: NodeProps<{ flowNode: FlowNode }>) {
  return (
    <div
      className="min-w-[170px] rounded-2xl border-2 px-4 py-3 text-left shadow-sm"
      style={{
        borderColor: techColor(data.flowNode.tech),
        background: 'var(--vscode-editor-background)',
        color: 'var(--vscode-editor-foreground)',
      }}
    >
      <div className="text-sm font-semibold">{data.flowNode.label}</div>
      {data.flowNode.tech.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {data.flowNode.tech.map((tech) => (
            <span
              key={tech}
              className="rounded-full px-2 py-0.5 text-[11px]"
              style={{ background: techColor(data.flowNode.tech), color: 'white', opacity: 0.88 }}
            >
              {tech}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

const nodeTypes = { flowNode: FlowNodeComponent };

export function FlowDiagram({ flow }: { flow: Flow }) {
  const selectNode = useExplorerStore((state) => state.selectNode);

  const initialNodes: Node[] = flow.nodes.map((node, index) => ({
    id: node.id,
    type: 'flowNode',
    position: { x: 280 * (index % 3), y: 180 * Math.floor(index / 3) },
    data: { flowNode: node },
  }));

  const initialEdges: Edge[] = flow.edges.map((edge, index) => ({
    id: `e${index}`,
    source: edge.from,
    target: edge.to,
    label: edge.label,
    animated: true,
    style: { stroke: 'var(--vscode-focusBorder)' },
  }));

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    const flowNode = flow.nodes.find((candidate) => candidate.id === node.id);
    if (flowNode) {
      selectNode(flowNode);
    }
  }, [flow, selectNode]);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-6 py-5" style={{ borderColor: 'var(--vscode-panel-border)' }}>
        <h2 className="text-xl font-semibold">{flow.title}</h2>
        <MarkdownRenderer markdown={flow.description} className="markdown-body mt-3" />
      </div>
      <div className="min-h-0 flex-1">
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
