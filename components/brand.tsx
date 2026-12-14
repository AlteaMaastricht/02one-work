export default function Brand({ highlightWork = false }: { highlightWork?: boolean }) {
  return (
    <span className="brand">
      <span className="brand-symbol">02</span>
      <span className="brand-slash">/</span><span>ONE</span><span className={highlightWork ? "brand-period is-highlighted" : "brand-period"}>.</span><span className={highlightWork ? "brand-work is-highlighted" : "brand-work"}>work</span>
    </span>
  );
}
