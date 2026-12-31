interface EmptyAnalyzerProps {
  title?: string;
  description?: string;
  onAction?: () => void;
  actionLabel?: string;
}

export function EmptyAnalyzer({
  title = 'No Free Tips Listed for This Date',
  description = 'Select another date above or add a custom free prediction using the Free Tip Manager.',
  onAction,
  actionLabel,
}: EmptyAnalyzerProps) {
  return (
    <div className="empty-analyzer">
      <div className="radar-wrap" aria-hidden="true">
        <div className="radar-ring-outer" />
        <div className="radar-ring-dashed" />
        <div className="radar-core">
          <div className="radar-dot" />
        </div>
      </div>
      <h2 className="empty-title">{title}</h2>
      <p className="empty-desc">{description}</p>
      {onAction && actionLabel && (
        <button type="button" className="secondary-btn" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
