export function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <svg className="spark" aria-hidden="true" />;
  const min = Math.min(...values);
  const range = Math.max(...values) - min;
  const points = values
    .map((v, i) => `${(i / (values.length - 1)) * 100},${range === 0 ? 26 : 26 - ((v - min) / range) * 22}`)
    .join(' ');
  return (
    <svg className="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points} />
    </svg>
  );
}
