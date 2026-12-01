// Lê o arquivo .txt que o WhatsApp gera em "Exportar conversa".
//
// Formatos aceitos (o WhatsApp muda o formato conforme o aparelho e o idioma):
//   Android:  12/03/2024 21:15 - Ana: oi
//   iPhone:   [12/03/2024, 21:15:32] Ana: oi
//   Inglês:   3/12/24, 9:15 PM - Ana: hi      [3/12/24, 9:15:32 PM] Ana: hi
//   12 horas: 26/08/2026 6:22 da tarde - Ana: oi   ("da manhã", "da tarde", "da noite", "da madrugada")
//
// Linhas sem data são continuação da mensagem anterior (mensagens com várias linhas).

// Caracteres invisíveis que o WhatsApp espalha pelo arquivo (marcas de direção do texto etc.).
const INVISIBLE = /[​-‏‪-‮⁠-⁩﻿]/g;
// Espaços "especiais" que aparecem antes de AM/PM e dentro de datas.
const ODD_SPACES = /[   ]/g;

const DATE = String.raw`(\d{1,4})[./-](\d{1,2})[./-](\d{1,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:\s*([ap]\.?\s*m\.?|d[ae] (?:la )?(?:manhã|mañana|tarde|noite|noche|madrugada)))?`;
const IPHONE = new RegExp(String.raw`^\[${DATE}\]\s?(.*)$`, 'i');
const ANDROID = new RegExp(String.raw`^${DATE}\s+[-–]\s(.*)$`, 'i');

// "Nome: texto" — o nome não pode ter dois-pontos nem ser enorme.
const AUTHOR = /^([^:\n]{1,80}?):(?:\s|$)/;

// Se a parte do "nome" tem uma dessas palavras, é aviso do sistema ("Ana adicionou Leo: ...").
const SYSTEM_AUTHOR = /\b(adicionou|removeu|saiu|entrou|criou|mudou|alterou|added|removed|left|joined|created|changed)\b/i;

// Converte "6 da tarde" / "6 PM" pra 18h.
function to24h(hour, period) {
  if (!period) return hour;
  if (/^a|manh|mañana|madrugada/.test(period)) return hour === 12 ? 0 : hour;
  if (/^p|tarde|noite|noche/.test(period)) return hour < 12 ? hour + 12 : hour;
  return hour;
}

const EDITED = /\s*<(?:mensagem editada|esta mensagem foi editada|this message was edited|se editó este mensaje)>\s*$/i;

export function classify(text) {
  const t = text.trim().toLowerCase().replace(/\.$/, '');
  if (!t) return 'text';
  if (/^(esta mensagem foi apagada|mensagem apagada|você apagou esta mensagem|voce apagou esta mensagem|this message was deleted|you deleted this message|se eliminó este mensaje|eliminaste este mensaje)$/.test(t)) return 'deleted';
  if (/^(áudio ocultado|audio ocultado|áudio omitido|audio omitted|audio omitido)$|-audio-|^ptt-.*\.(opus|m4a)|^aud-.*\.(opus|m4a|aac|mp3)/.test(t)) return 'audio';
  if (/^(figurinha omitida|figurinha ocultada|sticker omitted|sticker omitido)$|-sticker-|^stk-.*\.webp/.test(t)) return 'sticker';
  if (/^(imagem ocultada|imagem omitida|image omitted|imagen omitida)$|-photo-|^img-.*\.(jpe?g|png|webp|heic)/.test(t)) return 'photo';
  if (/^(vídeo omitido|video omitido|vídeo ocultado|video omitted|gif omitido|gif ocultado|gif omitted)$|-video-|-gif-|^vid-.*\.(mp4|mov|3gp)/.test(t)) return 'video';
  if (/^<(mídia oculta|midia oculta|arquivo de mídia oculto|media omitted|multimedia omitido)>$|^null$|\((arquivo anexado|file attached|archivo adjunto)\)$|^<anexado:|^<attached:|^(documento omitido|document omitted|contato omitido|contact card omitted)$/.test(t)) return 'media';
  return 'text';
}

export function titleFromFileName(name = '') {
  const base = name.replace(/\.(txt|zip)$/i, '').replace(/\s*\(\d+\)$/, '').trim();
  const m = base.match(/(?:conversa do whatsapp com|conversa do whatsapp -|whatsapp chat with|whatsapp chat -|chat de whatsapp con)\s*(.+)$/i);
  return m ? m[1].replace(INVISIBLE, '').trim() : '';
}

export function parseChat(raw) {
  const lines = String(raw).normalize('NFC').split(/\r\n|\r|\n/);
  const rows = [];
  let current = null;
  let maxFirst = 0;
  let maxSecond = 0;
  let sawAmPm = false;

  for (const original of lines) {
    // Tira só as marcas do começo da linha; as do texto decidem se é aviso do sistema (iPhone).
    const line = original.replace(ODD_SPACES, ' ').replace(/^[‎‏‪-‮﻿]+/, '');
    const m = IPHONE.exec(line) || ANDROID.exec(line);
    if (m) {
      const [, a, b, c, h, mi, s, period, rest] = m;
      const p = (period || '').toLowerCase();
      current = { a: +a, b: +b, c: +c, yearFirst: a.length === 4, h: +h, mi: +mi, s: s ? +s : 0, period: p, rest };
      rows.push(current);
      if (!current.yearFirst) {
        maxFirst = Math.max(maxFirst, current.a);
        maxSecond = Math.max(maxSecond, current.b);
      }
      if (/^[ap]/.test(p)) sawAmPm = true;
    } else if (current) {
      current.rest += '\n' + line;
    }
  }

  // Dia/mês ou mês/dia? Se algum número passa de 12, ele só pode ser o dia.
  const monthFirst = maxFirst > 12 ? false : maxSecond > 12 ? true : sawAmPm;

  const messages = [];
  for (const r of rows) {
    let day, month, year;
    if (r.yearFirst) [year, month, day] = [r.a, r.b, r.c];
    else if (monthFirst) [month, day, year] = [r.a, r.b, r.c];
    else [day, month, year] = [r.a, r.b, r.c];
    if (year < 100) year += 2000;
    const date = new Date(year, month - 1, day, to24h(r.h, r.period), r.mi, r.s);
    if (Number.isNaN(date.getTime()) || month < 1 || month > 12 || day < 1 || day > 31) continue;

    const am = AUTHOR.exec(r.rest);
    if (!am) continue; // aviso do sistema sem autor ("As mensagens são protegidas...")
    const author = am[1].replace(INVISIBLE, '').trim();
    if (!author || SYSTEM_AUTHOR.test(author)) continue;

    const rawText = r.rest.slice(am[0].length);
    const marked = /^[‎‏]/.test(rawText);
    let edited = false;
    const text = rawText
      .replace(INVISIBLE, '')
      .replace(EDITED, () => { edited = true; return ''; })
      .trim();
    const type = classify(text);
    // No iPhone, avisos do sistema vêm como mensagem do próprio grupo, com uma marca invisível no começo.
    if (marked && type === 'text') continue;

    messages.push({ date, author, text: type === 'text' ? text : '', type, edited });
  }

  messages.sort((x, y) => x.date - y.date);
  return messages;
}
