import { GitBranch } from 'lucide-react';
import type { InterceptResult } from '../model/types';

type Props = {
  result: InterceptResult;
  scenarios: InterceptResult[];
  active: string;
  select: (label: string) => void;
};

const labelOf = (result: InterceptResult) => `${result.config.releaseSpan}s·±${result.config.error}`;

export function TradeoffPanel({ result, scenarios, active, select }: Props) {
  return <section className="panel tradeoff">
    <header className="panel-head"><div><GitBranch size={17}/><h2>截取窗口对比</h2></div><span className="instrument">同一组流速观测</span></header>
    <div className="panel-body">
      <div className="table-wrap">
        <table>
          <thead><tr><th>计划</th><th>A 实取</th><th>B 实取</th><th>共有批次</th><th>存疑</th><th>出界</th></tr></thead>
          <tbody>
            {scenarios.map(item => {
              const selected = labelOf(item) === active;
              return <tr key={labelOf(item)} className={selected ? 'flagged' : ''} onClick={() => select(labelOf(item))} style={{ cursor: 'pointer' }}>
                <td>{labelOf(item)}{selected ? ' ●' : ''}</td>
                <td>{Math.round(item.totals.capturedA)}/{Math.round(item.totals.potentialA)}</td>
                <td>{Math.round(item.totals.capturedB)}/{Math.round(item.totals.potentialB)}</td>
                <td>{item.pairing.shared.length} 批</td>
                <td>{Math.round(item.totals.uncertain)} L</td>
                <td>{Math.round(item.totals.escaped)} L</td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
      <p className="hint">每一行都是一组完整计划：释放段加 1 秒会抬高叉口的水头，既可能提前把支路里的水带到下游，也可能截走下游原本属于其他批次的瓶子容量。表中“实取/可到达”用于比较两种口径。</p>
    </div>
  </section>;
}
