import type { ClapbackVariant, FirepowerLevel, PersonaConfig } from '../types';
import { FIREPOWER_META } from '../engine/personas';

interface CardExportPayload {
  targetText: string;
  sceneLabel: string;
  persona: PersonaConfig;
  firepower: FirepowerLevel;
  variant: ClapbackVariant;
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

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.16, cy - r * 0.16, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.16, cy + r * 0.16, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.16, cy + r * 0.16, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.16, cy - r * 0.16, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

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
  const framePad = 42;
  const innerPad = 40;
  const screenX = framePad;
  const screenW = width - framePad * 2;
  const contentW = screenW - innerPad * 2;
  const fontStack = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
  const monoStack = '"Cascadia Mono", "Consolas", monospace';

  // Probe text heights cleanly
  const probeCanvas = document.createElement('canvas');
  const pCtx = probeCanvas.getContext('2d')!;

  pCtx.font = `600 24px ${fontStack}`;
  const targetLines = wrapTextCJK(pCtx, `「${targetText}」`, contentW - 56).slice(0, 4);

  pCtx.font = `700 32px ${fontStack}`;
  const clapbackLines = wrapTextCJK(pCtx, variant.content, contentW - 68);

  const winBarH = 62;
  const targetBoxH = 64 + targetLines.length * 36 + 22;
  const clapBoxH = 104 + clapbackLines.length * 50 + 36;
  const statsH = 86;
  const polaroidFootH = 116;

  const screenH = winBarH + 34 + targetBoxH + 26 + clapBoxH + 28 + statsH + 34;
  const totalHeight = Math.max(980, framePad + screenH + polaroidFootH);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d')!;

  // 1. Polaroid Iridescent Liquid-Chrome Outer Frame
  const frameGrad = ctx.createLinearGradient(0, 0, width, totalHeight);
  frameGrad.addColorStop(0, '#FDF4FF');
  frameGrad.addColorStop(0.35, '#F5D0FE');
  frameGrad.addColorStop(0.7, '#E0E7FF');
  frameGrad.addColorStop(1, '#FCE7F3');
  ctx.fillStyle = frameGrad;
  ctx.fillRect(0, 0, width, totalHeight);

  // Subtle holographic diagonal sheen across the Polaroid frame
  const sheen = ctx.createLinearGradient(0, 0, width, totalHeight * 0.6);
  sheen.addColorStop(0, 'rgba(255,255,255,0.65)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(255,140,210,0.22)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, width, totalHeight);

  // Outer silver hairline
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, width - 20, totalHeight - 20);

  // 2. Inner Starry Cyber Midnight Screen (Polaroid photo area)
  const screenY = framePad;
  ctx.save();
  drawRoundedRect(ctx, screenX, screenY, screenW, screenH, 26);
  ctx.clip();

  const skyGrad = ctx.createLinearGradient(screenX, screenY, screenX + screenW, screenY + screenH);
  skyGrad.addColorStop(0, '#1B0B36');
  skyGrad.addColorStop(0.5, '#0F0722');
  skyGrad.addColorStop(1, '#190930');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(screenX, screenY, screenW, screenH);

  // Pink & Violet Aurora Nebulae
  const pinkGlow = ctx.createRadialGradient(
    screenX + 140,
    screenY + 130,
    10,
    screenX + 140,
    screenY + 130,
    360,
  );
  pinkGlow.addColorStop(0, 'rgba(255, 79, 163, 0.36)');
  pinkGlow.addColorStop(1, 'rgba(255, 79, 163, 0)');
  ctx.fillStyle = pinkGlow;
  ctx.fillRect(screenX, screenY, screenW, screenH);

  const violetGlow = ctx.createRadialGradient(
    screenX + screenW - 110,
    screenY + screenH - 160,
    10,
    screenX + screenW - 110,
    screenY + screenH - 160,
    380,
  );
  violetGlow.addColorStop(0, 'rgba(168, 85, 247, 0.34)');
  violetGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = violetGlow;
  ctx.fillRect(screenX, screenY, screenW, screenH);

  // Cyber grid lines
  ctx.strokeStyle = 'rgba(244, 214, 255, 0.06)';
  ctx.lineWidth = 1;
  for (let gx = screenX; gx < screenX + screenW; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, screenY);
    ctx.lineTo(gx, screenY + screenH);
    ctx.stroke();
  }
  for (let gy = screenY; gy < screenY + screenH; gy += 40) {
    ctx.beginPath();
    ctx.moveTo(screenX, gy);
    ctx.lineTo(screenX + screenW, gy);
    ctx.stroke();
  }

  // Twinkling silver stars inside sky
  drawFourPointStar(ctx, screenX + screenW - 58, screenY + 110, 18, '#F5D0FE');
  drawFourPointStar(ctx, screenX + 54, screenY + screenH - 72, 14, '#67E8F9');
  drawFourPointStar(ctx, screenX + screenW - 88, screenY + screenH - 122, 12, '#FF8BD2');

  // 2a. Y2K Window Titlebar inside screen
  const barGrad = ctx.createLinearGradient(screenX, screenY, screenX + screenW, screenY);
  barGrad.addColorStop(0, 'rgba(255, 79, 163, 0.34)');
  barGrad.addColorStop(0.55, 'rgba(168, 85, 247, 0.34)');
  barGrad.addColorStop(1, 'rgba(103, 232, 249, 0.24)');
  ctx.fillStyle = barGrad;
  ctx.fillRect(screenX, screenY, screenW, winBarH);

  // Mac-style pastel Y2K dots
  const dotColors = ['#FF59B4', '#C084FC', '#67E8F9'];
  dotColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(screenX + 32 + i * 24, screenY + winBarH / 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#FDF4FF';
  ctx.font = `700 20px ${monoStack}`;
  ctx.fillText('♡ Ya_yunyun // CLAPBACK_OS.EXE', screenX + 116, screenY + 38);

  // Firepower pill on right
  const fpText = `${fpMeta.emoji} ${fpMeta.shortLabel} Lv.${firepower}`;
  ctx.font = `700 18px ${fontStack}`;
  const fpW = ctx.measureText(fpText).width + 30;
  ctx.fillStyle = 'rgba(11, 6, 26, 0.65)';
  drawRoundedRect(ctx, screenX + screenW - fpW - 22, screenY + 13, fpW, 36, 18);
  ctx.fill();
  ctx.strokeStyle = fpMeta.color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(fpText, screenX + screenW - fpW - 7, screenY + 37);

  // 2b. Target Echo Glass Box
  const contentX = screenX + innerPad;
  const targetY = screenY + winBarH + 34;

  ctx.fillStyle = 'rgba(9, 5, 22, 0.62)';
  drawRoundedRect(ctx, contentX, targetY, contentW, targetBoxH, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 214, 255, 0.24)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FF8BD2';
  ctx.font = `800 20px ${fontStack}`;
  ctx.fillText(`✦ 对方原话  ·  ${sceneLabel}`, contentX + 26, targetY + 38);

  ctx.fillStyle = '#E9D5FF';
  ctx.font = `600 24px ${fontStack}`;
  targetLines.forEach((line, i) => {
    ctx.fillText(line, contentX + 26, targetY + 78 + i * 36);
  });

  // 2c. Main Clapback Holographic Glass Card
  const clapY = targetY + targetBoxH + 26;
  const cardGrad = ctx.createLinearGradient(contentX, clapY, contentX + contentW, clapY + clapBoxH);
  cardGrad.addColorStop(0, 'rgba(255, 89, 180, 0.22)');
  cardGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.22)');
  cardGrad.addColorStop(1, 'rgba(22, 12, 46, 0.85)');
  ctx.fillStyle = cardGrad;
  drawRoundedRect(ctx, contentX, clapY, contentW, clapBoxH, 24);
  ctx.fill();
  ctx.strokeStyle = persona.accentColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Persona Pill Badge
  const badgeText = `${persona.emoji} ${persona.name} · ${variant.tacticLabel}`;
  ctx.font = `800 22px ${fontStack}`;
  const badgeW = ctx.measureText(badgeText).width + 36;
  ctx.fillStyle = 'rgba(12, 6, 28, 0.72)';
  drawRoundedRect(ctx, contentX + 28, clapY + 24, badgeW, 44, 22);
  ctx.fill();
  ctx.strokeStyle = persona.accentColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = persona.accentText;
  ctx.fillText(badgeText, contentX + 46, clapY + 53);

  // Stamp seal top-right
  const stampLabel = `✦ ${persona.stampText}`;
  ctx.font = `700 18px ${fontStack}`;
  const stampW = ctx.measureText(stampLabel).width + 28;
  ctx.fillStyle = 'rgba(255, 89, 180, 0.22)';
  drawRoundedRect(ctx, contentX + contentW - stampW - 26, clapY + 28, stampW, 36, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 166, 224, 0.7)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#FCE7F3';
  ctx.fillText(stampLabel, contentX + contentW - stampW - 12, clapY + 52);

  // Clapback Body Text
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 32px ${fontStack}`;
  clapbackLines.forEach((line, i) => {
    ctx.fillText(line, contentX + 34, clapY + 122 + i * 50);
  });

  // 2d. Bottom 3 Neon Metric Cards
  const statsY = clapY + clapBoxH + 28;
  const stats = [
    { label: '💥 杀伤力', value: variant.metrics.damage, c1: '#FF59B4', c2: '#F43F5E' },
    { label: '🎀 阴阳度', value: variant.metrics.sarcasm, c1: '#C084FC', c2: '#818CF8' },
    { label: '✨ 体面值', value: variant.metrics.elegance, c1: '#67E8F9', c2: '#34D399' },
  ];
  const colW = (contentW - 28) / 3;

  stats.forEach((st, idx) => {
    const sx = contentX + idx * (colW + 14);
    ctx.fillStyle = 'rgba(9, 5, 22, 0.68)';
    drawRoundedRect(ctx, sx, statsY, colW, statsH, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 214, 255, 0.22)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#C8B8E8';
    ctx.font = `700 19px ${fontStack}`;
    ctx.fillText(st.label, sx + 18, statsY + 34);

    ctx.fillStyle = st.c1;
    ctx.font = `800 28px ${monoStack}`;
    ctx.fillText(`${st.value}`, sx + colW - 58, statsY + 37);

    // Track
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    drawRoundedRect(ctx, sx + 18, statsY + 55, colW - 36, 12, 6);
    ctx.fill();

    // Neon Gradient Bar
    const barG = ctx.createLinearGradient(sx + 18, 0, sx + colW - 18, 0);
    barG.addColorStop(0, st.c1);
    barG.addColorStop(1, st.c2);
    ctx.fillStyle = barG;
    drawRoundedRect(ctx, sx + 18, statsY + 55, ((colW - 36) * st.value) / 100, 12, 6);
    ctx.fill();
  });

  ctx.restore();

  // Stroke around screen frame
  drawRoundedRect(ctx, screenX, screenY, screenW, screenH, 26);
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // 3. Polaroid Bottom Signature Strip (Ya_yunyun)
  const footCenterY = screenY + screenH + polaroidFootH / 2 + 6;
  drawFourPointStar(ctx, framePad + 24, footCenterY - 6, 15, '#D946EF');

  ctx.fillStyle = '#2E1065';
  ctx.font = `900 30px ${fontStack}`;
  ctx.fillText('Ya_yunyun', framePad + 50, footCenterY + 3);

  ctx.fillStyle = '#7E22CE';
  ctx.font = `700 20px ${fontStack}`;
  ctx.fillText('·  嘴替反击实验室  ✦  Y2K EDITION', framePad + 224, footCenterY + 2);

  ctx.fillStyle = '#6B21A8';
  ctx.font = `700 19px ${monoStack}`;
  const urlText = 'ya-yunyun.github.io';
  const urlW = ctx.measureText(urlText).width;
  ctx.fillText(urlText, width - framePad - urlW - 8, footCenterY + 2);

  return canvas.toDataURL('image/png');
}
