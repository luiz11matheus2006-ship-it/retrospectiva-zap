import test from 'node:test';
import assert from 'node:assert/strict';
import { parseChat, classify, titleFromFileName } from '../js/parser.js';

test('Android em português', () => {
  const msgs = parseChat([
    '12/03/2024 21:15 - As mensagens e ligações são protegidas com a criptografia de ponta a ponta.',
    '12/03/2024 21:15 - Ana: oi',
    '12/03/2024 21:16 - Leo: oii',
    'tudo bem?',
    '13/03/2024 08:00 - Ana: <Mídia oculta>',
    '13/03/2024 08:01 - Leo: Mensagem apagada',
    '13/03/2024 08:02 - Ana: bom dia <Mensagem editada>',
    '13/03/2024 08:03 - Ana adicionou Leo',
  ].join('\n'));
  assert.equal(msgs.length, 5);
  assert.deepEqual(msgs.map((m) => m.author), ['Ana', 'Leo', 'Ana', 'Leo', 'Ana']);
  assert.equal(msgs[1].text, 'oii\ntudo bem?');
  assert.equal(msgs[2].type, 'media');
  assert.equal(msgs[3].type, 'deleted');
  assert.equal(msgs[4].text, 'bom dia');
  assert.equal(msgs[4].edited, true);
  assert.equal(msgs[0].date.getDate(), 12);
  assert.equal(msgs[0].date.getMonth(), 2);
  assert.equal(msgs[0].date.getHours(), 21);
});

test('iPhone em português (com marcas invisíveis)', () => {
  const msgs = parseChat([
    '[14/03/2025, 19:42:10] Bia: ‎As mensagens e as chamadas são protegidas com a criptografia de ponta a ponta.',
    '‎[14/03/2025, 19:43:01] Bia: ‎imagem ocultada',
    '[14/03/2025, 19:44:00] Caio: kkkkk',
    '[14/03/2025, 19:45:00] Caio: ‎áudio ocultado',
    '[14/03/2025, 19:46:00] Bia: ‎Esta mensagem foi apagada.',
    '[14/03/2025, 19:47:00] ‪+55 11 99999‑9999‬: ‎<anexado: 00000012-STICKER-2025-03-14-19-47-00.webp>',
  ].join('\r\n'));
  assert.deepEqual(msgs.map((m) => m.type), ['photo', 'text', 'audio', 'deleted', 'sticker']);
  assert.equal(msgs[1].date.getSeconds(), 0);
  assert.equal(msgs[4].author, '+55 11 99999‑9999');
});

test('formato americano com AM/PM', () => {
  const msgs = parseChat([
    '3/14/25, 7:42 PM - Bia: hi',
    '3/15/25, 12:05 AM - Caio: late',
    '[3/15/25, 9:01:00 AM] Bia: morning',
  ].join('\n'));
  assert.equal(msgs.length, 3);
  assert.equal(msgs[0].date.getHours(), 19);
  assert.equal(msgs[0].date.getDate(), 14);
  assert.equal(msgs[0].date.getMonth(), 2);
  assert.equal(msgs[1].date.getHours(), 0);
  assert.equal(msgs[2].date.getHours(), 9);
});

test('na dúvida entre dia/mês, usa dia/mês', () => {
  const msgs = parseChat('05/04/2024 10:00 - Ana: oi');
  assert.equal(msgs[0].date.getDate(), 5);
  assert.equal(msgs[0].date.getMonth(), 3);
});

test('ano com dois dígitos', () => {
  const msgs = parseChat('20/01/24 10:00 - Ana: oi');
  assert.equal(msgs[0].date.getFullYear(), 2024);
});

test('reconhece cada tipo de mídia', () => {
  assert.equal(classify('PTT-20240312-WA0002.opus (arquivo anexado)'), 'audio');
  assert.equal(classify('STK-20240312-WA0003.webp (arquivo anexado)'), 'sticker');
  assert.equal(classify('IMG-20240312-WA0001.jpg (arquivo anexado)'), 'photo');
  assert.equal(classify('VID-20240312-WA0004.mp4 (arquivo anexado)'), 'video');
  assert.equal(classify('figurinha omitida'), 'sticker');
  assert.equal(classify('GIF omitido'), 'video');
  assert.equal(classify('<Media omitted>'), 'media');
  assert.equal(classify('Você apagou esta mensagem'), 'deleted');
  assert.equal(classify('vou mandar áudio'), 'text');
});

test('nome da conversa a partir do arquivo', () => {
  assert.equal(titleFromFileName('Conversa do WhatsApp com Família 🏠.txt'), 'Família 🏠');
  assert.equal(titleFromFileName('WhatsApp Chat - Bia (1).zip'), 'Bia');
  assert.equal(titleFromFileName('_chat.txt'), '');
});

test('Android em português com 12 horas ("da manhã", "da tarde"...)', () => {
  const msgs = parseChat([
    '26/08/2026 8:06 da manhã - As mensagens e ligações são protegidas com a criptografia de ponta a ponta.',
    '26/08/2026 12:30 da madrugada - Ana ❣️❣️: ainda acordado?',
    '26/08/2026 2:10 da madrugada - Leo: sim kkkk',
    '26/08/2026 8:06 da manhã - Ana ❣️❣️: bom dia',
    '26/08/2026 12:15 da tarde - Leo: almoçou?',
    '26/08/2026 6:22 da tarde - Ana ❣️❣️: saindo',
    '26/08/2026 11:40 da noite - Leo: boa noite',
  ].join('\n'));
  assert.equal(msgs.length, 6);
  assert.deepEqual(msgs.map((m) => m.date.getHours()), [0, 2, 8, 12, 18, 23]);
  assert.equal(msgs[0].author, 'Ana ❣️❣️');
  assert.equal(msgs[0].date.getDate(), 26);
  assert.equal(msgs[0].date.getMonth(), 7);
});

test('espanhol com "p. m." e "de la tarde"', () => {
  const msgs = parseChat([
    '14/3/25, 7:42 p. m. - Bia: hola',
    '15/3/25, 6:05 de la tarde - Caio: qué tal',
  ].join('\n'));
  assert.deepEqual(msgs.map((m) => m.date.getHours()), [19, 18]);
});
