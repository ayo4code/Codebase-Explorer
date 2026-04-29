import React from 'react';
import ReactFlow, { Node, Edge, Background, Controls, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { Architecture } from '../types/report';

export function ArchDiagram({ architecture }: { architecture: Architecture }) {
  const initialNodes: Node[] = architecture.nodes.map((n, i) => ({
    id: n.id,
    position: { x: (i % 3) * 220, y: Math.floor(i / 3) * 140 },
    data: { label: n.label },
    style: {
      background: 'var(--vscode-sideBar-background)',
      color: 'var(--vscode-editor-foreground)',
      border: '1px solid var(--vscode-panel-border)',
      borderRadius: 8,
      padding: '8px 16px',
      fontSize: 13,
    },
  }));

  const initialEdges: Edge[] = architecture.edges.map((e, i) => ({
    id: `e${i}`,
    source: e.from,
    target: e.to,
    label: e.label,
    style: { stroke: 'var(--vscode-focusBorder)' },
  }));

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  return (
    <div className="w-full h-full">
      <div className="px-6 pt-4 pb-2">
        <h2 className="text-lg font-semibold" style={{ color: 'var(--vscode-editor-foreground)' }}>
          Architecture
        </h2>
      </div>
      <div style={{ height: 'calc(100% - 60px)' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
        >
          <Background color="var(--vscode-panel-border)" />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}
