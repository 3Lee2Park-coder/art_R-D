/** HTML hourlyChart → React (2시간 단위 막대) */

export function HourlyBarChart({
  points,
}: {
  points: { label: string; count: number }[];
}) {
  if (points.length === 0) {
    return <div className="studio-empty">아직 수집된 방문 데이터가 없습니다.</div>;
  }
  const max = Math.max(1, ...points.map((p) => p.count));
  return (
    <div className="hour-bars">
      {points.map((p) => (
        <div className="hour-bar" key={p.label}>
          <span className="bar-value">{p.count}</span>
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{ height: `${(p.count / max) * 100}%` }}
            />
          </div>
          <small>{p.label}</small>
        </div>
      ))}
    </div>
  );
}
