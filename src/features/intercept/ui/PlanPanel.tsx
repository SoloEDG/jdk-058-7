import { SlidersHorizontal } from 'lucide-react';
import type { InterceptConfig } from '../model/types';
import { ERROR_STEPS } from '../model/config';

type Props = {
  pending: InterceptConfig;
  update: <K extends keyof InterceptConfig>(key: K, value: InterceptConfig[K]) => void;
  updateWindow: (station: 'a' | 'b', key: keyof InterceptConfig['a'], value: number) => void;
  apply: () => void;
  reset: () => void;
  dirty: boolean;
  observed: { aStart: number; bStart: number; dA: number; dB: number };
};

function Field({ label, value, min, max, step, onChange, unit }: {
  label: string; value: number; min: number; max: number; step: number; unit: string;
  onChange: (value: number) => void;
}) {
  return <label className="field">
    <span>{label}<strong>{value.toFixed(step < 1 ? 1 : 0)} {unit}</strong></span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(+event.target.value)} aria-label={label}/>
  </label>;
}

export function PlanPanel({ pending, update, updateWindow, apply, reset, dirty, observed }: Props) {
  return <section className="panel plan">
    <header className="panel-head"><div><SlidersHorizontal size={17}/><h2>释放与截取计划</h2></div><span className="instrument">{dirty ? '未应用' : '已应用'}</span></header>
    <div className="panel-body">
      <Field label="上游释放段" value={pending.releaseSpan} min={3} max={12} step={1} unit="s" onChange={value => update('releaseSpan', value)}/>
      <div className="window-card">
        <header><strong>A 点截取窗口</strong><small>{observed.aStart.toFixed(1)} → {(observed.aStart + pending.a.span).toFixed(1)} s</small></header>
        <Field label="窗口长度" value={pending.a.span} min={1} max={12} step={1} unit="s" onChange={value => updateWindow('a', 'span', value)}/>
        <Field label="瓶容量" value={pending.a.capacity} min={20} max={200} step={10} unit="L" onChange={value => updateWindow('a', 'capacity', value)}/>
        <Field label="开窗偏移" value={pending.a.offset} min={-3} max={4} step={1} unit="s" onChange={value => updateWindow('a', 'offset', value)}/>
      </div>
      <div className="window-card">
        <header><strong>B 点截取窗口</strong><small>{observed.bStart.toFixed(1)} → {(observed.bStart + pending.b.span).toFixed(1)} s</small></header>
        <Field label="窗口长度" value={pending.b.span} min={4} max={16} step={1} unit="s" onChange={value => updateWindow('b', 'span', value)}/>
        <Field label="瓶容量" value={pending.b.capacity} min={30} max={200} step={5} unit="L" onChange={value => updateWindow('b', 'capacity', value)}/>
        <Field label="开窗偏移" value={pending.b.offset} min={-4} max={6} step={1} unit="s" onChange={value => updateWindow('b', 'offset', value)}/>
      </div>
      <div className="field">
        <span>流速观测误差<strong>±{pending.error.toFixed(0)} s</strong></span>
        <div className="error-row" role="group" aria-label="流速观测误差">
          {ERROR_STEPS.map(step => <button key={step} type="button" aria-pressed={pending.error === step} onClick={() => update('error', step)}>{step === 0 ? '标定' : `±${step}`}</button>)}
        </div>
      </div>
      <div className="dirty-bar">
        <small>{dirty ? '改动尚未应用，扫描图仍显示上一组计划' : '扫描图与计划一致'}</small>
        <button className="action" onClick={apply} disabled={!dirty}>应用计划</button>
        <button className="icon" onClick={reset} aria-label="恢复默认计划">重置</button>
      </div>
      <p className="hint">同一组流速观测同时决定两处窗口：A 在观测到时后开窗，B 在最短支路观测到时后开窗。上游多开一秒会抬高叉口水头并改变回流环的分流。</p>
    </div>
  </section>;
}
