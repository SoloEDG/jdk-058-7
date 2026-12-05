import type { Point } from '../../../shared/geometry';

export type WindowSpec = {
  /** 取样窗口长度，秒。 */
  span: number;
  /** 瓶容量，升。 */
  capacity: number;
  /** 开窗时刻相对观测到时的偏移，秒。 */
  offset: number;
};
export type InterceptConfig = {
  releaseStart: number;
  releaseSpan: number;
  a: WindowSpec;
  b: WindowSpec;
  /** 同一组流速观测的时序误差，单位秒。 */
  error: number;
};
export type RouteId = 'north' | 'south' | 'loop1' | 'loop2' | 'loop3';
export const ROUTE_IDS: RouteId[] = ['north', 'south', 'loop1', 'loop2', 'loop3'];
export type StationId = 'A' | 'B';

export type Timing = { dA: number; dFork: number; routes: Record<RouteId, number> };
export type Hydraulics = {
  head: number;
  splits: Record<RouteId, number>;
  /** 真实传播时序。 */
  true: Timing;
  /** 同一组流速观测推算出的时序。 */
  observed: Timing;
};

export type Arrival = {
  time: number;
  batch: number;
  route: RouteId | null;
  volume: number;
};
export type Capture = {
  time: number;
  batch: number;
  route: RouteId | null;
  volume: number;
  station: StationId;
};
export type BatchLedger = {
  batch: number;
  releaseTime: number;
  released: number;
  capturedA: number;
  capturedB: number;
  uncertain: number;
  /** 越过截取点却未进入任何瓶子的体量。 */
  escaped: number;
  /** 该批水团在下游截取点出现的水道路线数。 */
  bPasses: number;
};

export type Simulation = {
  aArrivals: Arrival[];
  bArrivals: Arrival[];
  aCaptures: Capture[];
  bCaptures: Capture[];
  ledger: BatchLedger[];
};

export type BottleBatch = { batch: number; volume: number; uncertain: number; routes: RouteId[] };
export type BottleLabel = {
  station: StationId;
  captured: number;
  uncertain: number;
  outside: number;
  batches: BottleBatch[];
};

export type StationView = {
  window: [number, number];
  capacity: number;
  /** 实际封存的体量。 */
  captured: number;
  /** 受流速观测误差影响、来源存疑的体量。 */
  uncertain: number;
  /** 窗口内可到达的体量。 */
  potential: number;
  /** 瓶容量不足、可到达却未分到的体量。 */
  overflow: number;
  /** 完全在窗口之外、截取点之前的体量。 */
  outsideWindow: number;
  /** 越过截取点但未封存的总量。 */
  outside: number;
  observedPotential: number;
  observedCaptured: number;
  arrivals: Arrival[];
  captures: Capture[];
};

export type Totals = {
  batches: number;
  released: number;
  capturedA: number;
  capturedB: number;
  captured: number;
  uncertain: number;
  escaped: number;
  outsideA: number;
  outsideB: number;
  potentialA: number;
  potentialB: number;
  /** 单个释放批次在 A、B 两处合计被认领的最大体量。 */
  maxBatchClaim: number;
  /** 超过释放量的重复认领合计。 */
  overclaim: number;
};

export type Pairing = {
  shared: number[];
  aOnly: number[];
  bOnly: number[];
  neither: number[];
};

export type Verification = {
  ok: boolean;
  duplicate: number;
  loopCaptures: number;
  multiPassBatches: number;
  conservationGap: number;
};

export type InterceptResult = {
  config: InterceptConfig;
  hydraulics: Hydraulics;
  actual: Simulation;
  observed: Simulation;
  stations: Record<StationId, StationView>;
  labels: Record<StationId, BottleLabel>;
  totals: Totals;
  pairing: Pairing;
  verification: Verification;
};

/** 水道示意坐标，仅用于绘制。 */
export const CHANNEL: Record<string, Point> = {
  source: { x: 196, y: 128 }, releaseEnd: { x: 404, y: 128 },
  fork: { x: 493, y: 128 }, join: { x: 764, y: 205 },
  stationA: { x: 352, y: 128 }, stationB: { x: 764, y: 205 },
  outflow: { x: 888, y: 250 },
};
