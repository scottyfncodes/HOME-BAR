/**
 * A measure set like a printed recipe. The display face has no ⅓ or ⅔, so every
 * fraction is built from figures; screen readers get the plain text.
 */
const PARTS: Record<string, [string, string]> = { '¼': ['1', '4'], '½': ['1', '2'], '¾': ['3', '4'], '⅓': ['1', '3'], '⅔': ['2', '3'] };

export function Measure({ text, className = '' }: { text: string; className?: string }) {
  if (!/[¼½¾⅓⅔]/.test(text)) return <span className={`measure ${className}`}>{text}</span>;
  return (
    <span className={`measure ${className}`}>
      <span aria-hidden="true">
        {text.split(/([¼½¾⅓⅔])/).map((piece, i) => {
          const parts = PARTS[piece];
          return parts ? <span className="frac" key={i}><span className="frac__n">{parts[0]}</span><span className="frac__bar">⁄</span><span className="frac__d">{parts[1]}</span></span> : piece;
        })}
      </span>
      <span className="vh">{text}</span>
    </span>
  );
}
