import type { Arrival, Capture } from '../model/types';

export type FlowReading = { at: number; mean: number; count: number };

/**
 * 一组流速观测：把两处水道上的到达时刻合并成连续记录。
 * 同一个释放批次的多次回流会留下相近的到时，因此流速误差会同时影响 A、B 两处窗口。
 */
export function flowReadings(arrivals: Arrival[]) {
  const rows = arrivals.map(item => ({ at: item.time, value: item.volume })).sort((p, q) => p.at - q.at);
  return rows;
}

export function arrivalsByBatch(arrivals: Arrival[]) {
  const map = new Map<number, Arrival[]>();
  for (const arrival of arrivals) {
    const list = map.get(arrival.batch) ?? [];
    list.push(arrival);
    map.set(arrival.batch, list);
  }
  return map;
}

export function capturesByBatch(captures: Capture[]) {
  const map = new Map<number, Capture[]>();
  for (const capture of captures) {
    const list = map.get(capture.batch) ?? [];
    list.push(capture);
    map.set(capture.batch, list);
  }
  return map;
}

/** 每秒合并观测到的到达事件，供下方流速表使用。 */
export function readingsPerSecond(arrivals: Arrival[]): FlowReading[] {
  const buckets = new Map<number, { mean: number; count: number }>();
  for (const arrival of flowReadings(arrivals)) {
    const key = Math.round(arrival.at);
    const bucket = buckets.get(key) ?? { mean: 0, count: 0 };
    bucket.mean += arrival.value; bucket.count += 1;
    buckets.set(key, bucket);
  }
  return [...buckets.entries()].sort((p, q) => p[0] - q[0]).map(([at, value]) => ({ at, mean: value.mean, count: value.count }));
}
