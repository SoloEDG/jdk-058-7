import { useEffect, useRef } from 'react';
import { Waves } from 'lucide-react';
import { WORLD } from '../../../shared/geometry';
import type { InterceptResult } from '../model/types';
import { drawChannel } from '../lib/drawChannel';
import { explainShift } from '../lib/explain';

export function ChannelChart({ result }: { result: InterceptResult }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    drawChannel(ctx, {
      splits: result.hydraulics.splits,
      releaseSpan: result.config.releaseSpan,
      releaseVolume: result.totals.released,
      head: result.hydraulics.head,
      errorDrift: result.config.error,
      bottleneck: result.stations.A.overflow > result.stations.B.overflow ? 'A' : 'B',
      bars: {
        A: { potential: result.stations.A.potential, captured: result.stations.A.captured, outside: result.stations.A.outside },
        B: { potential: result.stations.B.potential, captured: result.stations.B.captured, outside: result.stations.B.outside },
      },
      windows: { A: result.stations.A.window, B: result.stations.B.window },
    });
  }, [result]);
  return <section className="panel channel">
    <header className="panel-head"><div><Waves size={17}/><h2>分叉水道扫描</h2></div><span className="instrument">同一水团 · 两处截取</span></header>
    <div className="chart-screen"><canvas ref={ref} width={WORLD.width} height={372} aria-label="分叉水道示意图：上游释放段、叉口、三条回流环与两处取样点，柱形表示可到达与实际分配的体积"/></div>
    <footer className="chart-legend">
      <span><i className="swatch captured"/>实取</span>
      <span><i className="swatch reachable"/>可到达未分配</span>
      <span><i className="swatch outside"/>未到达 / 出界</span>
      <span className="caveat">柱顶虚线为可到达的体量；瓶容量不足的部分标为可到达未分配。</span>
      <span className="caveat" role="status">{explainShift(result)}</span>
    </footer>
  </section>;
}
