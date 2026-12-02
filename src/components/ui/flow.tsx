import { FLOW } from "@/lib/work";

/** The FAIDA workflow, redrawn. Real text, so it stays readable at any size. */
export function Flow() {
  return (
    <ol className="flow">
      {FLOW.map((s) => (
        <li key={s.t}>
          <span className="flow-t">{s.t}</span>
          <span className="flow-d">{s.d}</span>
        </li>
      ))}
    </ol>
  );
}
