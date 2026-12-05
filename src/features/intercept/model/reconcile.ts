import type { RouteId } from './types';

export type ReleaseEntry = { batch: number; released: number };
export type CaptureEntry = {
  station: 'A' | 'B';
  batch: number;
  volume: number;
  route?: RouteId | null;
};

export type BatchAudit = {
  batch: number;
  released: number;
  claimedA: number;
  claimedB: number;
  /** 该批水团的下游记录条数（含汇合回流），用于核对同一批的多条轨迹。 */
  passes: number;
  /** A、B 两处合计超过释放量的部分。 */
  duplicate: number;
};

export type ReconcileResult = {
  batches: BatchAudit[];
  duplicate: number;
  claimed: number;
  unclaimed: number;
  ok: boolean;
};

/**
 * 把两处瓶子的认领量按释放批次汇总。汇合回流会让同一批水团在下游
 * 出现多次，但如果两次采样各记一份、合计超过释放量，就判为重复认领。
 */
export function reconcile(releases: ReleaseEntry[], captures: CaptureEntry[]): ReconcileResult {
  const releaseMap = new Map(releases.map(item => [item.batch, item.released]));
  const batchSet = new Set([...releaseMap.keys(), ...captures.map(item => item.batch)]);
  const batches: BatchAudit[] = [...batchSet].sort((p, q) => p - q).map(batch => {
    const released = releaseMap.get(batch) ?? 0;
    const mine = captures.filter(item => item.batch === batch);
    const claimedA = mine.filter(item => item.station === 'A').reduce((sum, item) => sum + item.volume, 0);
    const claimedB = mine.filter(item => item.station === 'B').reduce((sum, item) => sum + item.volume, 0);
    const passes = mine.filter(item => item.station === 'B').length;
    const duplicate = Math.max(0, claimedA + claimedB - released);
    return { batch, released, claimedA, claimedB, passes, duplicate };
  });
  const duplicate = batches.reduce((sum, item) => sum + item.duplicate, 0);
  const claimed = batches.reduce((sum, item) => sum + item.claimedA + item.claimedB, 0);
  const released = batches.reduce((sum, item) => sum + item.released, 0);
  return { batches, duplicate, claimed, unclaimed: Math.max(0, released - claimed), ok: duplicate <= 1e-6 };
}
