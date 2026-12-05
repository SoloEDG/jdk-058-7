import type { CaptureEntry, ReleaseEntry } from './reconcile';

/** 一组带汇合回流的核对数据：第 2 批经南支与 R1 两路到达 B，第 4 批经北支与 R3 两路到达。 */
export const confluenceReleases: ReleaseEntry[] = [
  { batch: 1, released: 35 }, { batch: 2, released: 35 },
  { batch: 3, released: 35 }, { batch: 4, released: 35 },
];

export const confluenceCaptures: CaptureEntry[] = [
  { station: 'A', batch: 2, volume: 20 },
  { station: 'B', batch: 2, volume: 10, route: 'south' },
  { station: 'B', batch: 2, volume: 5, route: 'loop1' },
  { station: 'A', batch: 3, volume: 35 },
  { station: 'B', batch: 1, volume: 6, route: 'loop2' },
  { station: 'B', batch: 4, volume: 18, route: 'north' },
  { station: 'B', batch: 4, volume: 8, route: 'loop3' },
];

/** 反例：把第 2 批的南支样本再入账一次，合计超过 35 L，复核应报出重复量。 */
export const duplicatedCaptures: CaptureEntry[] = [
  ...confluenceCaptures,
  { station: 'B', batch: 2, volume: 10, route: 'south' },
];
