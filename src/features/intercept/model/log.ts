import type { InterceptResult } from './types';

export type LogEntry = { at: string; plan: string; note: string };

export const planLabel = (config: InterceptConfigLike) =>
  `释放 ${config.releaseSpan}s · A ${config.a.span}s/${config.a.capacity}L · B ${config.b.span}s/${config.b.capacity}L · 误差 ±${config.error}s`;
type InterceptConfigLike = InterceptResult['config'];

/** 任务记录汇总：每份瓶签都带取得量、未确认来源与出界量。 */
export function missionRecord(result: InterceptResult, log: LogEntry[]) {
  return {
    plan: planLabel(result.config),
    hydraulic: { head: result.hydraulics.head, splits: result.hydraulics.splits, windows: { A: result.stations.A.window, B: result.stations.B.window } },
    stations: (['A', 'B'] as const).map(id => ({
      station: id,
      captured: result.labels[id].captured,
      uncertain: result.labels[id].uncertain,
      outside: result.labels[id].outside,
      batches: result.labels[id].batches.map(item => ({ batch: item.batch, volume: item.volume, uncertain: item.uncertain, routes: item.routes })),
    })),
    pairing: result.pairing,
    verification: result.verification,
    log,
  };
}

export function recordCsv(result: InterceptResult) {
  const rows = [['station', 'batch', 'volume_l', 'uncertain_l', 'outside_l', 'routes']];
  for (const id of ['A', 'B'] as const) {
    const label = result.labels[id];
    for (const item of label.batches) {
      rows.push([id, String(item.batch), item.volume.toFixed(1), item.uncertain.toFixed(1), label.outside.toFixed(1), item.routes.join('|')]);
    }
  }
  return rows.map(row => row.join(',')).join('\n');
}
