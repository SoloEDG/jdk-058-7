import { WORLD } from '../../../shared/geometry';
import type { StationId } from '../model/types';
import { INK } from './palette';

export type StationBars = Record<StationId, { potential: number; captured: number; outside: number }>;
export type Schematic = {
  splits: Record<string, number>;
  releaseSpan: number;
  releaseVolume: number;
  head: number;
  bars: StationBars;
  windows: Record<StationId, [number, number]>;
  errorDrift: number;
  bottleneck: StationId | null;
};

const H = 372;
const LINE_Y = 188;
const A = { x: 120, y: LINE_Y, x2: 414 };
const FORK = { x: 468, y: LINE_Y };
const B = { x: 768, y: 236 };
const OUT = { x: 930, y: 252 };

function curve(ctx: CanvasRenderingContext2D, from: { x: number; y: number }, c1: { x: number; y: number }, c2: { x: number; y: number }, to: { x: number; y: number }) {
  ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.bezierCurveTo(c1.x, c1.y, c2.x, c2.y, to.x, to.y); ctx.stroke();
}
function arrow(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, color: string, size = 7) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.beginPath(); ctx.moveTo(size, 0); ctx.lineTo(-size * .6, -size * .5); ctx.lineTo(-size * .6, size * .5); ctx.closePath();
  ctx.fillStyle = color; ctx.fill(); ctx.restore();
}
const LABEL_FONT = '11px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", monospace';
function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, color = INK.muted, font = LABEL_FONT, align: CanvasTextAlign = 'left') {
  ctx.fillStyle = color; ctx.font = font; ctx.textAlign = align; ctx.fillText(value, x, y); ctx.textAlign = 'left';
}

function drawGauge(ctx: CanvasRenderingContext2D, station: StationId, bars: { potential: number; captured: number; outside: number }, x: number, y: number, width: number, bottleneck: boolean, dir: 1 | -1) {
  const total = bars.outside + bars.potential;
  const scale = total > 0 ? width / total : 0;
  const capturedWidth = bars.captured * scale;
  const overflowWidth = Math.max(0, bars.potential - bars.captured) * scale;
  const outsideWidth = Math.max(0, width - capturedWidth - overflowWidth);
  ctx.fillStyle = '#0a1a21'; ctx.fillRect(x, y, width, 13);
  ctx.fillStyle = '#96eed4'; ctx.fillRect(x, y, capturedWidth, 13);
  ctx.fillStyle = '#f1c58999'; ctx.fillRect(x + capturedWidth, y, overflowWidth, 13);
  ctx.fillStyle = '#41616a'; ctx.fillRect(x + capturedWidth + overflowWidth, y, outsideWidth, 13);
  const reachX = x + capturedWidth + overflowWidth;
  ctx.strokeStyle = INK.bright; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.moveTo(reachX, y - 4); ctx.lineTo(reachX, y + 17); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = bottleneck ? '#e0a765' : '#34515a'; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, width - 1, 12);
  const head = `${station} 点 · 可到达 ${Math.round(bars.potential)} L · 实取 ${Math.round(bars.captured)} L`;
  const tail = `未分配 ${Math.round(bars.potential - bars.captured)} L · 未到达 ${Math.round(bars.outside)} L${bottleneck ? ' · 瓶容量先耗尽' : ''}`;
  if (dir === 1) {
    text(ctx, head, x, y - 8, INK.pale, LABEL_FONT);
    text(ctx, tail, x, y + 30, bottleneck ? INK.amber : INK.muted, LABEL_FONT);
  } else {
    text(ctx, tail, x, y - 8, bottleneck ? INK.amber : INK.muted, LABEL_FONT);
    text(ctx, head, x, y + 30, INK.pale, LABEL_FONT);
  }
}

export function drawChannel(ctx: CanvasRenderingContext2D, data: Schematic) {
  ctx.clearRect(0, 0, WORLD.width, H);
  ctx.fillStyle = '#0b1a23'; ctx.fillRect(0, 0, WORLD.width, H);
  ctx.strokeStyle = '#12283100'; ctx.lineWidth = 1;
  ctx.strokeStyle = '#122831'; for (let x = 0; x < WORLD.width; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD.width, y); ctx.stroke(); }

  // 上游释放段：每一刻线是一秒注入的批次。
  ctx.strokeStyle = '#2b5964'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(A.x, LINE_Y); ctx.lineTo(A.x2, LINE_Y); ctx.stroke();
  ctx.strokeStyle = '#96eed480'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(A.x, LINE_Y); ctx.lineTo(A.x2, LINE_Y); ctx.stroke();
  const batches = Math.max(1, Math.round(data.releaseSpan));
  for (let i = 0; i < batches; i++) {
    const t = (i + .5) / batches;
    const x = A.x + (A.x2 - A.x) * t;
    ctx.strokeStyle = '#9ff3dc'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, LINE_Y - 10); ctx.lineTo(x, LINE_Y + 10); ctx.stroke();
  }
  text(ctx, `释放段 ${data.releaseSpan.toFixed(0)} s · ${Math.round(data.releaseVolume)} L · ${batches} 团`, A.x, LINE_Y - 18, INK.pale);
  arrow(ctx, A.x + 300, LINE_Y + 20, 0, '#8fe9d17a');

  // 上游截取点 A 与窗口刻度。
  ctx.strokeStyle = INK.amber; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(362, LINE_Y - 18); ctx.lineTo(362, LINE_Y + 18); ctx.stroke();
  text(ctx, 'A 截取点', 362, LINE_Y + 34, INK.amber, LABEL_FONT, 'center');
  text(ctx, `窗口 ${data.windows.A[0].toFixed(1)}–${data.windows.A[1].toFixed(1)} s`, 362, LINE_Y + 49, INK.muted, LABEL_FONT, 'center');
  drawGauge(ctx, 'A', data.bars.A, 196, 76, 336, data.bottleneck === 'A', 1);
  ctx.strokeStyle = '#4b757c'; ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(362, LINE_Y - 20); ctx.lineTo(362, 96); ctx.stroke(); ctx.setLineDash([]);

  // 叉口与两条支路。
  ctx.fillStyle = '#1d3a44'; ctx.strokeStyle = '#5b8a91'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(FORK.x, FORK.y, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  text(ctx, '叉口', FORK.x, FORK.y + 4, INK.pale, LABEL_FONT, 'center');
  text(ctx, `水头 ×${data.head.toFixed(2)}`, FORK.x, FORK.y + 34, INK.amber, LABEL_FONT, 'center');
  const northCurve = { c1: { x: 552, y: 136 }, c2: { x: 700, y: 182 }, to: { x: 760, y: 228 } };
  const southCurve = { c1: { x: 566, y: 210 }, c2: { x: 668, y: 226 }, to: { x: 760, y: 240 } };
  ctx.lineWidth = 3; ctx.strokeStyle = '#69c7c9'; curve(ctx, FORK, northCurve.c1, northCurve.c2, northCurve.to);
  ctx.strokeStyle = '#d4a76c'; curve(ctx, FORK, southCurve.c1, southCurve.c2, southCurve.to);
  text(ctx, `北支 分流 ${Math.round((data.splits.north ?? 0) * 100)}%`, 552, 132, '#69c7c9', LABEL_FONT, 'center');
  text(ctx, `南支 分流 ${Math.round((data.splits.south ?? 0) * 100)}%`, 600, 238, '#d4a76c', LABEL_FONT, 'center');

  // 三个回流环：从下游折返，绕过南支下方后回到叉口下游，可能把同一批水再次送回截取点。
  const loops = [
    { id: 'loop1', label: 'R1', color: '#8ea8ff', span: 210, depth: 40 },
    { id: 'loop2', label: 'R2', color: '#b9d36f', span: 250, depth: 72 },
    { id: 'loop3', label: 'R3', color: '#e29bc6', span: 292, depth: 104 },
  ];
  for (const loop of loops) {
    const endX = 760 - loop.span, endY = 244 + loop.depth;
    ctx.strokeStyle = loop.color + 'd9'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(772, 244);
    ctx.bezierCurveTo(772 + 10, 244 + loop.depth + 22, 660 - loop.span * .5, 244 + loop.depth + 30, endX, endY);
    ctx.stroke(); ctx.setLineDash([]);
    const share = data.splits[loop.id] ?? 0;
    text(ctx, `${loop.label} ${Math.round(share * 100)}%`, endX + 8, endY + 4, loop.color, '11px "Noto Sans SC", monospace', 'right');
  }
  text(ctx, '回流环 · 同一批水可能折返后再入下游', 300, 336, INK.muted, LABEL_FONT, 'left');

  // 图例。
  const legendX = 16;
  ctx.fillStyle = '#96eed4'; ctx.fillRect(legendX, 34, 10, 8);
  ctx.fillStyle = '#f1c58999'; ctx.fillRect(legendX + 40, 34, 10, 8);
  text(ctx, '可到达未分配', legendX + 54, 42, INK.muted, '10px "Noto Sans SC", "PingFang SC", monospace');
  ctx.fillStyle = '#41616a'; ctx.fillRect(legendX + 128, 34, 10, 8);
  text(ctx, '未到达 / 出界', legendX + 142, 42, INK.muted, '10px "Noto Sans SC", "PingFang SC", monospace');

  // 汇合处与下游截取点 B。
  ctx.strokeStyle = INK.bright; ctx.lineWidth = 3;
  curve(ctx, { x: 760, y: 236 }, { x: 808, y: 244 }, { x: 852, y: 252 }, OUT);
  ctx.strokeStyle = INK.amber; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(B.x, B.y - 14); ctx.lineTo(B.x, B.y + 14); ctx.stroke();
  text(ctx, 'B 截取点', B.x, B.y - 22, INK.amber, LABEL_FONT, 'center');
  text(ctx, `窗口 ${data.windows.B[0].toFixed(1)}–${data.windows.B[1].toFixed(1)} s`, B.x + 74, 316, INK.muted, LABEL_FONT, 'center');
  drawGauge(ctx, 'B', data.bars.B, 590, 76, 354, data.bottleneck === 'B', 1);
  ctx.strokeStyle = '#4b757c'; ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(B.x, B.y + 16); ctx.lineTo(782, 96); ctx.stroke(); ctx.setLineDash([]);
  arrow(ctx, OUT.x + 12, OUT.y + 4, .42, INK.amber);
  text(ctx, `外流 ${Math.round(data.bars.A.outside + data.bars.B.outside)} L 未截取`, WORLD.width - 12, OUT.y + 34, INK.amber, LABEL_FONT, 'right');
  text(ctx, `同一组流速观测 · 误差 ±${data.errorDrift.toFixed(0)} s 同时平移两处窗口`, 16, H - 12, '#7d9ea3');
}
