export interface ReportMeta {
  project: string;
  generated_at: string;
  version: string;
  tier: 'quick-scan' | 'deep-dive' | 'full-report';
  user_intent: string;
}

export interface SourceLocation {
  file: string;
  line: number;
}

export interface OverviewModule {
  id: string;
  label: string;
  summary_markdown: string;
  files: string[];
  annotations: Record<string, string>;
}

export interface OverviewSection {
  summary_markdown: string;
  architecture_markdown: string;
  architecture_mermaid: string;
  modules: OverviewModule[];
}

export interface FlowNode {
  id: string;
  label: string;
  description: string;
  tech: string[];
  code_snippet: string | null;
  source_location: SourceLocation | null;
  annotations: Record<string, string>;
}

export interface Edge {
  from: string;
  to: string;
  label?: string;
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
  overview: OverviewSection;
  flows: Flow[];
}
