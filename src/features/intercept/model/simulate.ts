import { hydraulics, LOOPS, RATE, windowStarts } from './hydraulics';
import { ROUTE_IDS } from './types';
import type {
  Arrival, BatchLedger, BottleBatch, BottleLabel, Capture, InterceptConfig,
  InterceptResult, Pairing, RouteId, Simulation, StationId, StationView, Totals, Verification,
} from './types';

export const BATCH_LENGTH = 1;
const EPS = 1e-6;

export type ReleaseBatch = { batch: number; time: number; volume: number };

export function releaseBatches(config: InterceptConfig): ReleaseBatch[] {
  const count = Math.max(1, Math.round(config.releaseSpan));
  return Array.from({ length: count }, (_, i) => ({
    batch: i + 1,
    time: config.releaseStart + i * BATCH_LENGTH,
    volume: RATE * BATCH_LENGTH,
  }));
}

type Run = {
  aArrivals: Arrival[]; bArrivals: Arrival[];
  aCaptures: Capture[]; bCaptures: Capture[];
  aByBatch: Map<number, number>; bByBatch: Map<number, number>;
};

function byBatch(captures: Capture[]) {
  const map = new Map<number, number>();
  for (const capture of captures) map.set(capture.batch, (map.get(capture.batch) ?? 0) + capture.volume);
  return map;
}

/** 窗口按左闭右开处理；按到达顺序分瓶，容量用尽后的到达量不再封存。 */
function allocate(arrivals: Arrival[], window: [number, number], capacity: number, station: StationId) {
  const captures: Capture[] = [];
  let left = capacity;
  const ordered = [...arrivals].sort((p, q) => p.time - q.time);
  for (const arrival of ordered) {
    if (!inside(arrival.time, window) || arrival.volume <= EPS) continue;
    const volume = Math.min(left, arrival.volume);
    if (volume <= EPS) continue;
    left -= volume;
    captures.push({ time: arrival.time, batch: arrival.batch, route: arrival.route, volume, station });
  }
  return captures;
}

const inside = (time: number, [from, to]: [number, number]) => time >= from - EPS && time < to - EPS;

/** 窗口内可到达的体量，不考虑瓶容量。 */
function reachable(arrivals: Arrival[], window: [number, number]) {
  return arrivals.reduce((sum, arrival) => inside(arrival.time, window) && arrival.volume > EPS ? sum + arrival.volume : sum, 0);
}

const sumMap = (map: Map<number, number>) => [...map.values()].reduce((sum, n) => sum + n, 0);

function run(config: InterceptConfig, windows: Record<StationId, [number, number]>, mode: 'true' | 'observed'): Run {
  const h = hydraulics(config.releaseSpan, config.a.span, config.a.capacity, config.error);
  const timing = h[mode];
  const batches = releaseBatches(config);
  const aArrivals: Arrival[] = batches.map(batch => ({
    time: batch.time + timing.dA, batch: batch.batch, route: null, volume: batch.volume,
  }));
  const aCaptures = allocate(aArrivals, windows.A, config.a.capacity, 'A');
  const aByBatch = byBatch(aCaptures);
  // 上游已封存的那一份不会再流到下游。
  const bArrivals: Arrival[] = [];
  for (const batch of batches) {
    const left = Math.max(0, batch.volume - (aByBatch.get(batch.batch) ?? 0));
    for (const route of ROUTE_IDS) {
      const volume = left * h.splits[route];
      if (volume <= EPS) continue;
      bArrivals.push({ time: batch.time + timing.dFork + timing.routes[route], batch: batch.batch, route, volume });
    }
  }
  const bCaptures = allocate(bArrivals, windows.B, config.b.capacity, 'B');
  return { aArrivals, bArrivals, aCaptures, bCaptures, aByBatch, bByBatch: byBatch(bCaptures) };
}

/** 观测误差造成的差额：实际分到与观测推算应分到取较小值为存疑量。 */
function divergences(actual: Map<number, number>, observed: Map<number, number>) {
  const map = new Map<number, number>();
  for (const batch of new Set([...actual.keys(), ...observed.keys()])) {
    const real = actual.get(batch) ?? 0, predicted = observed.get(batch) ?? 0;
    const value = Math.min(real, Math.abs(real - predicted));
    if (value > EPS) map.set(batch, value);
  }
  return map;
}

function label(station: StationId, view: StationView, uncertain: Map<number, number>, routes: Map<number, RouteId[]>): BottleLabel {
  const volumes = byBatch(view.captures);
  const batches: BottleBatch[] = [...volumes.entries()]
    .sort((p, q) => p[0] - q[0])
    .map(([batch, volume]) => ({ batch, volume, uncertain: uncertain.get(batch) ?? 0, routes: routes.get(batch) ?? [] }));
  return { station, captured: view.captured, uncertain: view.uncertain, outside: view.outside, batches };
}

export function simulate(config: InterceptConfig): InterceptResult {
  const h = hydraulics(config.releaseSpan, config.a.span, config.a.capacity, config.error);
  const starts = windowStarts(config.releaseStart, h, config.a.offset, config.b.offset);
  const windows: Record<StationId, [number, number]> = {
    A: [starts.aStart, starts.aStart + config.a.span],
    B: [starts.bStart, starts.bStart + config.b.span],
  };
  const actual = run(config, windows, 'true');
  const observed = run(config, windows, 'observed');
  const batches = releaseBatches(config);
  const released = batches.reduce((sum, item) => sum + item.volume, 0);
  const capturedA = sumMap(actual.aByBatch), capturedB = sumMap(actual.bByBatch);
  const uncertainA = divergences(actual.aByBatch, observed.aByBatch);
  const uncertainB = divergences(actual.bByBatch, observed.bByBatch);

  const view = (station: StationId, arrivals: Arrival[], observedArrivals: Arrival[],
    captures: Capture[], observedCaptures: Capture[], uncertain: number): StationView => {
    const potential = reachable(arrivals, windows[station]);
    const captured = captures.reduce((sum, item) => sum + item.volume, 0);
    const total = arrivals.reduce((sum, item) => sum + item.volume, 0);
    return {
      window: windows[station], capacity: config[station === 'A' ? 'a' : 'b'].capacity,
      captured, uncertain, potential,
      overflow: Math.max(0, potential - captured),
      outsideWindow: Math.max(0, total - potential),
      outside: Math.max(0, potential - captured) + Math.max(0, total - potential),
      observedPotential: reachable(observedArrivals, windows[station]),
      observedCaptured: observedCaptures.reduce((sum, item) => sum + item.volume, 0),
      arrivals, captures,
    };
  };

  const stations = {
    A: view('A', actual.aArrivals, observed.aArrivals, actual.aCaptures, observed.aCaptures, sumMap(uncertainA)),
    B: view('B', actual.bArrivals, observed.bArrivals, actual.bCaptures, observed.bCaptures, sumMap(uncertainB)),
  };

  const bRoutes = new Map<number, RouteId[]>();
  for (const capture of actual.bCaptures) {
    const list = bRoutes.get(capture.batch) ?? [];
    if (capture.route && !list.includes(capture.route)) list.push(capture.route);
    bRoutes.set(capture.batch, list);
  }

  const ledger: BatchLedger[] = batches.map(item => {
    const capturedBatchA = actual.aByBatch.get(item.batch) ?? 0;
    const capturedBatchB = actual.bByBatch.get(item.batch) ?? 0;
    const uncertain = (uncertainA.get(item.batch) ?? 0) + (uncertainB.get(item.batch) ?? 0);
    const bPasses = actual.bArrivals.filter(arrival => arrival.batch === item.batch && arrival.volume > EPS).length;
    return {
      batch: item.batch, releaseTime: item.time, released: item.volume,
      capturedA: capturedBatchA, capturedB: capturedBatchB, uncertain,
      escaped: Math.max(0, item.volume - capturedBatchA - capturedBatchB), bPasses,
    };
  });

  const maxBatchClaim = ledger.reduce((max, item) => Math.max(max, item.capturedA + item.capturedB), 0);
  const overclaim = ledger.reduce((sum, item) => sum + Math.max(0, item.capturedA + item.capturedB - item.released), 0);
  const uncertain = ledger.reduce((sum, item) => sum + item.uncertain, 0);
  const escaped = ledger.reduce((sum, item) => sum + item.escaped, 0);

  const pairing: Pairing = {
    shared: ledger.filter(item => item.capturedA > EPS && item.capturedB > EPS).map(item => item.batch),
    aOnly: ledger.filter(item => item.capturedA > EPS && item.capturedB <= EPS).map(item => item.batch),
    bOnly: ledger.filter(item => item.capturedA <= EPS && item.capturedB > EPS).map(item => item.batch),
    neither: ledger.filter(item => item.capturedA <= EPS && item.capturedB <= EPS).map(item => item.batch),
  };

  const loopCaptures = actual.bCaptures
    .filter(capture => capture.route && LOOPS.includes(capture.route))
    .reduce((sum, capture) => sum + capture.volume, 0);
  const multiPassBatches = ledger.filter(item => item.bPasses >= 2).length;
  const conservationGap = Math.abs(released - capturedA - capturedB - escaped);
  const verification: Verification = {
    ok: overclaim <= EPS && conservationGap <= EPS,
    duplicate: overclaim, loopCaptures, multiPassBatches, conservationGap,
  };

  const totals: Totals = {
    batches: batches.length, released, capturedA, capturedB, captured: capturedA + capturedB,
    uncertain, escaped, outsideA: stations.A.outside, outsideB: stations.B.outside,
    potentialA: stations.A.potential, potentialB: stations.B.potential, maxBatchClaim, overclaim,
  };

  const simulation = (source: Run): Simulation => ({
    aArrivals: source.aArrivals, bArrivals: source.bArrivals,
    aCaptures: source.aCaptures, bCaptures: source.bCaptures, ledger,
  });

  return {
    config, hydraulics: h, actual: simulation(actual), observed: simulation(observed),
    stations, labels: { A: label('A', stations.A, uncertainA, new Map()), B: label('B', stations.B, uncertainB, bRoutes) },
    totals, pairing, verification,
  };
}
