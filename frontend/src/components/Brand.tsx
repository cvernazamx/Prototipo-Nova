export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand${compact ? ' brand--compact' : ''}`} aria-label="Comercial Nova">
      <span className="brand-mark" aria-hidden="true">
        N
      </span>
      <span className="brand-type">
        <strong>NOVA</strong>
        <small>comercial</small>
      </span>
    </div>
  );
}
