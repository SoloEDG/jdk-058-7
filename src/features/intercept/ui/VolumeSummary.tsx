import { Gauge } from 'lucide-react';
import { StackedBar } from './StackedBar';
import type { InterceptResult } from '../model/types';

const pct = (part: number, total: number) => total > 0 ? Math.min(100, Math.round(part / total * 100)) : 0;

export function VolumeSummary({ result }: { result: InterceptResult }) {
  const { totals, stations } = result;
  const outside = totals.outsideA + totals.outsideB;
  return <section className="panel summary">
    <header className="panel-head"><div><Gauge size={17}/><h2>体积分配与配对</h2></div><span className="instrument">释放 {Math.round(totals.released)} L</span></header>
    <div className="panel-body">
      <div className="stat-block">
        {(['A', 'B'] as const).map(id => {
          const station = stations[id];
          return <div key={id}>
            <div className="gauge-pair">
              <div className="gauge"><span>{id} 实取</span><strong>{Math.round(station.captured)} L</strong><small>{pct(station.captured, station.potential)}%</small></div>
              <StackedBar height={11} segments={[
                { value: station.captured, color: 'var(--bright)', label: '实取' },
                { value: station.overflow, color: '#f1c58999', label: '可到达未分配' },
                { value: station.outsideWindow, color: '#4b6b74', label: '未到达窗口' },
              ]} scale={Math.max(station.potential, station.captured + station.overflow + station.outsideWindow) || 1}/>
            </div>
            <p className="hint">
              可到达 {Math.round(station.potential)} L · 过点未封存 {Math.round(station.outside)} L
              {station.overflow > 0 && `（其中容量不足 ${Math.round(station.overflow)} L）`}
              {station.outsideWindow > 0 && `（窗口外 ${Math.round(station.outsideWindow)} L）`}
              {station.uncertain > 0 && ` · 存疑 ${Math.round(station.uncertain)} L`}
            </p>
          </div>;
        })}
        <div className="stat-row">
          <div className="stat"><small>两处合计</small><strong>{Math.round(totals.captured)} L</strong><em>释放 {Math.round(totals.released)} L</em></div>
          <div className="stat"><small>未确认来源</small><strong>{Math.round(totals.uncertain)} L</strong><em>受 ±{result.config.error.toFixed(0)} s 影响</em></div>
          <div className="stat"><small>两处皆未封存</small><strong>{Math.round(totals.escaped)} L</strong><em>过点未封存合计 {Math.round(outside)} L</em></div>
        </div>
        <div className="tag-list" aria-label="样本配对">
          <span className="chip"><i style={{ background: '#96eed4' }}/>共有 {result.pairing.shared.length} 批</span>
          <span className="chip"><i style={{ background: '#f1c589' }}/>仅 A {result.pairing.aOnly.length} 批</span>
          <span className="chip"><i style={{ background: '#8ea8ff' }}/>仅 B {result.pairing.bOnly.length} 批</span>
          <span className="chip"><i style={{ background: '#5e848c' }}/>两处皆无 {result.pairing.neither.length} 批</span>
        </div>
        <p className="hint">共有批次 <strong>{result.pairing.shared.map(n => `B${n}`).join('、') || '无'}</strong>：两处标签引用同一释放批次时可交叉核对；仅在一处出现的批次不能与另一处配对。</p>
      </div>
    </div>
  </section>;
}
