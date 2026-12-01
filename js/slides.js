// As telas do story. Cada tela tem:
//   id    — nome usado no arquivo da imagem
//   dur   — quantos segundos fica na tela
//   when  — (opcional) só aparece se a conversa tiver dados pra ela
//   draw  — desenha a tela no instante `t` (em segundos). Com t grande, desenha o estado final.

import {
  W, H, M, C, ease, easeBack, easeInOut, clamp, seeded,
  fmt, fmtDate, fmtDayMonth, fmtMonthYear, fmtTime, fmtDuration, pct, WEEKDAYS,
  rect, card, circle, text, measure, fit, ellipsize, wrap, paragraph, background, label, footer, grain,
} from './draw.js?v=7';

const DAY = 86400000;

export function short(name = '') {
  const n = name.trim();
  if (!n || n.startsWith('+') || /^\d/.test(n)) return n;
  const parts = n.split(/\s+/);
  return parts[0].length >= 3 || parts.length === 1 ? parts[0] : parts.slice(0, 2).join(' ');
}

const years = (S) => {
  const a = S.start.getFullYear();
  const b = S.end.getFullYear();
  return a === b ? String(a) : `${a}–${String(b).slice(-2)}`;
};

const LAUGH_STYLE = { kkk: 'kkkk', kakaka: 'kakaka', haha: 'hahaha', hehe: 'hehe', rsrs: 'rsrs', ksks: 'ksksks', huahua: 'huahua', asjasj: 'asjasj' };

const PERSONA = {
  madrugada: { emoji: '🦉', text: 'corujas da madrugada' },
  manha: { emoji: '☀️', text: 'gente da manhã' },
  tarde: { emoji: '🌤️', text: 'da turma da tarde' },
  noite: { emoji: '🌙', text: 'da galera da noite' },
};

// Entra subindo e aparecendo.
function rise(ctx, t, delay, draw, { dist = 50, dur = 0.7 } = {}) {
  const a = ease(t, delay, dur);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(0, (1 - a) * dist);
  draw();
  ctx.restore();
}

// Entra crescendo a partir de um ponto.
function pop(ctx, t, delay, cx, cy, draw, dur = 0.7) {
  const a = ease(t, delay, dur, easeBack);
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha *= clamp(a * 2);
  ctx.translate(cx, cy);
  ctx.scale(Math.max(0.01, 0.85 + 0.15 * a), Math.max(0.01, 0.85 + 0.15 * a));
  ctx.translate(-cx, -cy);
  draw();
  ctx.restore();
}

// ------------------------------------------------------------------ 1. abertura
const abertura = {
  id: 'abertura',
  dur: 5,
  draw(ctx, t, S) {
    background(ctx, C.ink);
    circle(ctx, 960, 1760, 560 * ease(t, 0.15, 1.1, easeBack), C.lime);
    circle(ctx, 920, 330, 70 * ease(t, 0.6, 0.8, easeBack), C.pink);
    circle(ctx, 1010, 470, 34 * ease(t, 0.75, 0.8, easeBack), C.yellow);
    label(ctx, 'Retrospectiva do Zap', C.lime, t);

    const solo = !S.isGroup && S.people.length < 2;
    const lines = S.isGroup || solo
      ? [S.title || (solo ? short(S.people[0].name) : 'O grupo'), 'em números']
      : [short(S.people[0].name), '&', short(S.people[1].name)];
    const width = W - 2 * M;
    let y = 700;
    lines.forEach((line, i) => {
      const accent = line === '&' || line === 'em números';
      const size = line === '&' ? 150 : accent ? fit(ctx, line, width, 130) : fit(ctx, line, width, 210);
      if (i > 0) y += line === '&' ? 160 : size * 0.98;
      const yy = y;
      rise(ctx, t, 0.25 + i * 0.15, () => text(ctx, line, M, yy, { size, color: accent ? C.lime : C.white }));
    });

    const range = `${fmtMonthYear(S.start)}  →  ${fmtMonthYear(S.end)}`;
    const pillW = measure(ctx, range, 46, 600) + 72;
    rise(ctx, t, 0.8, () => {
      rect(ctx, M, y + 80, pillW, 96, 48);
      ctx.lineWidth = 4;
      ctx.strokeStyle = C.white;
      ctx.stroke();
      text(ctx, range, M + 36, y + 144, { size: 46, weight: 600, color: C.white });
    });

    const yr = years(S);
    rise(ctx, t, 1.0, () => text(ctx, yr, 770, 1640, { size: fit(ctx, yr, 560, 170), color: C.ink, align: 'center' }));
  },
};

// ------------------------------------------------------------------ 2. primeira mensagem
function bubblePath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x - 38, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + 54);
  ctx.closePath();
}

const primeira = {
  id: 'primeira-mensagem',
  dur: 7,
  when: (S) => !!S.first,
  draw(ctx, t, S) {
    background(ctx, C.paper);
    label(ctx, 'Como tudo começou', C.blue, t);
    const titleH = paragraph(ctx, 'A primeira mensagem', M, 340, W - 2 * M, { size: 120, color: C.ink, reveal: ease(t, 0.1, 0.8) });

    const bx = M + 38;
    const by = 340 + titleH + 40;
    const bw = W - 2 * M - 38;
    const pad = 52;
    const size = 58;
    const lines = wrap(ctx, S.first.text, bw - 2 * pad, size, 600).slice(0, 6);
    const bh = pad + 44 + 34 + lines.length * size * 1.22 + 70 + pad / 2;

    pop(ctx, t, 0.6, bx, by, () => {
      ctx.save();
      ctx.translate(14, 14);
      bubblePath(ctx, bx, by, bw, bh, 44);
      ctx.fillStyle = C.ink;
      ctx.fill();
      ctx.restore();
      bubblePath(ctx, bx, by, bw, bh, 44);
      ctx.fillStyle = C.white;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = C.ink;
      ctx.stroke();

      text(ctx, ellipsize(ctx, S.first.author, bw - 2 * pad, 40), bx + pad, by + pad + 36, { size: 40, color: C.blue });
      // efeito de digitação
      let chars = Math.max(0, Math.floor((t - 1.1) * 38));
      lines.forEach((line, i) => {
        const glyphs = Array.from(line);
        const shown = glyphs.slice(0, chars).join('');
        chars -= glyphs.length;
        if (shown) text(ctx, shown, bx + pad, by + pad + 44 + 34 + size + i * size * 1.22 - 12, { size, weight: 600, color: C.ink });
      });
      text(ctx, fmtTime(S.first.date), bx + bw - pad, by + bh - 34, { size: 34, weight: 600, color: '#8A8478', align: 'right' });
    });

    const y = by + bh + 150;
    const since = Math.max(0, Math.round((Date.now() - S.first.date) / DAY));
    rise(ctx, t, 1.6, () => text(ctx, fmtDate(S.first.date), M, y, { size: 96, color: C.ink }));
    rise(ctx, t, 1.8, () => {
      const str = since === 1 ? 'há 1 dia' : `há ${fmt(since)} dias`;
      const w = measure(ctx, str, 50, 700) + 64;
      rect(ctx, M, y + 44, w, 92, 46, C.blue);
      text(ctx, str, M + 32, y + 106, { size: 50, weight: 700, color: C.white });
    });
    footer(ctx, C.ink, years(S));
  },
};

// ------------------------------------------------------------------ 3. total
const total = {
  id: 'total',
  dur: 7,
  draw(ctx, t, S) {
    background(ctx, C.tomato);
    label(ctx, 'Total', C.ink, t);

    // "digitando..."
    pop(ctx, t, 0.3, W - M - 100, 170, () => {
      card(ctx, W - M - 200, 124, 200, 92, { fill: C.cream, r: 46, offset: 8, lw: 5 });
      for (let i = 0; i < 3; i++) circle(ctx, W - M - 150 + i * 50, 170 + Math.sin(t * 7 - i * 0.9) * 8, 13, C.ink);
    });

    const intro = `Em ${fmt(S.spanDays)} dias, ${S.isGroup ? 'o grupo trocou' : 'vocês trocaram'}`;
    const introH = paragraph(ctx, intro, M, 390, W - 2 * M, { size: 72, color: C.ink, reveal: ease(t, 0.1, 0.8) });

    const size = fit(ctx, fmt(S.total), W - 2 * M, 300);
    const y = 390 + introH + size * 0.72;
    const value = S.total * ease(t, 0.6, 1.8, easeInOut);
    rise(ctx, t, 0.5, () => text(ctx, fmt(value), M - 6, y, { size, color: C.ink }));
    rise(ctx, t, 0.8, () => text(ctx, S.total === 1 ? 'mensagem' : 'mensagens', M, y + 130, { size: 120, color: C.cream }));

    const cy = y + 260;
    const cw = (W - 2 * M - 40) / 2;
    const cards = [
      [S.perDay >= 10 ? fmt(S.perDay) : S.perDay.toLocaleString('pt-BR', { maximumFractionDigits: 1 }), 'mensagens por dia, em média'],
      [pct(S.activeDays / S.spanDays), 'dos dias com conversa'],
    ];
    cards.forEach(([value2, caption], i) => {
      const x = M + i * (cw + 40);
      pop(ctx, t, 2.0 + i * 0.2, x + cw / 2, cy + 160, () => {
        card(ctx, x, cy, cw, 330, { fill: C.cream });
        text(ctx, value2, x + 40, cy + 150, { size: fit(ctx, value2, cw - 80, 130), color: C.tomato });
        paragraph(ctx, caption, x + 40, cy + 220, cw - 80, { size: 40, weight: 600, color: C.ink, maxLines: 2 });
      });
    });

    const pages = Math.max(1, Math.round(S.totalWords / 250));
    rise(ctx, t, 2.6, () => paragraph(ctx, pages === 1 ? `Foram ${fmt(S.totalWords)} palavras. Dá pra encher uma página de livro.` : `Foram ${fmt(S.totalWords)} palavras. Dá pra encher umas ${fmt(pages)} páginas de livro.`, M, cy + 470, W - 2 * M, { size: 50, weight: 700, color: C.ink }));
    footer(ctx, C.ink, years(S));
  },
};

// ------------------------------------------------------------------ 4. quem fala mais
const pessoas = {
  id: 'quem-fala-mais',
  dur: 6.5,
  when: (S) => S.people.length >= 2,
  draw(ctx, t, S) {
    background(ctx, C.blue);
    label(ctx, 'Quem fala mais', C.yellow, t);
    const title = S.isGroup ? 'Quem mais fala no grupo' : 'Quem manda mais mensagem?';
    const titleH = paragraph(ctx, title, M, 340, W - 2 * M, { size: 104, color: C.white, reveal: ease(t, 0.1, 0.8) });

    const list = S.people.slice(0, S.isGroup ? 6 : 2);
    const big = list.length <= 2;
    const rowH = big ? 290 : 175;
    const nameSize = big ? 72 : 48;
    const barH = big ? 120 : 66;
    const maxShare = list[0].share;
    let y = 340 + titleH + 60;
    list.forEach((p, i) => {
      const yy = y + i * rowH;
      rise(ctx, t, 0.6 + i * 0.15, () => {
        text(ctx, ellipsize(ctx, p.name, W - 2 * M - 260, nameSize), M, yy + nameSize, { size: nameSize, color: C.white });
        text(ctx, fmt(p.count), W - M, yy + nameSize, { size: big ? 44 : 36, weight: 600, color: C.white, align: 'right', alpha: 0.8 });
        const by = yy + nameSize + 26;
        rect(ctx, M, by, W - 2 * M, barH, barH / 2, 'rgba(255,255,255,0.16)');
        const grow = ease(t, 0.9 + i * 0.2, 1.2, easeInOut);
        const bw = Math.max(barH, (W - 2 * M) * (p.share / maxShare) * grow);
        rect(ctx, M, by, bw, barH, barH / 2, i === 0 ? C.yellow : C.white);
        const label2 = pct(p.share * grow);
        const ls = big ? 64 : 38;
        if (bw > measure(ctx, label2, ls) + 60) text(ctx, label2, M + bw - 30, by + barH / 2 + ls * 0.36, { size: ls, color: C.ink, align: 'right' });
      });
    });

    const [a, b] = S.people;
    let caption;
    if (S.isGroup) {
      caption = `${short(a.name)} mandou ${pct(a.share)} de todas as mensagens do grupo.`;
      if (S.people.length > list.length) caption += ` E o grupo ainda tem mais ${S.people.length - list.length} ${S.people.length - list.length === 1 ? 'pessoa' : 'pessoas'}.`;
    } else if (a.share - b.share < 0.06) {
      caption = 'Empate técnico: vocês falam praticamente a mesma quantidade. 🤝';
    } else {
      caption = `${short(a.name)} mandou ${fmt(a.count - b.count)} mensagens a mais. Fala muito, hein? 😅`;
    }
    const captionY = y + list.length * rowH + 70;
    rise(ctx, t, 2.2, () => paragraph(ctx, caption, M, captionY, W - 2 * M, { size: 54, weight: 700, color: C.white }));

    // Quem escreve textão (mais palavras por mensagem).
    const writers = S.people.filter((p) => p.avgWords > 0 && p.count >= 20).sort((a, b) => b.avgWords - a.avgWords);
    const cardY = captionY + wrap(ctx, caption, W - 2 * M, 54, 700).length * 58 + 70;
    if (writers.length >= 2 && cardY + 230 < 1740) {
      const p = writers[0];
      const avg = p.avgWords.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
      pop(ctx, t, 2.8, W / 2, cardY + 115, () => {
        card(ctx, M, cardY, W - 2 * M, 230);
        text(ctx, '📝', M + 44, cardY + 118, { size: 84, baseline: 'middle' });
        text(ctx, 'Quem escreve textão', M + 170, cardY + 88, { size: 36, weight: 700, color: C.ink, alpha: 0.7 });
        text(ctx, ellipsize(ctx, short(p.name), 340, 66), M + 170, cardY + 168, { size: 66, color: C.ink });
        text(ctx, avg, W - M - 44, cardY + 140, { size: 96, color: C.blue, align: 'right' });
        text(ctx, 'palavras por mensagem', W - M - 44, cardY + 186, { size: 28, weight: 700, color: C.ink, align: 'right', alpha: 0.7 });
      });
    }
    footer(ctx, C.white, years(S));
  },
};

// ------------------------------------------------------------------ 5. horários
const horarios = {
  id: 'horarios',
  dur: 7,
  draw(ctx, t, S) {
    background(ctx, C.navy);
    const rnd = seeded(3);
    for (let i = 0; i < 90; i++) {
      const x = rnd() * W;
      const y = rnd() * H;
      const r = 1.5 + rnd() * 3;
      ctx.globalAlpha = 0.2 + 0.6 * Math.abs(Math.sin(t * 1.2 + i));
      circle(ctx, x, y, r, C.white);
    }
    ctx.globalAlpha = 1;
    label(ctx, 'Horários', C.yellow, t);

    const persona = PERSONA[S.period];
    rise(ctx, t, 0.15, () => text(ctx, S.isGroup ? 'Esse grupo é' : 'Vocês são', M, 350, { size: 64, weight: 700, color: C.white }));
    rise(ctx, t, 0.35, () => paragraph(ctx, persona.text, M, 480, W - 2 * M, { size: 116, color: C.yellow }));

    const cx = W / 2;
    const cy = 1160;
    const inner = 165;
    const maxLen = 225;
    const max = Math.max(...S.byHour) || 1;
    ctx.lineCap = 'round';
    for (let h = 0; h < 24; h++) {
      const angle = -Math.PI / 2 + ((h + 0.5) / 24) * Math.PI * 2;
      const len = 24 + (S.byHour[h] / max) * (maxLen - 24) * ease(t, 0.8 + h * 0.04, 0.8);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * (inner + 14), cy + Math.sin(angle) * (inner + 14));
      ctx.lineTo(cx + Math.cos(angle) * (inner + 14 + len), cy + Math.sin(angle) * (inner + 14 + len));
      ctx.lineWidth = 30;
      ctx.strokeStyle = h === S.peakHour ? C.yellow : 'rgba(255,255,255,0.78)';
      ctx.stroke();
    }
    for (const h of [0, 6, 12, 18]) {
      const angle = -Math.PI / 2 + (h / 24) * Math.PI * 2;
      const r = inner + maxLen + 62;
      text(ctx, `${h}h`, cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, { size: 36, weight: 700, color: C.white, align: 'center', baseline: 'middle', alpha: 0.65 * ease(t, 0.8) });
    }
    pop(ctx, t, 1.4, cx, cy, () => {
      circle(ctx, cx, cy, inner - 6, 'rgba(255,255,255,0.08)');
      text(ctx, persona.emoji, cx, cy - 58, { size: 72, align: 'center', baseline: 'middle' });
      text(ctx, `${S.peakHour}h`, cx, cy + 46, { size: 96, color: C.yellow, align: 'center', baseline: 'middle' });
      text(ctx, 'pico', cx, cy + 112, { size: 32, weight: 600, color: C.white, align: 'center', baseline: 'middle', alpha: 0.7 });
    });

    const next = (S.peakHour + 1) % 24;
    const caption = S.nightShare >= 0.12
      ? `${pct(S.nightShare)} das mensagens foram entre meia-noite e 5h da manhã.`
      : `O horário em que mais rola conversa é das ${S.peakHour}h às ${next}h.`;
    rise(ctx, t, 2.2, () => paragraph(ctx, caption, M, 1690, W - 2 * M, { size: 50, weight: 700, color: C.white, maxLines: 2 }));
    footer(ctx, C.white, years(S));
  },
};

// ------------------------------------------------------------------ 6. o dia mais intenso
const WEEKDAY_FULL = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

const dia = {
  id: 'dia-mais-intenso',
  dur: 7,
  draw(ctx, t, S) {
    background(ctx, C.yellow);
    label(ctx, 'O dia mais intenso', C.ink, t);
    const d = S.busiestDay.date;
    const dm = fmtDayMonth(d);
    rise(ctx, t, 0.15, () => text(ctx, dm, M - 8, 500, { size: fit(ctx, dm, W - 2 * M, 250), color: C.ink }));
    rise(ctx, t, 0.3, () => text(ctx, String(d.getFullYear()), M, 610, { size: 110, color: C.pink }));
    const wd = d.getDay();
    rise(ctx, t, 0.45, () => text(ctx, `Foi ${wd === 0 || wd === 6 ? 'num' : 'numa'} ${WEEKDAY_FULL[wd]}`, M, 700, { size: 50, weight: 600, color: C.ink }));
    pop(ctx, t, 0.8, M + 300, 800, () => {
      const str = `${fmt(S.busiestDay.count)} mensagens em um só dia`;
      const size = Math.min(52, fit(ctx, str, W - 2 * M - 80, 52));
      card(ctx, M, 750, Math.min(W - 2 * M, measure(ctx, str, size) + 80), 120, { fill: C.ink, border: null, shadow: C.pink, r: 60, offset: 10 });
      text(ctx, str, M + 40, 750 + 60 + size * 0.36, { size, color: C.yellow });
    });

    rise(ctx, t, 1.4, () => {
      ctx.fillStyle = C.ink;
      ctx.fillRect(M, 960, W - 2 * M, 6);
      text(ctx, 'Maior sequência', M, 1050, { size: 40, weight: 700, color: C.ink });
      const str = `${fmt(S.streak.days)} ${S.streak.days === 1 ? 'dia' : 'dias seguidos'}`;
      text(ctx, str, M - 4, 1180, { size: fit(ctx, str, W - 2 * M, 136), color: C.ink });
      text(ctx, `${fmtDate(S.streak.from)}  →  ${fmtDate(S.streak.to)}`, M, 1250, { size: 42, weight: 600, color: C.ink, alpha: 0.75 });
    });

    rise(ctx, t, 1.9, () => text(ctx, `Dia favorito: ${WEEKDAY_FULL[S.peakWeekday]}`, M, 1390, { size: 44, weight: 700, color: C.ink }));
    const max = Math.max(...S.byWeekday) || 1;
    const bw = 96;
    const gap = (W - 2 * M - 7 * bw) / 6;
    'DSTQQSS'.split('').forEach((letter, i) => {
      const x = M + i * (bw + gap);
      const h = Math.max(bw, 200 * (S.byWeekday[i] / max) * ease(t, 2.0 + i * 0.07, 0.8));
      rect(ctx, x, 1650 - h, bw, h, 28, i === S.peakWeekday ? C.pink : C.ink);
      text(ctx, letter, x + bw / 2, 1712, { size: 40, weight: 800, color: C.ink, align: 'center', alpha: ease(t, 2.0) });
    });
    footer(ctx, C.ink, years(S));
  },
};

// ------------------------------------------------------------------ 7. palavras
const palavras = {
  id: 'palavras',
  dur: 7,
  when: (S) => S.topWords.length >= 3,
  draw(ctx, t, S) {
    background(ctx, C.lime);
    label(ctx, 'Palavras', C.ink, t);
    const titleH = paragraph(ctx, 'As palavras que mais aparecem', M, 340, W - 2 * M, { size: 104, color: C.ink, reveal: ease(t, 0.1, 0.8) });
    let y = 340 + titleH + 20;
    S.topWords.slice(0, 8).forEach((w, i) => {
      const first = i === 0;
      const h = first ? 160 : 112;
      const yy = y;
      y += h + (first ? 20 : 0);
      const a = ease(t, 0.7 + i * 0.12, 0.6);
      if (a <= 0) return;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate((1 - a) * 260, 0);
      const size = first ? 100 : Math.max(56, 80 - i * 4);
      if (first) card(ctx, M, yy, W - 2 * M, h, { fill: C.blue, r: h / 2, offset: 10 });
      const base = yy + h / 2 + size * 0.34;
      text(ctx, String(i + 1).padStart(2, '0'), first ? M + 48 : M, base - (first ? 8 : 4), { size: 38, weight: 700, color: first ? C.lime : C.blue });
      const count = `${fmt(w.count)}×`;
      const countW = measure(ctx, count, 40, 600);
      const x = M + (first ? 140 : 90);
      const right = W - M - (first ? 48 : 0);
      text(ctx, ellipsize(ctx, w.word, right - x - countW - 30, size), x, base, { size, color: first ? C.white : C.ink });
      text(ctx, count, right, base - 8, { size: 40, weight: 600, color: first ? C.white : C.ink, align: 'right', alpha: 0.8 });
      ctx.restore();
    });
    footer(ctx, C.ink, years(S));
  },
};

// ------------------------------------------------------------------ 8. emojis
const emojis = {
  id: 'emojis',
  dur: 6.5,
  when: (S) => S.emojiTotal >= 5 && S.topEmojis.length > 0,
  draw(ctx, t, S) {
    background(ctx, C.pink);
    label(ctx, 'Emojis', C.white, t);
    paragraph(ctx, S.isGroup ? 'O emoji do grupo' : 'O emoji de vocês', M, 340, W - 2 * M, { size: 104, color: C.white, reveal: ease(t, 0.1, 0.8) });

    const [top, ...rest] = S.topEmojis;
    const a = ease(t, 0.5, 0.9, easeBack);
    if (a > 0) {
      ctx.save();
      ctx.translate(W / 2, 830);
      ctx.rotate(Math.sin(t * 2.2) * 0.07 * ease(t, 1.2));
      ctx.scale(a, a);
      text(ctx, top.emoji, 0, 0, { size: 380, align: 'center', baseline: 'middle' });
      ctx.restore();
    }
    rise(ctx, t, 1.1, () => text(ctx, `usado ${fmt(top.count)} vezes`, W / 2, 1160, { size: 64, color: C.white, align: 'center' }));

    const next = rest.slice(0, 4);
    if (next.length) {
      pop(ctx, t, 1.6, W / 2, 1390, () => {
        card(ctx, M, 1260, W - 2 * M, 250);
        next.forEach((e, i) => {
          const x = M + ((W - 2 * M) * (i + 0.5)) / next.length;
          text(ctx, e.emoji, x, 1360, { size: 96, align: 'center', baseline: 'middle' });
          text(ctx, fmt(e.count), x, 1470, { size: 38, weight: 700, color: C.ink, align: 'center' });
        });
      });
    }

    const favs = S.isGroup ? [] : S.people.slice(0, 2).filter((p) => p.topEmoji);
    if (favs.length === 2) {
      rise(ctx, t, 2.1, () => {
        text(ctx, 'O favorito de cada um', M, 1620, { size: 38, weight: 700, color: C.white, alpha: 0.85 });
        favs.forEach((p, i) => {
          const str = `${ellipsize(ctx, short(p.name), 300, 54)} ${p.topEmoji}`;
          text(ctx, str, i === 0 ? M : W - M, 1700, { size: 54, color: C.white, align: i === 0 ? 'left' : 'right' });
        });
      });
    }
    footer(ctx, C.white, years(S));
  },
};

// ------------------------------------------------------------------ 9. risadas
const risadas = {
  id: 'risadas',
  dur: 7,
  when: (S) => S.laughs.total >= 5,
  draw(ctx, t, S) {
    background(ctx, C.purple);
    const style = LAUGH_STYLE[S.laughs.topStyle] || 'kkkk';
    const row = style.repeat(Math.ceil(40 / style.length));
    for (let r = 0; r < 10; r++) {
      const dir = r % 2 ? 1 : -1;
      const x = -600 + ((t * 70 * dir) % 600) + (r % 3) * 120;
      text(ctx, row, x, 260 + r * 180, { size: 150, color: C.lime, alpha: 0.09 });
    }
    label(ctx, 'Risadas', C.lime, t);

    rise(ctx, t, 0.15, () => text(ctx, S.isGroup ? 'O grupo riu' : 'Vocês riram', M, 370, { size: 72, color: C.white }));
    const size = fit(ctx, fmt(S.laughs.total), W - 2 * M, 280);
    const value = S.laughs.total * ease(t, 0.5, 1.6, easeInOut);
    rise(ctx, t, 0.35, () => text(ctx, fmt(value), M - 6, 370 + size * 0.86, { size, color: C.lime }));
    rise(ctx, t, 0.6, () => text(ctx, 'vezes', M, 370 + size * 0.86 + 120, { size: 110, color: C.white }));

    const cy = 370 + size * 0.86 + 220;
    const longest = S.laughs.longest;
    pop(ctx, t, 1.6, W / 2, cy + 200, () => {
      card(ctx, M, cy, W - 2 * M, 420);
      if (longest && longest.length >= 6) {
        text(ctx, 'O maior kkkk teve', M + 52, cy + 84, { size: 46, weight: 700, color: C.ink });
        text(ctx, `${fmt(longest.length)} letras`, M + 48, cy + 196, { size: fit(ctx, `${fmt(longest.length)} letras`, W - 2 * M - 104, 110), color: C.purple });
        const kk = 'k'.repeat(Math.min(longest.length, 160));
        const shownK = kk.slice(0, Math.max(0, Math.floor((t - 2.0) * 60)));
        paragraph(ctx, shownK || ' ', M + 52, cy + 262, W - 2 * M - 104, { size: 40, weight: 700, color: C.purple, maxLines: 2, lineHeight: 1.1 });
        text(ctx, `— ${short(longest.author)}, ${fmtDate(longest.date)}`, M + 52, cy + 380, { size: 36, weight: 600, color: C.ink, alpha: 0.7 });
      } else {
        text(ctx, 'O jeito oficial de rir aqui', M + 52, cy + 90, { size: 46, weight: 700, color: C.ink });
        text(ctx, style, M + 48, cy + 270, { size: fit(ctx, style, W - 2 * M - 104, 180), color: C.purple });
      }
    });

    const laughers = [...S.people].sort((a, b) => b.laughs - a.laughs);
    if (S.people.length >= 2 && laughers[0].laughs > 0) {
      const share = laughers[0].laughs / Math.max(1, S.laughs.total);
      rise(ctx, t, 2.3, () => paragraph(ctx, `${short(laughers[0].name)} é quem mais ri: ${pct(share)} das risadas.`, M, cy + 540, W - 2 * M, { size: 54, weight: 700, color: C.white, maxLines: 2 }));
    }
    if (S.laughs.kLetters >= 100) {
      rise(ctx, t, 2.6, () => text(ctx, `Ao todo, ${fmt(S.laughs.kLetters)} letras K digitadas.`, M, 1720, { size: 42, weight: 700, color: C.lime }));
    }
    footer(ctx, C.white, years(S));
  },
};

// ------------------------------------------------------------------ 10. tempo de resposta
const resposta = {
  id: 'tempo-de-resposta',
  dur: 7,
  when: (S) => S.people.filter((p) => p.replies >= 10).length >= 2,
  draw(ctx, t, S) {
    background(ctx, C.teal);
    label(ctx, 'Tempo de resposta', C.ink, t);
    const titleH = paragraph(ctx, 'Quem responde mais rápido?', M, 340, W - 2 * M, { size: 104, color: C.ink, reveal: ease(t, 0.1, 0.8) });

    const list = S.people.filter((p) => p.replies >= 10).slice(0, 4).sort((a, b) => a.replyMean - b.replyMean);
    const compact = list.length > 2;
    const h = compact ? 160 : 230;
    let y = 340 + titleH + 40;
    list.forEach((p, i) => {
      const yy = y + i * (h + 28);
      const icon = i === 0 ? '🐇' : i === list.length - 1 ? '🐢' : '🚶';
      pop(ctx, t, 0.7 + i * 0.2, W / 2, yy + h / 2, () => {
        card(ctx, M, yy, W - 2 * M, h, { fill: i === 0 ? C.lime : C.white });
        text(ctx, icon, M + 50, yy + h / 2, { size: compact ? 76 : 100, baseline: 'middle' });
        const time = fmtDuration(p.replyMean);
        const timeSize = fit(ctx, time, 300, compact ? 76 : 96);
        const timeW = measure(ctx, time, timeSize);
        const nx = M + (compact ? 160 : 190);
        text(ctx, ellipsize(ctx, short(p.name), W - M - 48 - timeW - nx - 24, compact ? 46 : 54), nx, yy + h / 2 - (compact ? 4 : 8), { size: compact ? 46 : 54, color: C.ink });
        text(ctx, 'tempo médio', nx, yy + h / 2 + (compact ? 40 : 50), { size: compact ? 28 : 34, weight: 600, color: C.ink, alpha: 0.7 });
        text(ctx, time, W - M - 48, yy + h / 2 + timeSize * 0.36, { size: timeSize, color: C.ink, align: 'right' });
      });
    });

    y += list.length * (h + 28) + 90;
    const starters = [...S.people].sort((a, b) => b.starts - a.starts);
    rise(ctx, t, 1.8, () => {
      text(ctx, 'Quem puxa assunto', M, y, { size: 56, color: C.ink });
      if (!S.isGroup && starters.length === 2) {
        const [a, b] = starters;
        const by = y + 40;
        const bw = W - 2 * M;
        rect(ctx, M, by, bw, 110, 55, C.white);
        const aw = Math.max(110, bw * a.startShare * ease(t, 2.0, 1, easeInOut));
        rect(ctx, M, by, aw, 110, 55, C.ink);
        text(ctx, `${ellipsize(ctx, short(a.name), bw / 2 - 160, 44)} ${pct(a.startShare)}`, M + 40, by + 71, { size: 44, color: C.white });
        text(ctx, `${pct(b.startShare)} ${ellipsize(ctx, short(b.name), bw / 2 - 160, 44)}`, M + bw - 40, by + 71, { size: 44, color: C.ink, align: 'right' });
        paragraph(ctx, 'Conta quem manda a primeira mensagem depois de 6 horas de silêncio.', M, by + 176, W - 2 * M, { size: 32, weight: 600, color: C.ink, alpha: 0.7, lineHeight: 1.25 });
      } else {
        starters.slice(0, 3).forEach((p, i) => {
          text(ctx, `${i + 1}. ${ellipsize(ctx, p.name, W - 2 * M - 200, 48)}`, M, y + 80 + i * 70, { size: 48, weight: 700, color: C.ink });
          text(ctx, pct(p.startShare), W - M, y + 80 + i * 70, { size: 48, weight: 700, color: C.ink, align: 'right' });
        });
      }
    });
    footer(ctx, C.ink, years(S));
  },
};

// ------------------------------------------------------------------ 11. mídia
const midia = {
  id: 'midia',
  dur: 6.5,
  when: (S) => Object.values(S.media).some((n) => n > 0),
  draw(ctx, t, S) {
    background(ctx, C.orange);
    label(ctx, 'Mídia', C.ink, t);
    const titleH = paragraph(ctx, 'Nem tudo foi texto', M, 340, W - 2 * M, { size: 116, color: C.ink, reveal: ease(t, 0.1, 0.8) });

    const items = [
      ['🎤', S.media.audio, 'áudios'],
      ['📸', S.media.photo, 'fotos'],
      ['🧸', S.media.sticker, 'figurinhas'],
      ['🎬', S.media.video, 'vídeos e GIFs'],
      ['📎', S.media.media, 'mídias'],
    ].filter(([, n]) => n > 0).slice(0, 4);

    const top = 340 + titleH + 50;
    const gap = 40;
    const tw = items.length === 1 ? W - 2 * M : (W - 2 * M - gap) / 2;
    const th = 320;
    items.forEach(([emoji, n, name], i) => {
      const x = M + (i % 2) * (tw + gap);
      const y = top + Math.floor(i / 2) * (th + gap);
      pop(ctx, t, 0.6 + i * 0.15, x + tw / 2, y + th / 2, () => {
        card(ctx, x, y, tw, th, { fill: C.cream });
        text(ctx, emoji, x + 44, y + 100, { size: 76, baseline: 'middle' });
        const v = fmt(n * ease(t, 0.8 + i * 0.15, 1.2, easeInOut));
        text(ctx, v, x + 40, y + 236, { size: fit(ctx, fmt(n), tw - 80, 120), color: C.ink });
        text(ctx, name, x + 44, y + 288, { size: 38, weight: 600, color: C.ink, alpha: 0.75 });
      });
    });

    let y = top + Math.ceil(items.length / 2) * (th + gap) + 70;
    const lines = [];
    if (S.media.deleted) lines.push(`🗑️ ${fmt(S.media.deleted)} ${S.media.deleted === 1 ? 'mensagem apagada' : 'mensagens apagadas'}`);
    if (S.media.edited) lines.push(`✏️ ${fmt(S.media.edited)} ${S.media.edited === 1 ? 'mensagem editada' : 'mensagens editadas'}`);
    const audioKing = [...S.people].sort((a, b) => b.audio - a.audio)[0];
    if (S.people.length >= 2 && audioKing.audio >= 10) lines.push(`${short(audioKing.name)} lidera nos áudios: ${fmt(audioKing.audio)}`);
    lines.forEach((line, i) => {
      rise(ctx, t, 1.8 + i * 0.2, () => text(ctx, ellipsize(ctx, line, W - 2 * M, 50, 700), M, y + i * 76, { size: 50, weight: 700, color: C.ink }));
    });
    footer(ctx, C.ink, years(S));
  },
};

// ------------------------------------------------------------------ 12. resumo
const resumo = {
  id: 'resumo',
  dur: 8,
  draw(ctx, t, S) {
    background(ctx, C.ink);
    label(ctx, 'Resumo', C.lime, t);
    const who = S.isGroup || S.people.length < 2 ? (S.title || short(S.people[0].name)) : `${short(S.people[0].name)} & ${short(S.people[1].name)}`;
    rise(ctx, t, 0.15, () => text(ctx, who, M, 330, { size: fit(ctx, who, W - 2 * M, 120), color: C.white }));
    rise(ctx, t, 0.3, () => text(ctx, `${fmtMonthYear(S.start)}  →  ${fmtMonthYear(S.end)}`, M, 410, { size: 44, weight: 600, color: C.white, alpha: 0.7 }));

    const tiles = [
      [C.tomato, C.ink, 'mensagens', fmt(S.total)],
      [C.pink, C.ink, 'emoji favorito', S.topEmojis[0]?.emoji || '—'],
      [C.yellow, C.ink, 'dias seguidos', fmt(S.streak.days)],
      [C.lime, C.ink, 'palavra favorita', S.topWords[0]?.word || '—'],
      [C.purple, C.white, 'risadas', fmt(S.laughs.total)],
      [C.teal, C.ink, 'horário de pico', `${S.peakHour}h`],
    ];
    const gap = 36;
    const tw = (W - 2 * M - gap) / 2;
    const th = 360;
    tiles.forEach(([bg, ink, name, value], i) => {
      const x = M + (i % 2) * (tw + gap);
      const y = 480 + Math.floor(i / 2) * (th + gap);
      pop(ctx, t, 0.5 + i * 0.12, x + tw / 2, y + th / 2, () => {
        rect(ctx, x, y, tw, th, 40, bg);
        text(ctx, name, x + 40, y + 70, { size: 36, weight: 700, color: ink, alpha: 0.85 });
        text(ctx, value, x + 36, y + th - 54, { size: fit(ctx, value, tw - 76, 150), color: ink });
      });
    });
    footer(ctx, C.white, years(S));
  },
};

// ------------------------------------------------------------------ linha do tempo (mês a mês)
const MONTHS_LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const linha = {
  id: 'linha-do-tempo',
  dur: 7,
  when: (S) => S.byMonth.length >= 2,
  draw(ctx, t, S) {
    background(ctx, C.cream);
    label(ctx, 'Linha do tempo', C.tomato, t);
    paragraph(ctx, 'Mês a mês', M, 340, W - 2 * M, { size: 130, color: C.ink, reveal: ease(t, 0.1, 0.8) });

    const months = S.byMonth;
    const n = months.length;
    const gap = n <= 12 ? 14 : n <= 24 ? 8 : n <= 48 ? 4 : 2;
    const bw = Math.max(2, (W - 2 * M - gap * (n - 1)) / n);
    const top = 560;
    const bottom = 1260;
    const max = S.peakMonth.count || 1;
    months.forEach((m, i) => {
      const x = M + i * (bw + gap);
      const h = Math.max(6, (bottom - top - 90) * (m.count / max) * ease(t, 0.6 + i * (1.2 / n), 0.7));
      rect(ctx, x, bottom - h, bw, h, Math.min(bw / 2, 14), m === S.peakMonth ? C.tomato : C.ink);
    });
    const pi = months.indexOf(S.peakMonth);
    const px = M + pi * (bw + gap) + bw / 2;
    pop(ctx, t, 2.0, px, top + 42, () => {
      const str = fmt(S.peakMonth.count);
      const w = measure(ctx, str, 40) + 44;
      const x = clamp(px - w / 2, M, W - M - w);
      rect(ctx, x, top + 10, w, 64, 32, C.tomato);
      text(ctx, str, x + w / 2, top + 56, { size: 40, color: C.white, align: 'center' });
    });
    rise(ctx, t, 1.2, () => {
      text(ctx, fmtMonthYear(months[0].date), M, bottom + 64, { size: 36, weight: 700, color: C.ink, alpha: 0.7 });
      text(ctx, fmtMonthYear(months[n - 1].date), W - M, bottom + 64, { size: 36, weight: 700, color: C.ink, align: 'right', alpha: 0.7 });
    });

    const pm = S.peakMonth.date;
    rise(ctx, t, 2.3, () => paragraph(ctx, `O mês mais animado foi ${MONTHS_LONG[pm.getMonth()]} de ${pm.getFullYear()}, com ${fmt(S.peakMonth.count)} mensagens.`, M, 1450, W - 2 * M, { size: 58, color: C.ink, maxLines: 3 }));
    rise(ctx, t, 2.6, () => text(ctx, `Em média, ${fmt(S.total / n)} mensagens por mês.`, M, 1700, { size: 40, weight: 700, color: C.ink, alpha: 0.7 }));
    footer(ctx, C.ink, years(S));
  },
};

// ------------------------------------------------------------------ jeito de falar (palavras de cada um)
const jeito = {
  id: 'jeito-de-falar',
  dur: 7,
  when: (S) => S.distinctive.length >= 2,
  draw(ctx, t, S) {
    background(ctx, C.sky);
    label(ctx, 'Jeito de falar', C.ink, t);
    const titleH = paragraph(ctx, 'As palavras de cada um', M, 340, W - 2 * M, { size: 110, color: C.ink, reveal: ease(t, 0.1, 0.8) });
    let y = 340 + titleH + 30;
    const list = S.distinctive.slice(0, S.isGroup ? 3 : 2);
    const maxWords = list.length > 2 ? 4 : 6;
    const ph = 92;
    const size = 50;
    list.forEach((d, i) => {
      const nameY = y + 60;
      rise(ctx, t, 0.6 + i * 0.5, () => text(ctx, ellipsize(ctx, short(d.name), W - 2 * M, 64), M, nameY, { size: 64, color: C.ink }));
      let x = M;
      let rowY = y + 100;
      d.words.slice(0, maxWords).forEach((w, j) => {
        const word = ellipsize(ctx, w.word, W - 2 * M - 64, size);
        const pw = measure(ctx, word, size) + 64;
        if (x + pw > W - M) { x = M; rowY += ph + 22; }
        const xx = x;
        const yy = rowY;
        pop(ctx, t, 0.8 + i * 0.5 + j * 0.1, xx + pw / 2, yy + ph / 2, () => {
          card(ctx, xx, yy, pw, ph, { fill: i % 2 ? C.yellow : C.white, r: ph / 2, offset: 8, lw: 5 });
          text(ctx, word, xx + pw / 2, yy + ph / 2 + size * 0.35, { size, color: C.ink, align: 'center' });
        });
        x += pw + 20;
      });
      y = rowY + ph + 60;
    });
    const caption = S.isGroup ? 'Palavras que cada um usa bem mais que o resto do grupo.' : 'Palavras que cada um usa bem mais que o outro.';
    rise(ctx, t, 2.2, () => paragraph(ctx, caption, M, Math.min(y + 30, 1700), W - 2 * M, { size: 40, weight: 700, color: C.ink, alpha: 0.75, maxLines: 2 }));
    footer(ctx, C.ink, years(S));
  },
};

// ------------------------------------------------------------------ perguntas
const perguntas = {
  id: 'perguntas',
  dur: 6.5,
  when: (S) => S.questions >= 10 && S.people.length >= 2,
  draw(ctx, t, S) {
    background(ctx, C.peach);
    ctx.save();
    ctx.translate(840, 700);
    ctx.rotate(0.18 + Math.sin(t * 1.5) * 0.03);
    text(ctx, '?', 0, 0, { size: 900, color: C.white, align: 'center', baseline: 'middle', alpha: 0.4 * ease(t, 0.2, 0.8) });
    ctx.restore();
    label(ctx, 'Perguntas', C.ink, t);
    const titleH = paragraph(ctx, 'Quem pergunta mais?', M, 340, W - 2 * M, { size: 110, color: C.ink, reveal: ease(t, 0.1, 0.8) });

    const size = fit(ctx, fmt(S.questions), W - 2 * M, 220);
    const ny = 340 + titleH + size * 0.75;
    rise(ctx, t, 0.4, () => text(ctx, fmt(S.questions * ease(t, 0.5, 1.4, easeInOut)), M - 6, ny, { size, color: C.ink }));
    rise(ctx, t, 0.6, () => text(ctx, S.questions === 1 ? 'pergunta' : 'perguntas', M, ny + 100, { size: 90, color: C.ink, alpha: 0.85 }));

    const list = [...S.people].sort((a, b) => b.questions - a.questions).slice(0, S.isGroup ? 4 : 2);
    const max = list[0].questions || 1;
    let y = ny + 190;
    list.forEach((p, i) => {
      const yy = y + i * 150;
      rise(ctx, t, 1.0 + i * 0.15, () => {
        text(ctx, ellipsize(ctx, short(p.name), W - 2 * M - 220, 52), M, yy + 50, { size: 52, color: C.ink });
        text(ctx, fmt(p.questions), W - M, yy + 50, { size: 44, color: C.ink, align: 'right' });
        rect(ctx, M, yy + 72, W - 2 * M, 50, 25, 'rgba(17,17,17,0.12)');
        rect(ctx, M, yy + 72, Math.max(50, (W - 2 * M) * (p.questions / max) * ease(t, 1.2 + i * 0.2, 1, easeInOut)), 50, 25, i === 0 ? C.ink : C.white);
      });
    });

    const [a, b] = list;
    let caption;
    if (S.isGroup) caption = `${short(a.name)} faz ${pct(a.questions / S.questions)} das perguntas do grupo.`;
    else if (a.questions / Math.max(1, a.questions + b.questions) >= 0.58) caption = `${short(a.name)} pergunta, ${short(b.name)} responde. 😄`;
    else caption = 'Vocês perguntam quase na mesma medida.';
    rise(ctx, t, 2.2, () => paragraph(ctx, caption, M, y + list.length * 150 + 70, W - 2 * M, { size: 52, color: C.ink, maxLines: 2 }));
    footer(ctx, C.ink, years(S));
  },
};

// ------------------------------------------------------------------ bom dia e boa noite
const bomdia = {
  id: 'bom-dia-boa-noite',
  dur: 7,
  when: (S) => S.greetings.morning + S.greetings.night >= 5,
  draw(ctx, t, S) {
    ctx.fillStyle = C.yellow;
    ctx.fillRect(0, 0, W, H / 2);
    ctx.fillStyle = C.navy;
    ctx.fillRect(0, H / 2, W, H / 2);
    const rnd = seeded(11);
    for (let i = 0; i < 40; i++) {
      ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * 1.3 + i));
      circle(ctx, rnd() * W, H / 2 + rnd() * (H / 2), 1.5 + rnd() * 3, C.white);
    }
    ctx.globalAlpha = 1;
    circle(ctx, W - 200, 400, 130 * ease(t, 0.2, 1, easeBack), C.orange);
    const moon = ease(t, 1.2, 1, easeBack);
    circle(ctx, W - 200, 1250, 115 * moon, C.cream);
    circle(ctx, W - 155, 1215, 100 * moon, C.navy);
    label(ctx, 'Bom dia e boa noite', C.ink, t);

    const lead = (key) => {
      const p = [...S.people].sort((x, y) => y[key] - x[key])[0];
      return S.people.length >= 2 && p && p[key] > 0 ? p : null;
    };
    const block = (y0, n, word, key, color, delay) => {
      const size = fit(ctx, fmt(n), 600, 220);
      rise(ctx, t, delay, () => text(ctx, fmt(n * ease(t, delay, 1.2, easeInOut)), M - 6, y0, { size, color }));
      rise(ctx, t, delay + 0.2, () => text(ctx, word, M, y0 + 110, { size: 80, color }));
      const p = lead(key);
      if (p) rise(ctx, t, delay + 0.5, () => text(ctx, ellipsize(ctx, `${short(p.name)} manda mais: ${fmt(p[key])}`, W - 2 * M, 46, 700), M, y0 + 210, { size: 46, weight: 700, color }));
    };
    block(560, S.greetings.morning, '"bom dia"', 'goodMorning', C.ink, 0.3);
    block(1330, S.greetings.night, '"boa noite"', 'goodNight', C.white, 1.3);

    const owl = lead('lateNight');
    if (owl) rise(ctx, t, 2.4, () => paragraph(ctx, `🦉 ${short(owl.name)} é quem mais fica acordado de madrugada.`, M, 1680, W - 2 * M, { size: 40, weight: 700, color: C.white, alpha: 0.85, maxLines: 2 }));
    footer(ctx, C.white, years(S));
  },
};

// ------------------------------------------------------------------ recordes
const recordes = {
  id: 'recordes',
  dur: 7.5,
  when: (S) => !!(S.records.burst || S.records.longest),
  draw(ctx, t, S) {
    background(ctx, C.ink);
    label(ctx, 'Recordes', C.lime, t);
    const titleH = paragraph(ctx, 'Os recordes da conversa', M, 340, W - 2 * M, { size: 110, color: C.white, reveal: ease(t, 0.1, 0.8) });

    const { burst, gap, longest } = S.records;
    const items = [];
    if (burst) items.push([C.lime, '🏃', 'Maior rajada', `${fmt(burst.count)} mensagens seguidas`, `${short(burst.author)} mandou sem ninguém responder, em ${fmtDate(burst.date)}.`]);
    if (gap && gap.ms >= 3600e3) {
      const days = gap.ms / DAY;
      const value = days >= 2 ? `${fmt(Math.floor(days))} dias sem conversar` : `${fmt(Math.round(gap.ms / 3600e3))} horas sem conversar`;
      items.push([C.pink, '🤐', 'Maior sumiço', value, `De ${fmtDate(gap.from)} a ${fmtDate(gap.to)}.`]);
    }
    if (longest) items.push([C.yellow, '📜', 'Maior textão', `${fmt(longest.words)} palavras`, `${short(longest.author)}, em ${fmtDate(longest.date)}.`]);

    const h = 300;
    const y0 = 340 + titleH + 50;
    items.forEach(([color, emoji, name, value, sub], i) => {
      const y = y0 + i * (h + 40);
      pop(ctx, t, 0.6 + i * 0.3, W / 2, y + h / 2, () => {
        rect(ctx, M, y, W - 2 * M, h, 40, color);
        text(ctx, emoji, M + 48, y + 110, { size: 84, baseline: 'middle' });
        const x = M + 180;
        const w = W - M - 44 - x;
        text(ctx, name, x, y + 78, { size: 36, weight: 700, color: C.ink, alpha: 0.7 });
        text(ctx, value, x, y + 158, { size: fit(ctx, value, w, 68), color: C.ink });
        paragraph(ctx, sub, x, y + 218, w, { size: 34, weight: 600, color: C.ink, maxLines: 2, lineHeight: 1.2 });
      });
    });
    footer(ctx, C.white, years(S));
  },
};

const ALL = [abertura, primeira, total, linha, dia, pessoas, jeito, perguntas, horarios, bomdia, palavras, emojis, risadas, resposta, recordes, midia, resumo];

export function buildSlides(S) {
  return ALL.filter((s) => !s.when || s.when(S));
}

export function renderSlide(ctx, slide, t, S) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  slide.draw(ctx, t, S);
  ctx.restore();
  grain(ctx);
}

export { W, H };
