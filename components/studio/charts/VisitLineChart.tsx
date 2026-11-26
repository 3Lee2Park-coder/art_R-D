/** HTML lineSvg → React SVG (날짜별 고유 체크인) */

export function VisitLineChart({
  points,
}: {
  points: { label: string; count: number }[];
}) {
  if (points.length === 0) {
    return <div className="studio-empty">아직 수집된 방문 데이터가 없습니다.</div>;
  }
  const values = points.map((p) => p.count);
  const labels = points.map((p) => p.label);
  const w = 640;
  const h = 205;
  const l = 28;
  const r = 12;
  const t = 16;
  const b = 35;
  const iw = w - l - r;
  const ih = h - t - b;
  const max = Math.max(1, ...values) * 1.18;
  const pts = values.map((v, i) => [
    l + (values.length === 1 ? iw / 2 : (i * iw) / (values.length - 1)),
    t + ih - (v / max) * ih,
  ] as const);
  const poly = pts.map((p) => p.join(",")).join(" ");
  const area = `${l},${t + ih} ${poly} ${l + iw},${t + ih}`;
  const idx = [
    0,
    Math.round((values.length - 1) * 0.25),
    Math.round((values.length - 1) * 0.5),
    Math.round((values.length - 1) * 0.75),
    values.length - 1,
  ].filter((v, i, a) => a.indexOf(v) === i);

  return (
    <svg
      className="chart-svg"
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label="날짜별 QR 체크인 추이"
    >
      <g className="chart-grid">
        <path
          d={`M${l} ${t + ih * 0.25}H${w - r}M${l} ${t + ih * 0.5}H${w - r}M${l} ${t + ih * 0.75}H${w - r}M${l} ${t + ih}H${w - r}`}
        />
      </g>
      <polygon className="chart-area" points={area} />
      <polyline className="chart-line" points={poly} fill="none" />
      {pts.map((p, i) => (
        <circle key={labels[i]} className="chart-point" cx={p[0]} cy={p[1]} r={3.5}>
          <title>
            {labels[i]} · {values[i]}세션
          </title>
        </circle>
      ))}
      {idx.map((i) => (
        <text
          key={`ax-${i}`}
          className="chart-axis"
          x={pts[i]![0]}
          y={h - 9}
          textAnchor="middle"
        >
          {labels[i]}
        </text>
      ))}
    </svg>
  );
}
