import type { InterceptResult } from '../model/types';

const n = (value: number) => Math.round(value);

/** 把当前计划与水头变化翻译成一句可读的因果提示，供扫描图下方显示。 */
export function explainShift(result: InterceptResult): string {
  const drift = result.hydraulics.head - 1;
  const direct = result.hydraulics.splits.north + result.hydraulics.splits.south;
  const loop = result.hydraulics.splits.loop1 + result.hydraulics.splits.loop2 + result.hydraulics.splits.loop3;
  const change = drift > .004
    ? `水头抬高 ${(drift * 100).toFixed(0)}%，直支份额降至 ${(direct * 100).toFixed(0)}%，回流环份额升到 ${(loop * 100).toFixed(0)}%`
    : drift < -.004
      ? `水头降低 ${(-drift * 100).toFixed(0)}%，直支份额升到 ${(direct * 100).toFixed(0)}%，回流环份额降至 ${(loop * 100).toFixed(0)}%`
      : '水头接近基准，两支与回流环分流保持默认比例';
  const captured = result.totals.captured;
  const pairing = result.pairing.shared.length
    ? `两处共有批次 ${result.pairing.shared.map(item => `B${item}`).join('、')}`
    : '两处没有共有批次';
  return `${change}；${pairing}；A、B 合计 ${n(captured)} L，其中未确认来源 ${n(result.totals.uncertain)} L、全局出界 ${n(result.totals.escaped)} L。`;
}
