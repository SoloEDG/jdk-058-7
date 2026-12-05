import type { BottleLabel, InterceptConfig } from '../model/types';

const ROUND = (n: number) => Math.round(n);

/** 标签文字同时给出取得量、未确认来源与出界量，供瓶身贴签或日志导出。 */
export function labelLines(label: BottleLabel, config: InterceptConfig) {
  const capacity = config[label.station === 'A' ? 'a' : 'b'].capacity;
  return [
    `${label.station} 点 · 取得 ${ROUND(label.captured)} L / 瓶容量 ${capacity} L`,
    `未确认来源 ${ROUND(label.uncertain)} L · 离开本点未封存 ${ROUND(label.outside)} L`,
    `批次 ${label.batches.length ? label.batches.map(item => `${item.batch}(${ROUND(item.volume)}${item.uncertain > .5 ? '±' + ROUND(item.uncertain) : ''} L)`).join(' · ') : '无'}`,
  ];
}

export function labelCsv(label: BottleLabel, config: InterceptConfig) {
  const header = 'station,batch,volume_l,uncertain_l,capacity_l,outside_l,routes';
  const capacity = config[label.station === 'A' ? 'a' : 'b'].capacity;
  const rows = label.batches.map(item =>
    [label.station, item.batch, item.volume.toFixed(1), item.uncertain.toFixed(1), capacity, label.outside.toFixed(1), item.routes.join('|')].join(','));
  return [header, ...rows].join('\n');
}
