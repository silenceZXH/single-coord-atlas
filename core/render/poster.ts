import { APP_TITLE, COMPLIANCE_DISCLAIMER } from '../constants.ts';
import { QUADRANTS } from '../data/quadrants.ts';
import { TAGS } from '../data/tags.ts';
import type { ScoreResult } from '../types.ts';

const INK = '#231B3E';
const FONT_STACK =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawSparkle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(0, 0, size, 0);
  ctx.quadraticCurveTo(0, 0, 0, size);
  ctx.quadraticCurveTo(0, 0, -size, 0);
  ctx.quadraticCurveTo(0, 0, 0, -size);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  let current = '';
  for (const ch of text) {
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * 纯 Canvas 2D 高清海报绘制，B 站 Toy 与抖音小游戏通用
 */
export function renderResultPoster(
  canvas: HTMLCanvasElement,
  result: ScoreResult
): string {
  const W = 1080;
  const H = 1560;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D 上下文不可用');

  const { quadrant, tag, displayCoord } = result;

  // 1. 背景渐变（使用归属象限配色）
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, quadrant.bgStart);
  bgGrad.addColorStop(1, quadrant.bgEnd);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. 柔和手账方格底纹
  ctx.strokeStyle = 'rgba(35, 27, 62, 0.06)';
  ctx.lineWidth = 1.5;
  const gridSize = 48;
  for (let gx = gridSize; gx < W; gx += gridSize) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = gridSize; gy < H; gy += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // 3. 顶部糖果描边标题
  const titleChars = [...APP_TITLE];
  const charColors = ['#FF82A9', '#FFE074', '#FFD166', '#6EE7B7', '#F59BFF', '#93C5FD'];
  ctx.font = `900 84px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const charStep = 94;
  const startX = W / 2 - ((titleChars.length - 1) * charStep) / 2;
  const titleY = 122;

  titleChars.forEach((ch, idx) => {
    const cx = startX + idx * charStep;
    const cy = titleY + (idx % 2 === 0 ? -4 : 4);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 22;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(ch, cx, cy);

    ctx.lineWidth = 11;
    ctx.strokeStyle = INK;
    ctx.strokeText(ch, cx, cy);

    ctx.fillStyle = charColors[idx % charColors.length];
    ctx.fillText(ch, cx, cy);
  });

  // 装饰星光
  drawSparkle(ctx, 132, 92, 24, '#F59BFF');
  drawSparkle(ctx, 948, 96, 22, '#FFE074');
  drawSparkle(ctx, 48, 194, 18, '#6EE7B7');
  drawSparkle(ctx, 1024, 240, 18, '#FF82A9');

  // 4. 主体贴纸白卡（带硬边偏移阴影）
  const cardX = 76;
  const cardY = 220;
  const cardW = W - 152;
  const cardH = 1120;

  roundRectPath(ctx, cardX + 14, cardY + 14, cardW, cardH, 42);
  ctx.fillStyle = quadrant.accentColor;
  ctx.globalAlpha = 0.28;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  roundRectPath(ctx, cardX, cardY, cardW, cardH, 42);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // 右上角图钉坐标贴纸
  const pinW = 290;
  const pinH = 82;
  const pinX = cardX + cardW - pinW + 18;
  const pinY = cardY - 30;
  roundRectPath(ctx, pinX, pinY, pinW, pinH, 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.font = `700 26px ${FONT_STACK}`;
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText('坐标 (X, Y)', pinX + pinW / 2, pinY + 28);
  ctx.font = `800 28px ${FONT_STACK}`;
  ctx.fillStyle = tag.accentColor;
  ctx.fillText(`(${displayCoord.x}, ${displayCoord.y})`, pinX + pinW / 2, pinY + 60);

  // 5. 象限胶囊 + 编号 + 标签大标题
  const badgeX = cardX + 54;
  const badgeY = cardY + 52;
  roundRectPath(ctx, badgeX, badgeY, 240, 56, 28);
  ctx.fillStyle = quadrant.badgeBg;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.font = `800 28px ${FONT_STACK}`;
  ctx.fillStyle = quadrant.accentColor;
  ctx.textAlign = 'center';
  ctx.fillText(quadrant.shortLabel, badgeX + 120, badgeY + 30);

  ctx.textAlign = 'left';
  ctx.font = `900 44px ${FONT_STACK}`;
  ctx.fillStyle = tag.accentColor;
  ctx.fillText(tag.id, badgeX, cardY + 168);

  const idWidth = ctx.measureText(tag.id).width;
  ctx.font = `900 60px ${FONT_STACK}`;
  ctx.fillStyle = INK;
  ctx.fillText(tag.name, badgeX + idWidth + 18, cardY + 168);

  // 6. 四象限坐标图区域
  const mapX = cardX + 64;
  const mapY = cardY + 236;
  const mapW = cardW - 128;
  const mapH = 470;

  roundRectPath(ctx, mapX, mapY, mapW, mapH, 28);
  ctx.fillStyle = '#FAFAFF';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // 四象限浅色分区
  const halfW = mapW / 2;
  const halfH = mapH / 2;
  ctx.save();
  roundRectPath(ctx, mapX + 2, mapY + 2, mapW - 4, mapH - 4, 26);
  ctx.clip();

  const qBoxes: Array<{ q: keyof typeof QUADRANTS; x: number; y: number }> = [
    { q: 'Q1', x: mapX, y: mapY },
    { q: 'Q3', x: mapX + halfW, y: mapY },
    { q: 'Q2', x: mapX, y: mapY + halfH },
    { q: 'Q4', x: mapX + halfW, y: mapY + halfH },
  ];
  for (const box of qBoxes) {
    ctx.fillStyle = QUADRANTS[box.q].bgStart;
    ctx.fillRect(box.x, box.y, halfW, halfH);
  }
  ctx.restore();

  // 虚线十字坐标轴
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = 'rgba(35, 27, 62, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mapX + halfW, mapY + 16);
  ctx.lineTo(mapX + halfW, mapY + mapH - 16);
  ctx.moveTo(mapX + 16, mapY + halfH);
  ctx.lineTo(mapX + mapW - 16, mapY + halfH);
  ctx.stroke();
  ctx.restore();

  // 四象限水印名
  ctx.font = `700 22px ${FONT_STACK}`;
  ctx.fillStyle = 'rgba(35, 27, 62, 0.38)';
  ctx.textAlign = 'left';
  ctx.fillText('Q1 自愿临时', mapX + 20, mapY + 34);
  ctx.fillText('Q2 自愿稳定', mapX + 20, mapY + mapH - 22);
  ctx.textAlign = 'right';
  ctx.fillText('Q3 非自愿临时', mapX + mapW - 20, mapY + 34);
  ctx.fillText('Q4 非自愿稳定', mapX + mapW - 20, mapY + mapH - 22);

  // 轴端标签
  ctx.font = `800 22px ${FONT_STACK}`;
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText('▲ 临时', mapX + halfW, mapY + 26);
  ctx.fillText('▼ 稳定', mapX + halfW, mapY + mapH - 18);
  ctx.textAlign = 'left';
  ctx.fillText('◀ 自愿', mapX + 18, mapY + halfH - 12);
  ctx.textAlign = 'right';
  ctx.fillText('非自愿 ▶', mapX + mapW - 18, mapY + halfH - 12);

  // 20 个点位（其余 19 个为淡色背景点）
  const toCanvasX = (nx: number) => mapX + 36 + (nx / 100) * (mapW - 72);
  const toCanvasY = (ny: number) => mapY + 36 + (ny / 100) * (mapH - 72);

  for (const t of TAGS) {
    if (t.id === tag.id) continue;
    const px = toCanvasX(t.x);
    const py = toCanvasY(t.y);
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(35, 27, 62, 0.16)';
    ctx.fill();
  }

  // 当前命中坐标高亮光环 + 落点
  const hitX = toCanvasX(displayCoord.x);
  const hitY = toCanvasY(displayCoord.y);

  ctx.beginPath();
  ctx.arc(hitX, hitY, 32, 0, Math.PI * 2);
  ctx.fillStyle = tag.secondaryColor;
  ctx.globalAlpha = 0.3;
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.beginPath();
  ctx.arc(hitX, hitY, 17, 0, Math.PI * 2);
  ctx.fillStyle = tag.accentColor;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(hitX, hitY, 20, 0, Math.PI * 2);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // 7. 状态说明
  ctx.textAlign = 'left';
  ctx.font = `700 30px ${FONT_STACK}`;
  ctx.fillStyle = '#4B4563';
  const descLines = wrapText(ctx, `状态特征：${tag.description}`, cardW - 128);
  let textY = mapY + mapH + 56;
  for (const line of descLines) {
    ctx.fillText(line, cardX + 64, textY);
    textY += 44;
  }

  // 8. 锐评金句框
  const quoteBoxX = cardX + 58;
  const quoteBoxY = textY + 18;
  const quoteBoxW = cardW - 116;
  const quoteBoxH = 190;

  roundRectPath(ctx, quoteBoxX + 8, quoteBoxY + 8, quoteBoxW, quoteBoxH, 26);
  ctx.fillStyle = tag.secondaryColor;
  ctx.globalAlpha = 0.4;
  ctx.fill();
  ctx.globalAlpha = 1;

  roundRectPath(ctx, quoteBoxX, quoteBoxY, quoteBoxW, quoteBoxH, 26);
  ctx.fillStyle = quadrant.bgStart;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.font = `800 34px ${FONT_STACK}`;
  ctx.fillStyle = INK;
  const quoteLines = wrapText(ctx, `“${tag.quote}”`, quoteBoxW - 72);
  const qStartY = quoteBoxY + (quoteBoxH - (quoteLines.length - 1) * 50) / 2;
  quoteLines.forEach((line, idx) => {
    ctx.fillText(line, quoteBoxX + 36, qStartY + idx * 50);
  });

  // 9. 底部高对比度合规免责声明隔离区
  const footerY = H - 156;
  ctx.fillStyle = quadrant.footerBg;
  ctx.fillRect(0, footerY, W, 156);

  ctx.beginPath();
  ctx.moveTo(0, footerY);
  ctx.lineTo(W, footerY);
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.font = `600 24px ${FONT_STACK}`;
  ctx.fillStyle = quadrant.footerText;
  ctx.textAlign = 'center';
  const disclaimerLines = wrapText(ctx, COMPLIANCE_DISCLAIMER, W - 120);
  const dStartY = footerY + (156 - (disclaimerLines.length - 1) * 38) / 2;
  disclaimerLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, dStartY + idx * 38);
  });

  return canvas.toDataURL('image/png');
}
