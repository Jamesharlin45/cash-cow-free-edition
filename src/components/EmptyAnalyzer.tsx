interface EmptyAnalyzerProps {
  title?: string;
  description?: string;
  codeHint?: string;
}

export function EmptyAnalyzer({ title, description, codeHint }: EmptyAnalyzerProps) {
  return (
    <div className="empty-analyzer" id="empty-predictions-analyzer">
      <div className="radar-wrap" aria-hidden="true">
        <div className="radar-ring-outer" />
        <div className="radar-ring-dashed" />
        <div className="radar-core">
          <div className="radar-dot" />
        </div>
      </div>
      {title && <h2 className="empty-title">{title}</h2>}
      {description && <p className="empty-desc">{description}</p>}
      {codeHint && <code className="empty-code-hint">{codeHint}</code>}
    </div>
  );
}
