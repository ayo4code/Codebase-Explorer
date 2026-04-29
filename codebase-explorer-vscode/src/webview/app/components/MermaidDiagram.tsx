import React, { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';

interface Props {
  chart: string;
}

mermaid.initialize({
  startOnLoad: false,
  securityLevel: 'loose',
  theme: 'neutral',
});

export function MermaidDiagram({ chart }: Props) {
  const [svg, setSvg] = useState<string>('');
  const [failed, setFailed] = useState(false);
  const id = useId().replace(/:/g, '-');

  useEffect(() => {
    let cancelled = false;

    async function renderChart(): Promise<void> {
      try {
        const { svg: renderedSvg } = await mermaid.render(`mermaid-${id}`, chart);
        if (!cancelled) {
          setSvg(renderedSvg);
          setFailed(false);
        }
      } catch {
        if (!cancelled) {
          setSvg('');
          setFailed(true);
        }
      }
    }

    void renderChart();
    return () => {
      cancelled = true;
    };
  }, [chart, id]);

  if (failed) {
    return (
      <pre className="overflow-x-auto rounded-xl border p-4 text-xs">
        <code>{chart}</code>
      </pre>
    );
  }

  return (
    <div
      className="overflow-x-auto rounded-2xl border bg-white/40 p-4"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
