import test from 'node:test';
import assert from 'node:assert/strict';
import { computeStats, laughKind } from '../js/stats.js';
import { parseChat } from '../js/parser.js';
import { sampleChat } from '../js/sample.js';

const msg = (iso, author, text, type = 'text') => ({ date: new Date(iso), author, text, type, edited: false });

test('reconhece risadas', () => {
  for (const t of ['kkkk', 'KKKKKKK', 'hahaha', 'rsrs', 'ksksks', 'asjasjsj', 'huahuahua', 'kakakaka']) assert.ok(laughKind(t), t);
  for (const t of ['salada', 'falhas', 'kk', 'casa', 'haja', 'rs']) assert.equal(laughKind(t), null, t);
});

test('conta mensagens, risadas, emojis e sequência de dias', () => {
  const s = computeStats([
    msg('2024-01-01T10:00:00', 'Ana', 'bom dia ❤️ kkkkkkkk'),
    msg('2024-01-01T10:02:00', 'Leo', 'kkkk bom dia ❤ 😂'),
    msg('2024-01-02T22:00:00', 'Ana', 'pizza hoje? 😂😂'),
    msg('2024-01-03T23:30:00', 'Leo', 'pizza sim'),
    msg('2024-01-10T01:00:00', 'Ana', '', 'audio'),
  ]);
  assert.equal(s.total, 5);
  assert.equal(s.people[0].name, 'Ana');
  assert.equal(s.laughs.total, 2);
  assert.equal(s.laughs.longest.length, 8);
  assert.equal(s.laughs.kLetters, 12);
  assert.equal(s.topEmojis[0].emoji, '😂');
  assert.equal(s.topEmojis[0].count, 3);
  assert.equal(s.topEmojis[1].emoji, '❤️');
  assert.equal(s.topEmojis[1].count, 2);
  assert.equal(s.topWords[0].word, 'pizza');
  assert.equal(s.streak.days, 3);
  assert.equal(s.silence.days, 6);
  assert.equal(s.spanDays, 10);
  assert.equal(s.media.audio, 1);
  assert.equal(s.busiestDay.count, 2);
  assert.equal(s.people.find((p) => p.name === 'Leo').replyMedian, 2 * 60000);
  assert.equal(s.first.text, 'bom dia ❤️ kkkkkkkk');
});

test('conversa de exemplo gera uma retrospectiva completa', () => {
  const { text } = sampleChat();
  const messages = parseChat(text);
  const s = computeStats(messages);
  assert.ok(s.total > 5000, `total ${s.total}`);
  assert.deepEqual(s.people.map((p) => p.name).sort(), ['Bia', 'Caio']);
  assert.equal(s.first.author, 'Bia');
  assert.ok(s.laughs.total > 500);
  assert.ok(s.media.audio > 100 && s.media.sticker > 100 && s.media.photo > 50);
  assert.equal(s.busiestDay.date.getMonth(), 11);
  assert.equal(s.period, 'noite');
  assert.ok(s.topEmojis.length >= 5);
});

test('recordes, bom dia, perguntas e mês a mês', () => {
  const s = computeStats([
    msg('2024-01-01T08:00:00', 'Ana', 'bom diaaa ☀️'),
    msg('2024-01-01T08:01:00', 'Ana', 'acordou?'),
    msg('2024-01-01T08:02:00', 'Ana', 'oi??'),
    msg('2024-01-01T09:00:00', 'Leo', 'Bom dia! dormi demais, foi mal mesmo'),
    msg('2024-01-01T23:50:00', 'Leo', 'boa noite'),
    msg('2024-01-02T02:00:00', 'Ana', 'boa noitee'),
    msg('2024-03-10T10:00:00', 'Leo', 'voltei'),
  ]);
  assert.equal(s.greetings.morning, 2);
  assert.equal(s.greetings.night, 2);
  assert.equal(s.questions, 2);
  assert.equal(s.people.find((p) => p.name === 'Ana').questions, 2);
  assert.equal(s.people.find((p) => p.name === 'Ana').lateNight, 1);
  assert.equal(s.records.burst.count, 3);
  assert.equal(s.records.burst.author, 'Ana');
  assert.equal(s.records.longest.author, 'Leo');
  assert.equal(s.records.gap.to.getMonth(), 2);
  assert.deepEqual(s.byMonth.map((m) => m.count), [6, 0, 1]);
  assert.equal(s.peakMonth.date.getMonth(), 0);
});

test('palavras de cada um e recordes na conversa de exemplo', () => {
  const s = computeStats(parseChat(sampleChat().text));
  assert.deepEqual(s.distinctive.map((d) => d.name).sort(), ['Bia', 'Caio']);
  assert.ok(s.distinctive[0].words.length >= 3);
  assert.ok(s.byMonth.length >= 20);
  assert.ok(s.records.burst.count >= 2);
});
