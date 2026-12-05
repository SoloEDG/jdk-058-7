export type Segment = { value: number; color: string; label: string };

/** 横向堆叠条，用固定比例尺显示实取、可到达未分配与未到达的体量。 */
export function StackedBar({ segments, height = 9, scale }: { segments: Segment[]; height?: number; scale?: number }) {
  const total = segments.reduce((sum, segment) => sum + Math.max(0, segment.value), 0);
  const width = total > 0 ? total : 1;
  return <div className="stacked" role="img" aria-label={segments.map(segment => `${segment.label} ${Math.round(segment.value)} 升`).join('，')} style={{ height }}>
    {segments.map(segment => {
      const share = scale ? Math.max(0, segment.value) / scale * 100 : Math.max(0, segment.value) / width * 100;
      return <span key={segment.label} style={{ width: `${Math.min(100, share)}%`, background: segment.color }} title={`${segment.label} ${Math.round(segment.value)} L`}/>;
    })}
  </div>;
}
