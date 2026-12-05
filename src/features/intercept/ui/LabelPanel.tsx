import { Copy, FlaskConical, Tag } from 'lucide-react';
import { useState } from 'react';
import type { InterceptResult } from '../model/types';
import { labelCsv, labelLines } from '../lib/labels';
import { batchColor } from '../lib/palette';

export function LabelPanel({ result }: { result: InterceptResult }) {
  const [copied, setCopied] = useState<'csv' | 'text' | null>(null);
  const line = result.pairing.shared.length
    ? `共有批次：${result.pairing.shared.map(n => `B${n}`).join('、')}`
    : '两处样本没有可配对的共有批次';
  async function copy(kind: 'csv' | 'text') {
    const body = kind === 'csv'
      ? [labelCsv(result.labels.A, result.config), labelCsv(result.labels.B, result.config)].join('\n')
      : [result.labels.A, result.labels.B].flatMap(label => [`【${label.station} 点】`, ...labelLines(label, result.config)].map(row => row)).join('\n');
    try {
      await navigator.clipboard.writeText(body);
      setCopied(kind);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      setCopied(null);
    }
  }
  return <section className="panel labels">
    <header className="panel-head"><div><Tag size={17}/><h2>瓶签与取得量</h2></div><span className="instrument">{line}</span></header>
    <div className="panel-body">
      <div className="label-grid">
        {(['A', 'B'] as const).map(id => {
          const label = result.labels[id];
          const station = result.stations[id];
          return <div key={id}>
            <span className="tag">取样点 {id}</span>
            <strong>{Math.round(label.captured)} L 取得</strong>
            <small>未确认来源 {Math.round(label.uncertain)} L</small>
            <small>离开本点未封存 {Math.round(label.outside)} L</small>
            <div className="tag-list">
              {label.batches.length ? label.batches.map(item => <span className="chip" key={item.batch}>
                <i style={{ background: batchColor(item.batch) }}/>B{item.batch} {Math.round(item.volume)} L
              </span>) : <small>未封存任何批次</small>}
            </div>
            <small>窗口 {station.window[0].toFixed(1)}–{station.window[1].toFixed(1)} s · 瓶 {station.capacity} L</small>
          </div>;
        })}
      </div>
      {(['B'] as const).map(id => {
        const label = result.labels[id];
        return <div key={id}>
          <div className="tag-list">
            {label.batches.filter(item => item.routes.length > 1).map(item => <span className="chip uncertain" key={item.batch}>
              <i style={{ background: batchColor(item.batch) }}/>B{item.batch} 经 {item.routes.map(route => route.toUpperCase()).join(' + ')} 多路到达
            </span>)}
          </div>
        </div>;
      })}
      <div className="copy-row">
        <button className="icon" onClick={() => copy('text')}><Copy size={14}/>{copied === 'text' ? '已复制' : '复制瓶签'}</button>
        <button className="icon" onClick={() => copy('csv')}><FlaskConical size={14}/>{copied === 'csv' ? '已复制' : '复制 CSV'}</button>
      </div>
      <p className="hint">标签按释放批次给出取得量；未确认来源是流速观测误差可能改变归属的那一部分；离开本点未封存量包含容量不足与窗口外到达，其中 A 点的这部分仍可能在下游 B 被截取，因此与全局出界量不同。</p>
    </div>
  </section>;
}
