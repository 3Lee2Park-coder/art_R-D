/** HTML mini-bars — 퍼널·스타일 분포 */

export function MiniBars({
  rows,
  mode = "absolute",
}: {
  rows: { label: string; value: number; pct: number }[];
  /** absolute: 값 숫자 / percent: 값% 표시 */
  mode?: "absolute" | "percent";
}) {
  if (rows.length === 0 || rows.every((r) => r.value === 0)) {
    return <div className="studio-empty">데이터 부족</div>;
  }
  return (
    <div className="mini-bars">
      {rows.map((row) => (
        <div className="bar-row" key={row.label}>
          <span>{row.label}</span>
          <div className="track">
            <div className="fill" style={{ width: `${Math.min(100, row.pct)}%` }} />
          </div>
          <b>{mode === "percent" ? `${row.value}%` : row.value}</b>
        </div>
      ))}
    </div>
  );
}
