import type { Hydraulics, RouteId, Timing } from './types';

/** 每秒释放段注入的示踪水量，单位 L/s。 */
export const RATE = 35;
export const ROUTE_LABEL: Record<RouteId, string> = {
  north: '北支', south: '南支', loop1: '回环 R1', loop2: '回环 R2', loop3: '回环 R3',
};
export const DIRECT: RouteId[] = ['north', 'south'];
export const LOOPS: RouteId[] = ['loop1', 'loop2', 'loop3'];
export const ROUTES: RouteId[] = [...DIRECT, ...LOOPS];

const BASE: Timing = {
  dA: 14, dFork: 8,
  routes: { north: 12, south: 15, loop1: 18, loop2: 21, loop3: 25 },
};

function scaled(base: Timing, scale: number): Timing {
  const routes = {} as Record<RouteId, number>;
  for (const route of ROUTES) routes[route] = base.routes[route] * scale;
  return { dA: base.dA * scale, dFork: base.dFork * scale, routes };
}

/**
 * 上游取样窗口和释放段的长度共同抬高叉口水头；水头越快，
 * 越多的水被带回回流环，两条支路的份额反而下降。
 */
export function hydraulics(releaseSpan: number, aSpan: number, aCapacity: number, error: number): Hydraulics {
  const head = 1 + 0.1 * (releaseSpan - 7) + 0.1 * (aSpan - 6) - 0.003 * (aCapacity - 120);
  const drift = head - 1;
  const raw = {
    north: 0.36 - 0.22 * drift, south: 0.30 - 0.12 * drift,
    loop1: 0.14 + 0.15 * drift, loop2: 0.12 + 0.11 * drift, loop3: 0.08 + 0.08 * drift,
  };
  const sum = ROUTES.reduce((total, route) => total + raw[route], 0);
  const splits = {} as Record<RouteId, number>;
  for (const route of ROUTES) splits[route] = raw[route] / sum;
  // 一组流速观测同时决定两处截取窗口：同一标定滞后同时平移 A 与 B 的到时。
  const k = 1 + 0.018 * error;
  const lag = 0.12 * error;
  const calibrate = (t: Timing): Timing => ({
    dA: t.dA * k + lag, dFork: t.dFork * k + lag,
    routes: Object.fromEntries(ROUTES.map(route => [route, t.routes[route] * k + lag])) as Record<RouteId, number>,
  });
  return { head, splits, true: scaled(BASE, 1 / head), observed: calibrate(scaled(BASE, 1 / head)) };
}

/** A 窗口在释放开始后 `aOffset` 秒开启；B 窗口相对最短路径 `bOffset` 秒开启。 */
export function windowStarts(releaseStart: number, h: Hydraulics, aOffset: number, bOffset: number) {
  return {
    aStart: releaseStart + h.observed.dA + aOffset,
    bStart: releaseStart + h.observed.dFork + h.observed.routes.north + bOffset,
  };
}

export function retention(capacity: number, volume: number): number {
  // 瓶容量耗尽前只截取到达窗口内的水；容量越大越接近全部截走。
  return capacity < volume ? capacity / volume : 0.9 + 0.1 * Math.min(1, capacity / (volume * 4));
}
