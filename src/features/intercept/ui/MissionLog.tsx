import { ClipboardList, Download } from 'lucide-react';
import type { LogEntry } from '../model/log';
import type { InterceptResult } from '../model/types';
import { missionRecord, planLabel } from '../model/log';

export function MissionLog({ result, log, reset }: { result: InterceptResult; log: LogEntry[]; reset: () => void }) {
  function download() {
    const body = JSON.stringify(missionRecord(result, log), null, 2);
    const blob = new Blob([body], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'split-channel-mission.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }
  return <section className="panel mission">
    <header className="panel-head"><div><ClipboardList size={17}/><h2>任务记录</h2></div>
      <div className="mission-actions"><button className="icon" onClick={download} aria-label="下载任务记录" title="下载任务记录"><Download size={16}/></button><button className="icon" onClick={reset} aria-label="重置计划" title="重置计划">重置</button></div></header>
    <div className="panel-body">
      <p className="return-status" role="status">
        {result.verification.ok ? '守恒核对通过' : '存在重复认领'} · 释放 {Math.round(result.totals.released)} L
        {' · '}A {Math.round(result.labels.A.captured)} L / 未确认 {Math.round(result.labels.A.uncertain)} L / 离开本点未封存 {Math.round(result.labels.A.outside)} L
        {' · '}B {Math.round(result.labels.B.captured)} L / 未确认 {Math.round(result.labels.B.uncertain)} L / 离开本点未封存 {Math.round(result.labels.B.outside)} L
      </p>
      <ol className="event-list">{log.map((item, index) => <li key={log.length - index}>
        <time>{item.at}</time><span><strong>{item.plan}</strong> · {item.note}</span>
      </li>)}</ol>
    </div>
  </section>;
}
