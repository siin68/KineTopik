export function Progress({
  value,
  "aria-label": label,
}: {
  value: number;
  "aria-label": string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      style={{
        width: "100%",
        height: 10,
        borderRadius: 99,
        background: "var(--muted)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: clamped + "%",
          height: "100%",
          background: "linear-gradient(90deg, var(--primary), var(--jade))",
          borderRadius: 99,
          transition: "width 240ms ease",
        }}
      />
    </div>
  );
}
