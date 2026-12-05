import { Table2 } from 'lucide-react';
import type { BatchLedger } from '../model/types';
import { batchColor } from '../lib/palette';

export function BatchTable({ ledger }: { ledger: BatchLedger[] }) {
  return <section className="panel ledger">
    <header className="panel-head"><div><Table2 size={17}/><h2>释放批次核对</h2></div><span className="instrument">A、B 合计不得超过释放量</span></header>
    <div className="panel-body">
      <div className="table-wrap">
        <table>
          <thead><tr><th>批次</th><th>释放</th><th>A 取得</th><th>B 取得</th><th>重复认领</th><th>存疑</th><th>出界</th><th>B 记录</th></tr></thead>
          <tbody>
            {ledger.map(item => {
              const claim = item.capturedA + item.capturedB;
              const over = claim > item.released + 1e-6;
              return <tr key={item.batch} className={`${over ? 'flagged' : ''} ${item.bPasses >= 2 ? 'multi' : ''}`}>
                <td><span className="chip" style={{ paddingRight: 6 }}><i style={{ background: batchColor(item.batch) }}/>B{item.batch}</span></td>
                <td>{Math.round(item.released)}</td>
<td>{Math.round(item.capturedA)}</td>
                <td>{Math.round(item.capturedB)}</td>
                <td>{over ? Math.round(claim - item.released) : 0}</td>
                <td>±{Math.round(item.uncertain)}</td>
                <td>{Math.round(item.escaped)}</td>
                <td>{item.bPasses}</td>
              </tr>;
            })}
          </tbody>
        </table>
      </div>
      <p className="hint">↺ 标记表示同一批水团在 B 点留下不止一条记录（支路或回流环各算一条）。多条记录不等于重复认领；只有 A、B 合计超过释放量时才记为重复。</p>
    </div>
  </section>;
}
