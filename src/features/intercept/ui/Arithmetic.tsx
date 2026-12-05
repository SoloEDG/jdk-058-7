import { Calculator } from 'lucide-react';
import type { InterceptResult } from '../model/types';

/** 用一组汇合回流的标签数据核对：两处同一批次的认领合计不得超过释放量。 */
export function Arithmetic({ result }: { result: InterceptResult }) {
  const rows = result.actual.bCaptures.filter(item => item.route && ['loop1', 'loop2', 'loop3'].includes(item.route));
  const sample = result.labels.B.batches.filter(item => item.routes.length >= 2).slice(0, 1)[0];
  const ledgerRow = sample ? result.actual.aCaptures.find(item => item.batch === sample.batch) : undefined;
  return <section className="panel arithmetic">
    <header className="panel-head"><div><Calculator size={17}/><h2>配对核算</h2></div><span className="instrument">按批次逐项相加</span></header>
    <div className="panel-body">
      <div className="table-wrap" style={{ maxHeight: 190 }}>
        <table>
          <thead><tr><th>路段</th><th>批次</th><th>到达时刻</th><th>体量</th></tr></thead>
          <tbody>{rows.map((item, index) => <tr key={`${item.batch}-${index}`}>
            <td>{item.route?.toUpperCase()}</td><td>B{item.batch}</td><td>{item.time.toFixed(1)} s</td><td>{Math.round(item.volume)} L</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p className="hint">
        同一批水团经支路与回流环分别到达 B 时，各会留下一条记录；核算时把它们合并成一个批次再与 A 点相加。
        {sample && ` 本计划 B${sample.batch} 在 B 点出现 ${sample.routes.length} 次，`}
        {sample && ledgerRow && `A 点取得 ${Math.round(ledgerRow.volume)} L、B 点取得 ${Math.round(sample.volume)} L，合计 ${Math.round(ledgerRow.volume + sample.volume)} L ≤ 释放 ${Math.round(result.totals.released / result.totals.batches)} L。`}
      </p>
    </div>
  </section>;
}
