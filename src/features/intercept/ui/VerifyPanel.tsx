import { ShieldCheck, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import type { InterceptResult } from '../model/types';
import { reconcile } from '../model/reconcile';
import { confluenceCaptures, confluenceReleases, duplicatedCaptures } from '../model/fixtures';
import { releaseBatches } from '../model/simulate';

export function VerifyPanel({ result }: { result: InterceptResult }) {
  const [showCounter, setShowCounter] = useState(false);
  const [showLive, setShowLive] = useState(false);
  const fixture = reconcile(confluenceReleases, showCounter ? duplicatedCaptures : confluenceCaptures);
  const captures = [
    ...result.actual.aCaptures.map(item => ({ station: 'A' as const, batch: item.batch, volume: item.volume, route: item.route })),
    ...result.actual.bCaptures.map(item => ({ station: 'B' as const, batch: item.batch, volume: item.volume, route: item.route })),
  ];
  const live = reconcile(
    releaseBatches(result.config).map(item => ({ batch: item.batch, released: item.volume })),
    captures,
  );
  return <section className="panel verify">
    <header className="panel-head"><div><ShieldCheck size={17}/><h2>采样复核</h2></div><span className="instrument">汇合回流数据</span></header>
    <div className="panel-body">
      <div className="recon">
        <div className="recon-head">
          <span className={`badge ${fixture.ok ? '' : 'bad'}`}>{fixture.ok ? <ShieldCheck size={12}/> : <ShieldAlert size={12}/>} {fixture.ok ? '无重复认领' : `重复 ${Math.round(fixture.duplicate)} L`}</span>
          <button className="icon" onClick={() => setShowCounter(v => !v)}>{showCounter ? '载入正确记录' : '载入重复记录'}</button>
        </div>
        <div className="table-wrap" style={{ maxHeight: 180 }}>
          <table>
            <thead><tr><th>批次</th><th>释放</th><th>A</th><th>B</th><th>B 记录</th><th>重复</th></tr></thead>
            <tbody>
              {fixture.batches.map(item => <tr key={item.batch} className={item.duplicate > 0 ? 'flagged' : ''}>
                <td>B{item.batch}</td><td>{item.released}</td><td>{item.claimedA}</td><td>{item.claimedB}</td><td>{item.passes}</td><td>{item.duplicate}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <p className="hint">这组数据里，批次 B2 经南支与 R1 两路到达下游，B4 经北支与 R3 两路到达。正确记录中同一批的多条轨迹只认领一份；切换到重复记录后，B2 在两处合计 45 L 超过释放 35 L，复核报出 10 L 重复。</p>
        <div className="recon-head">
          <span className={`badge ${result.verification.ok ? '' : 'bad'}`}>{result.verification.ok ? <ShieldCheck size={12}/> : <ShieldAlert size={12}/>} {result.verification.ok ? '当前计划守恒' : '当前计划存在重复'}</span>
          <button className="icon" onClick={() => setShowLive(v => !v)}>{showLive ? '隐藏现场记录' : '现场记录'}</button>
        </div>
        {showLive && <div className="table-wrap" style={{ maxHeight: 150 }}>
          <table>
            <thead><tr><th>批次</th><th>释放</th><th>A</th><th>B</th><th>重复</th></tr></thead>
            <tbody>{live.batches.map(item => <tr key={item.batch}>
              <td>B{item.batch}</td><td>{item.released}</td><td>{Math.round(item.claimedA)}</td><td>{Math.round(item.claimedB)}</td><td>{Math.round(item.duplicate)}</td>
            </tr>)}</tbody>
          </table>
        </div>}
        <div className="stat-row">
          <div className="stat"><small>重复认领</small><strong>{Math.round(result.totals.overclaim)} L</strong><em>上限 0 L</em></div>
          <div className="stat"><small>回流环取得</small><strong>{Math.round(result.verification.loopCaptures)} L</strong><em>经 R1–R3 到达 B</em></div>
          <div className="stat"><small>多路到达批次</small><strong>{result.verification.multiPassBatches}</strong><em>见批次表 ↺</em></div>
        </div>
        <p className="hint">守恒差 {result.verification.conservationGap.toFixed(1)} L；释放 − A − B − 出界 应恒为 0。汇合回流可能让同一批水团在 B 留下多条记录，模型按到达顺序只入账一次。</p>
      </div>
    </div>
  </section>;
}
