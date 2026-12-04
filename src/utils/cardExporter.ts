import type { ClapbackVariant, FirepowerLevel, PersonaConfig } from '../types';
import { FIREPOWER_META } from '../engine/personas';

interface CardExportPayload {
  targetText: string;
  sceneLabel: string;
  persona: PersonaConfig;
  firepower: FirepowerLevel;
  variant: ClapbackVariant;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const NO_LINE_START_PUNCT = new Set([
  '，',
  '。',
  '！',
  '？',
  '；',
  '：',
  '、',
  '」',
  '』',
  '）',
  '】',
  '》',
  '”',
  ',',
  '.',
  '!',
  '?',
  ';',
  ':',
]);

function wrapTextCJK(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  let current = '';

  for (const ch of text) {
    if (ch === '\n') {
      lines.push(current);
      current = '';
      continue;
    }
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      if (NO_LINE_START_PUNCT.has(ch)) {
        // Keep closing/trailing punctuation attached to the current line
        lines.push(current + ch);
        current = '';
      } else {
        lines.push(current);
        current = ch;
      }
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function renderShareCardDataUrl(payload: CardExportPayload): string {
  const { targetText, sceneLabel, persona, firepower, variant } = payload;
  const fpMeta = FIREPOWER_META[firepower];

  const width = 960;
  const padding = 56;
  const innerWidth = width - padding * 2;

  // First pass: calculate dynamic height cleanly
  const probeCanvas = document.createElement('canvas');
  const pCtx = probeCanvas.getContext('2d')!;
  const fontStack = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';

  pCtx.font = `700 26px ${fontStack}`;
  const targetLines = wrapTextCJK(pCtx, `「${targetText}」`, innerWidth - 76).slice(0, 4);

  pCtx.font = `700 34px ${fontStack}`;
  const clapbackLines = wrapTextCJK(pCtx, variant.content, innerWidth - 88);

  const targetBoxHeight = 68 + targetLines.length * 38 + 24;
  const clapbackBoxHeight = 110 + clapbackLines.length * 52 + 44;
  const totalHeight = Math.max(920, 170 + targetBoxHeight + 36 + clapbackBoxHeight + 170);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d')!;

  // 1. Cream paper background + halftone dot grid
  ctx.fillStyle = '#FFFBF0';
  ctx.fillRect(0, 0, width, totalHeight);

  ctx.fillStyle = 'rgba(20, 20, 20, 0.08)';
  for (let gx = 24; gx < width; gx += 28) {
    for (let gy = 24; gy < totalHeight; gy += 28) {
      ctx.beginPath();
      ctx.arc(gx, gy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Outer pop border
  ctx.strokeStyle = '#141414';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, width - 36, totalHeight - 36);

  // 2. Top Header Banner
  const headerY = 52;
  ctx.fillStyle = '#141414';
  drawRoundedRect(ctx, padding + 6, headerY + 6, innerWidth, 78, 18);
  ctx.fill();

  ctx.fillStyle = '#FFE135';
  drawRoundedRect(ctx, padding, headerY, innerWidth, 78, 18);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  ctx.fillStyle = '#141414';
  ctx.font = `900 32px ${fontStack}`;
  ctx.fillText('⚡ 嘴替反击实验室 · CLAPBACK LAB', padding + 28, headerY + 50);

  // Scene pill on right of header
  ctx.font = `700 20px ${fontStack}`;
  const pillText = `${fpMeta.emoji} ${fpMeta.shortLabel}模式`;
  const pillW = ctx.measureText(pillText).width + 32;
  ctx.fillStyle = '#141414';
  drawRoundedRect(ctx, width - padding - pillW - 18, headerY + 18, pillW, 42, 21);
  ctx.fill();
  ctx.fillStyle = '#FFE135';
  ctx.fillText(pillText, width - padding - pillW - 2, headerY + 46);

  // 3. Target Speech Card
  const targetY = headerY + 112;
  ctx.fillStyle = '#141414';
  drawRoundedRect(ctx, padding + 7, targetY + 7, innerWidth, targetBoxHeight, 22);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, padding, targetY, innerWidth, targetBoxHeight, 22);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  ctx.fillStyle = '#FF3B6B';
  ctx.font = `900 22px ${fontStack}`;
  ctx.fillText(`🎯 对方离谱发言  ·  ${sceneLabel}`, padding + 32, targetY + 42);

  ctx.fillStyle = '#3F3F46';
  ctx.font = `700 26px ${fontStack}`;
  targetLines.forEach((line, i) => {
    ctx.fillText(line, padding + 32, targetY + 86 + i * 38);
  });

  // 4. Clapback Main Poster Card
  const clapY = targetY + targetBoxHeight + 36;
  ctx.fillStyle = '#141414';
  drawRoundedRect(ctx, padding + 10, clapY + 10, innerWidth, clapbackBoxHeight, 26);
  ctx.fill();

  ctx.fillStyle = persona.accentBg;
  drawRoundedRect(ctx, padding, clapY, innerWidth, clapbackBoxHeight, 26);
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  // Persona Badge
  const badgeText = `${persona.emoji} ${persona.name} · ${variant.tacticLabel}`;
  ctx.font = `900 24px ${fontStack}`;
  const badgeW = ctx.measureText(badgeText).width + 38;
  ctx.fillStyle = persona.accentColor;
  drawRoundedRect(ctx, padding + 32, clapY + 28, badgeW, 48, 14);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#141414';
  ctx.stroke();

  ctx.fillStyle = persona.id === 'cold' ? '#FFE135' : '#FFFFFF';
  ctx.fillText(badgeText, padding + 50, clapY + 60);

  // Stamp seal on top right
  ctx.save();
  ctx.translate(width - padding - 108, clapY + 58);
  ctx.rotate(0.12);
  ctx.strokeStyle = '#FF3B6B';
  ctx.lineWidth = 3.5;
  drawRoundedRect(ctx, -78, -22, 156, 44, 10);
  ctx.stroke();
  ctx.fillStyle = '#FF3B6B';
  ctx.font = `900 20px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.fillText(persona.stampText, 0, 7);
  ctx.restore();
  ctx.textAlign = 'left';

  // Clapback body text
  ctx.fillStyle = '#141414';
  ctx.font = `700 34px ${fontStack}`;
  clapbackLines.forEach((line, i) => {
    ctx.fillText(line, padding + 40, clapY + 132 + i * 52);
  });

  // 5. Bottom Stats & Footer
  const footerY = clapY + clapbackBoxHeight + 36;
  const stats = [
    { label: '杀伤力', value: variant.metrics.damage, color: '#FF3B6B' },
    { label: '阴阳度', value: variant.metrics.sarcasm, color: '#7C3AED' },
    { label: '体面值', value: variant.metrics.elegance, color: '#00C896' },
  ];

  const colW = (innerWidth - 32) / 3;
  stats.forEach((st, idx) => {
    const sx = padding + idx * (colW + 16);
    ctx.fillStyle = '#141414';
    drawRoundedRect(ctx, sx + 4, footerY + 4, colW, 74, 16);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, sx, footerY, colW, 74, 16);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#141414';
    ctx.stroke();

    ctx.fillStyle = '#52525B';
    ctx.font = `700 18px ${fontStack}`;
    ctx.fillText(st.label, sx + 18, footerY + 29);

    ctx.fillStyle = st.color;
    ctx.font = `900 28px ${fontStack}`;
    ctx.fillText(`${st.value}`, sx + colW - 64, footerY + 33);

    // Mini bar
    ctx.fillStyle = '#E4E4E7';
    drawRoundedRect(ctx, sx + 18, footerY + 46, colW - 36, 13, 6);
    ctx.fill();

    ctx.fillStyle = st.color;
    drawRoundedRect(
      ctx,
      sx + 18,
      footerY + 46,
      ((colW - 36) * st.value) / 100,
      13,
      6,
    );
    ctx.fill();
  });

  ctx.fillStyle = '#71717A';
  ctx.font = `700 18px ${fontStack}`;
  ctx.fillText(
    '拒绝内耗 · 当场回怼  |  Generated by CLAPBACK LAB',
    padding + 4,
    totalHeight - 36,
  );

  return canvas.toDataURL('image/png');
}
