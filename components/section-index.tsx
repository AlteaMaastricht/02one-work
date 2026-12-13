export function SectionIndex({ left = "", right }: { left?: string; right: string }) {
  return <div className="section-index" data-index><span>{left}</span><span>{right}</span><i className="rule" aria-hidden="true" /></div>;
}
