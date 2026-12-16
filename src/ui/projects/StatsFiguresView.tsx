"use client";

/** One headline number of My stats: the figure, what it is. */
export function FigureView({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}
