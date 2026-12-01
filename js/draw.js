// Ferramentas de desenho no <canvas> usadas pelas telas do story.
// Tudo é desenhado em 1080×1920 (tamanho de story) e a tela só é reduzida na exibição.

export const W = 1080;
export const H = 1920;
export const M = 96; // margem lateral

const FAMILY = '"Bricolage Grotesque", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
export const font = (size, weight = 800) => `${weight} ${Math.round(size)}px ${FAMILY}`;

export const C = {
  ink: '#111111',
  paper: '#F4EFE6',
  white: '#FFFFFF',
  lime: '#D4FF3A',
  pink: '#FF3D8B',
  blue: '#2B1CFF',
  yellow: '#FFD23F',
  tomato: '#FF4D2E',
  purple: '#7A2BFF',
  teal: '#00C2A8',
  navy: '#0D1433',
  orange: '#FF8A00',
  cream: '#FFF1E2',
  sky: '#7CC6FF',
  peach: '#FFB38A',
};

// ---------- movimento ----------
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const easeOut = (x) => 1 - Math.pow(1 - x, 3);
export const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeBack = (x) => {
  const c1 = 1.6;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
// Progresso de 0 a 1 de uma animação que começa em `delay` e dura `dur` segundos.
export const ease = (t, delay = 0, dur = 0.7, fn = easeOut) => fn(clamp((t - delay) / dur));

export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- formatos ----------
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export const fmt = (n) => Math.round(n).toLocaleString('pt-BR');
export const fmtDate = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
export const fmtDayMonth = (d) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const fmtMonthYear = (d) => `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
export const fmtTime = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export const pct = (x) => `${Math.round(x * 100)}%`;
export function fmtDuration(ms) {
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s} s`;
  const min = Math.round(s / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const rest = min % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

// ---------- formas ----------
export function rect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath();
  const rr = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

// Cartão com borda grossa e sombra dura (o visual "adesivo" do site).
export function card(ctx, x, y, w, h, { fill = C.white, border = C.ink, shadow = C.ink, r = 36, lw = 6, offset = 12 } = {}) {
  if (shadow) rect(ctx, x + offset, y + offset, w, h, r, shadow);
  rect(ctx, x, y, w, h, r, fill);
  if (border) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = border;
    ctx.stroke();
  }
}

export function circle(ctx, x, y, r, fill) {
  if (r <= 0) return;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

// ---------- texto ----------
export function text(ctx, str, x, y, { size = 48, weight = 800, color = C.ink, align = 'left', baseline = 'alphabetic', alpha = 1, spacing = 0 } = {}) {
  ctx.save();
  ctx.font = font(size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.globalAlpha *= alpha;
  if (spacing && 'letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function measure(ctx, str, size, weight = 800) {
  ctx.save();
  ctx.font = font(size, weight);
  const w = ctx.measureText(str).width;
  ctx.restore();
  return w;
}

// Maior tamanho de fonte (até `max`) em que o texto cabe em `width`.
export function fit(ctx, str, width, max, weight = 800, min = 20) {
  const w = measure(ctx, str, 100, weight);
  return clamp(Math.floor((100 * width) / Math.max(1, w)), min, max);
}

// Corta o texto com "…" se não couber.
export function ellipsize(ctx, str, width, size, weight = 800) {
  if (measure(ctx, str, size, weight) <= width) return str;
  const chars = Array.from(str);
  while (chars.length > 1 && measure(ctx, chars.join('') + '…', size, weight) > width) chars.pop();
  return chars.join('').trimEnd() + '…';
}

export function wrap(ctx, str, width, size, weight = 800) {
  ctx.save();
  ctx.font = font(size, weight);
  const lines = [];
  for (const paragraph of String(str).split('\n')) {
    let line = '';
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const attempt = line ? `${line} ${word}` : word;
      if (ctx.measureText(attempt).width <= width) { line = attempt; continue; }
      if (line) lines.push(line);
      // Palavra maior que a linha (tipo um kkkkkkkkk gigante): quebra no meio.
      if (ctx.measureText(word).width > width) {
        let piece = '';
        for (const ch of Array.from(word)) {
          if (ctx.measureText(piece + ch).width > width) { lines.push(piece); piece = ''; }
          piece += ch;
        }
        line = piece;
      } else {
        line = word;
      }
    }
    lines.push(line);
  }
  ctx.restore();
  return lines;
}

// Parágrafo com quebra de linha. Devolve a altura ocupada.
export function paragraph(ctx, str, x, y, width, { size = 48, weight = 800, color = C.ink, lineHeight = 1.08, align = 'left', maxLines = 99, alpha = 1, reveal = 1 } = {}) {
  let lines = wrap(ctx, str, width, size, weight);
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    lines[maxLines - 1] = ellipsize(ctx, lines[maxLines - 1] + '…', width, size, weight);
  }
  lines.forEach((line, i) => {
    const p = clamp(reveal * lines.length - i);
    if (p <= 0) return;
    text(ctx, line, x, y + i * size * lineHeight + (1 - easeOut(p)) * 40, { size, weight, color, align, alpha: alpha * easeOut(p) });
  });
  return lines.length * size * lineHeight;
}

// ---------- moldura comum ----------
export function background(ctx, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
}

export function label(ctx, str, color, t = 99) {
  const a = ease(t, 0, 0.5);
  text(ctx, str.toUpperCase(), M, 196 - (1 - a) * 20, { size: 34, weight: 700, color, alpha: a, spacing: 5 });
}

export function footer(ctx, color, right = '') {
  // balãozinho do logo
  ctx.save();
  ctx.translate(M, H - 118);
  ctx.fillStyle = color;
  rect(ctx, 0, 0, 46, 38, 14, color);
  ctx.beginPath();
  ctx.moveTo(8, 30);
  ctx.lineTo(4, 50);
  ctx.lineTo(24, 36);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  text(ctx, 'Retrospectiva do Zap', M + 64, H - 88, { size: 32, weight: 700, color });
  if (right) text(ctx, right, W - M, H - 88, { size: 32, weight: 500, color, align: 'right', alpha: 0.8 });
}

// Granulado leve por cima de tudo, pra tirar a cara de "cor chapada".
const grainCache = new WeakMap();
export function grain(ctx, alpha = 0.06) {
  let pattern = grainCache.get(ctx);
  if (!pattern) {
    const size = 256;
    const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(size, size) : Object.assign(document.createElement('canvas'), { width: size, height: size });
    const g = c.getContext('2d');
    const img = g.createImageData(size, size);
    const rnd = seeded(7);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rnd() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    pattern = ctx.createPattern(c, 'repeat');
    grainCache.set(ctx, pattern);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
