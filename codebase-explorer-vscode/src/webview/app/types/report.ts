export interface ReportMeta {
  project: string;
  generated_at: string;
  version: string;
  git_commit: string;
  tier: 'quick-scan' | 'deep-dive' | 'full-report';
  user_intent: string;
}

export interface StackSummary {
  description: string;
  stack: string[];
}

export interface SourceLocation {
  file: string;
  line: number;
}

export interface ArchNode {
  id: string;
  label: string;
  description: string;
  files: string[];
  annotations: Record<string, string>;
}

export interface Edge {
  from: string;
  to: string;
  label?: string;
}

export interface Architecture {
  nodes: ArchNode[];
  edges: Edge[];
}

export interface FlowNode {
  id: string;
  label: string;
  description: string;
  tech: string[];
  code_snippet: string | null;
  source_location: SourceLocation | null;
  git_insight: string | null;
  annotations: Record<string, string>;
}

export interface Flow {
  id: string;
  title: string;
  description: string;
  nodes: FlowNode[];
  edges: Edge[];
}

export interface ExplorerReport {
  meta: ReportMeta;
  summary: StackSummary;
  architecture: Architecture;
  flows: Flow[];
}
