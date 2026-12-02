/** The brand, as text: emerald braces, off-white word. */
export function Mark({ className }: { className?: string }) {
  return (
    <span className={`mark ${className ?? ""}`}>
      <span className="mark-b" aria-hidden>
        {"{"}
      </span>
      alqode
      <span className="mark-b" aria-hidden>
        {"}"}
      </span>
    </span>
  );
}
