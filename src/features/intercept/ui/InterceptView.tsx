import { useMemo, useState } from 'react';
import { Anchor, Waves } from 'lucide-react';
import { hydraulics, windowStarts } from '../model/hydraulics';
import { simulate } from '../model/simulate';
import { useIntercept } from '../model/useIntercept';
import { ChannelChart } from './ChannelChart';
import { PlanPanel } from './PlanPanel';
import { VolumeSummary } from './VolumeSummary';
import { TradeoffPanel } from './TradeoffPanel';
import { BatchTable } from './BatchTable';
import { LabelPanel } from './LabelPanel';
import { VerifyPanel } from './VerifyPanel';
import { Arithmetic } from './Arithmetic';
import { MissionLog } from './MissionLog';

const SCANNED = [5, 6, 7, 8];
const activeOf = (releaseSpan: number, error: number) => `${releaseSpan}s·±${error}`;

export function InterceptView() {
  const state = useIntercept();

  const observed = useMemo(() => {
    const h = hydraulics(state.pending.releaseSpan, state.pending.a.span, state.pending.a.capacity, state.pending.error);
    const starts = windowStarts(state.pending.releaseStart, h, state.pending.a.offset, state.pending.b.offset);
    return { aStart: starts.aStart, bStart: starts.bStart, dA: h.observed.dA, dB: h.observed.dFork + h.observed.routes.north };
  }, [state.pending]);

  const scenarios = useMemo(() => {
    const base = state.config;
    const list = SCANNED.map(span => simulate({ ...base, releaseSpan: span }));
    for (const error of [2, 4]) list.push(simulate({ ...base, error }));
    return list;
  }, [state.config]);

  const active = activeOf(state.config.releaseSpan, state.config.error);

  function select(label: string) {
    const scenario = scenarios.find(item => activeOf(item.config.releaseSpan, item.config.error) === label);
    if (!scenario) return;
    state.select({ ...state.config, releaseSpan: scenario.config.releaseSpan, error: scenario.config.error });
  }

  const result = state.result;
  return <main className="workspace">
    <header className="masthead">
      <div className="mast-id"><div className="brand-mark"><Waves size={26}/></div><div><span>SPLIT CHANNEL / TRACER SURVEY</span><h1>分叉水道 <small>同团水双点截取</small></h1></div></div>
      <div className="operation">
        <span>释放批次 {result.totals.batches} 团 · 水头 ×{result.hydraulics.head.toFixed(2)}</span>
        <strong>{Math.round(result.totals.captured)} <small>/ {Math.round(result.totals.released)} L</small></strong>
      </div>
    </header>
    <div className="deck">
      <div className="side">
        <ChannelChart result={result}/>
        <VolumeSummary result={result}/>
        <TradeoffPanel result={result} scenarios={scenarios} active={active} select={select}/>
      </div>
      <aside className="side">
        <PlanPanel
          pending={state.pending} update={state.update} updateWindow={state.updateWindow}
          apply={state.apply} reset={state.reset} dirty={state.dirty} observed={observed}/>
        <LabelPanel result={result}/>
        <MissionLog result={result} log={state.log} reset={state.reset}/>
      </aside>
      <div className="side">
        <VerifyPanel result={result}/>
        <BatchTable ledger={result.actual.ledger}/>
        <Arithmetic result={result}/>
      </div>
    </div>
    <footer className="ship"><span><Anchor size={15}/> 北沟水文站 · 示踪释放批次</span><span>窗口左闭右开 · 汇合回流只计一次</span></footer>
  </main>;
}
