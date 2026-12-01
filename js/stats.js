// Transforma a lista de mensagens nos números da retrospectiva.

const DAY = 86400000;
// Mensagem depois de 6 horas de silêncio = começo de uma nova conversa ("quem puxa assunto").
const NEW_CONVERSATION = 6 * 3600 * 1000;

const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const keyToDate = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const dayNumber = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY);
};

const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
const URL = /https?:\/\/\S+|www\.\S+/gi;
const NON_ASCII = /[^\x00-\x7f]/;
const PICTOGRAPHIC = /\p{Extended_Pictographic}/u;
const NOT_EMOJI = new Set(['©', '®', '™', '‼', '⁉', '↔', '↕']);
const SKIN_TONES = /[\u{1F3FB}-\u{1F3FF}]/gu;
const segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('pt', { granularity: 'grapheme' }) : null;

// Palavras comuns demais pra entrar no ranking.
const STOPWORDS = new Set(`
a à ao aos as às o os e é em no na nos nas num numa de do da dos das dum duma um uma uns umas
que q quê não nao n sim com sem pra pro pras pros para por pelo pela pelos pelas per
eu tu ele ela nós nos vós eles elas você voce vc vcs vocês voces me te se lhe nos mim ti si
meu minha meus minhas teu tua seu sua seus suas dele dela deles delas nosso nossa
isso isto esse essa esses essas este esta estes estas aquele aquela aquilo
mas mais menos muito muita muitos muitas mt mto mtt pouco pouca tão tao tanto tanta
tem têm ter tinha tive teve tá ta tô to tava tavam estava estou está estão estao estar estive
foi fui ser sou são sao era eram será sera seria fosse sendo sido
vai vou vamo vamos vão vao ir indo fazer faz fiz fez feito faço faco
já ja ainda agora aqui ali lá la aí ai cá ca onde quando como qual quais quem porque porquê pq pois
então entao entao tbm tb também tambem só so bem até ate depois antes sempre nunca nada tudo todo toda todos todas
né ne tipo assim coisa coisas ok blz sei acho acha achei pode posso podia quer quero queria
bom boa bons boas dia hoje ontem amanhã amanha hora horas vez vezes ano anos
the and you that this for with are was have not but what all just like can your its it's i'm im dont don't
yes yeah lol omg get got will would there their they them then than too very really
null omitted omitida omitido oculta ocultada ocultado mídia midia anexado arquivo mensagem apagada editada
`.trim().split(/\s+/));

// Reconhece um "kkkk" (e as outras risadas brasileiras).
export function laughKind(token) {
  const t = token.toLowerCase();
  if (/^k{3,}$/.test(t)) return 'kkk';
  if (t.length >= 4 && /^[ka]+$/.test(t) && (t.match(/k/g) || []).length >= 3) return 'kakaka';
  if (/^(?:ha|ah){2,}h?a?$/.test(t)) return 'haha';
  if (/^(?:he|hi|hu|eh){2,}h?$/.test(t)) return 'hehe';
  if (/^(?:rs){2,}$/.test(t)) return 'rsrs';
  if (t.length >= 4 && /^(?:ks|sk)+k?s?$/.test(t)) return 'ksks';
  if (t.length >= 6 && /^[ahsu]+$/.test(t) && /hu|uh|ua/.test(t) && t.includes('a')) return 'huahua';
  if (t.length >= 6 && /^[asdfghjklç]+$/.test(t) && /[jk]/.test(t)) return 'asjasj';
  return null;
}

function bump(map, key, raw) {
  let entry = map.get(key);
  if (!entry) { entry = { count: 0, forms: new Map() }; map.set(key, entry); }
  entry.count++;
  entry.forms.set(raw, (entry.forms.get(raw) || 0) + 1);
}

// Mostra a forma colorida do emoji (❤ vira ❤️).
function emojiPresentation(e) {
  if (!e.includes('️') && [...e].length === 1 && e.codePointAt(0) < 0x1f000) return e + '️';
  return e;
}

function topEmojis(map, n) {
  return [...map.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, n)
    .map((e) => ({ emoji: emojiPresentation([...e.forms].sort((a, b) => b[1] - a[1])[0][0]), count: e.count }));
}

function countEmojis(text, ...maps) {
  let n = 0;
  const graphemes = segmenter ? Array.from(segmenter.segment(text), (s) => s.segment) : Array.from(text);
  for (const g of graphemes) {
    if (!PICTOGRAPHIC.test(g) || NOT_EMOJI.has(g.replace(/️/g, ''))) continue;
    const key = g.replace(/[︎️]/g, '').replace(SKIN_TONES, '');
    for (const map of maps) bump(map, key, g);
    n++;
  }
  return n;
}

const median = (list) => {
  if (!list.length) return null;
  const s = [...list].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

const GOOD_MORNING = /\bbo+m+\s*dia+\b/;
const GOOD_NIGHT = /\bboa+\s*noite+\b/;

// Palavras que uma pessoa usa bem mais que as outras (razão de frequências, com suavização).
function distinctiveWords(mine, all) {
  let nMine = 0;
  let nAll = 0;
  for (const c of mine.values()) nMine += c;
  for (const c of all.values()) nAll += c;
  const nOther = nAll - nMine;
  if (nMine < 80 || nOther < 80) return [];
  const vocab = all.size;
  const minCount = Math.max(4, Math.round(nMine / 4000));
  const scored = [];
  for (const [word, c] of mine) {
    if (c < minCount) continue;
    const other = (all.get(word) || 0) - c;
    const ratio = ((c + 1) / (nMine + vocab)) / ((other + 1) / (nOther + vocab));
    if (ratio < 1.8) continue;
    scored.push({ word, count: c, score: Math.log(ratio) * Math.log(1 + c) });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, 6).map(({ word, count }) => ({ word, count }));
}

const PERIODS = [
  { id: 'madrugada', from: 0, to: 5 },
  { id: 'manha', from: 6, to: 11 },
  { id: 'tarde', from: 12, to: 17 },
  { id: 'noite', from: 18, to: 23 },
];

export function computeStats(messages, { title = '' } = {}) {
  if (!messages.length) return null;
  const list = [...messages].sort((a, b) => a.date - b.date);

  const people = new Map();
  const person = (name) => {
    let p = people.get(name);
    if (!p) {
      p = { name, count: 0, texts: 0, words: 0, laughs: 0, emojis: new Map(), emojiCount: 0, starts: 0, replyTimes: [],
        audio: 0, sticker: 0, photo: 0, video: 0, media: 0, deleted: 0,
        questions: 0, goodMorning: 0, goodNight: 0, lateNight: 0, vocab: new Map() };
      people.set(name, p);
    }
    return p;
  };

  const byHour = Array(24).fill(0);
  const byWeekday = Array(7).fill(0);
  const perDay = new Map();
  const emojis = new Map();
  const words = new Map();
  const media = { audio: 0, sticker: 0, photo: 0, video: 0, media: 0, deleted: 0, edited: 0 };
  const laughs = { total: 0, kLetters: 0, longest: null, styles: {} };
  let first = null;
  let previous = null;
  let totalWords = 0;
  const perMonth = new Map();
  let burst = { count: 0, author: null, date: null };
  let run = { count: 0, author: null, date: null };
  let gapRecord = null;
  let longest = null;

  for (const m of list) {
    const p = person(m.author);
    p.count++;
    byHour[m.date.getHours()]++;
    byWeekday[m.date.getDay()]++;
    const key = dayKey(m.date);
    perDay.set(key, (perDay.get(key) || 0) + 1);
    const month = key.slice(0, 7);
    perMonth.set(month, (perMonth.get(month) || 0) + 1);
    if (m.date.getHours() < 6) p.lateNight++;

    const gap = previous ? m.date - previous.date : Infinity;
    if (gap >= NEW_CONVERSATION) p.starts++;
    else if (previous.author !== m.author) p.replyTimes.push(gap);
    if (previous && (!gapRecord || gap > gapRecord.ms)) gapRecord = { ms: gap, from: previous.date, to: m.date };

    // Maior rajada: mensagens seguidas da mesma pessoa, sem ninguém responder no meio.
    if (run.author === m.author) run.count++;
    else run = { count: 1, author: m.author, date: m.date };
    if (run.count > burst.count) burst = { ...run };
    previous = m;

    if (m.edited) media.edited++;
    if (m.type !== 'text') {
      media[m.type]++;
      p[m.type]++;
      continue;
    }
    if (!first && m.text) first = m;
    p.texts++;

    const lower = m.text.toLowerCase();
    if (m.text.includes('?')) p.questions++;
    if (GOOD_MORNING.test(lower)) p.goodMorning++;
    if (GOOD_NIGHT.test(lower)) p.goodNight++;

    const tokens = m.text.replace(URL, ' ').toLowerCase().match(WORD) || [];
    p.words += tokens.length;
    totalWords += tokens.length;
    if (!longest || tokens.length > longest.words) longest = { words: tokens.length, author: m.author, date: m.date };
    for (const token of tokens) {
      const kind = laughKind(token);
      if (kind) {
        laughs.total++;
        p.laughs++;
        laughs.styles[kind] = (laughs.styles[kind] || 0) + 1;
        if (kind === 'kkk') {
          laughs.kLetters += token.length;
          if (!laughs.longest || token.length > laughs.longest.length) laughs.longest = { length: token.length, author: m.author, date: m.date };
        }
        continue;
      }
      if (token.length < 3 || STOPWORDS.has(token) || /^\d+$/.test(token)) continue;
      words.set(token, (words.get(token) || 0) + 1);
      p.vocab.set(token, (p.vocab.get(token) || 0) + 1);
    }

    if (NON_ASCII.test(m.text)) p.emojiCount += countEmojis(m.text, emojis, p.emojis);
  }

  // Dias seguidos conversando e o maior sumiço.
  const days = [...perDay.keys()].sort();
  let streak = { days: 1, from: days[0], to: days[0] };
  let silence = { days: 0, from: null, to: null };
  let streakRun = 1;
  let runStart = days[0];
  for (let i = 1; i < days.length; i++) {
    const diff = dayNumber(days[i]) - dayNumber(days[i - 1]);
    if (diff === 1) {
      streakRun++;
      if (streakRun > streak.days) streak = { days: streakRun, from: runStart, to: days[i] };
    } else {
      streakRun = 1;
      runStart = days[i];
      if (diff - 1 > silence.days) silence = { days: diff - 1, from: days[i - 1], to: days[i] };
    }
  }

  let busiest = { key: days[0], count: 0 };
  for (const [k, count] of perDay) if (count > busiest.count) busiest = { key: k, count };

  const total = list.length;
  const start = list[0].date;
  const end = list[list.length - 1].date;
  const spanDays = dayNumber(dayKey(end)) - dayNumber(dayKey(start)) + 1;

  const totalStarts = [...people.values()].reduce((s, p) => s + p.starts, 0) || 1;
  const peopleList = [...people.values()]
    .sort((a, b) => b.count - a.count)
    .map((p) => ({
      name: p.name,
      count: p.count,
      share: p.count / total,
      words: p.words,
      laughs: p.laughs,
      emojiCount: p.emojiCount,
      topEmoji: topEmojis(p.emojis, 1)[0]?.emoji || null,
      audio: p.audio, sticker: p.sticker, photo: p.photo, video: p.video, media: p.media, deleted: p.deleted,
      starts: p.starts,
      startShare: p.starts / totalStarts,
      replies: p.replyTimes.length,
      replyMedian: median(p.replyTimes),
      replyMean: p.replyTimes.length ? p.replyTimes.reduce((s, x) => s + x, 0) / p.replyTimes.length : null,
      avgWords: p.texts ? p.words / p.texts : 0,
      questions: p.questions,
      goodMorning: p.goodMorning,
      goodNight: p.goodNight,
      lateNight: p.lateNight,
    }));

  // Mês a mês, incluindo meses sem nenhuma mensagem.
  const byMonth = [];
  for (let d = new Date(start.getFullYear(), start.getMonth(), 1); d <= end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    const k = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    byMonth.push({ date: d, count: perMonth.get(k) || 0 });
  }
  const peakMonth = byMonth.reduce((best, m) => (m.count > best.count ? m : best), byMonth[0]);

  const ranked = [...people.values()].sort((a, b) => b.count - a.count);
  const distinctive = ranked.slice(0, 4)
    .map((p) => ({ name: p.name, words: distinctiveWords(p.vocab, words) }))
    .filter((d) => d.words.length >= 3);

  const periodShares = PERIODS.map((pr) => {
    let n = 0;
    for (let h = pr.from; h <= pr.to; h++) n += byHour[h];
    return { id: pr.id, share: n / total };
  });
  const period = [...periodShares].sort((a, b) => b.share - a.share)[0].id;

  const argmax = (arr) => arr.reduce((best, v, i) => (v > arr[best] ? i : best), 0);
  const emojiTotal = [...emojis.values()].reduce((s, e) => s + e.count, 0);

  return {
    title,
    total,
    totalWords,
    start,
    end,
    spanDays,
    activeDays: perDay.size,
    perDay: total / spanDays,
    people: peopleList,
    isGroup: peopleList.length > 2,
    byHour,
    peakHour: argmax(byHour),
    period,
    periodShares,
    nightShare: periodShares[0].share,
    byWeekday,
    peakWeekday: argmax(byWeekday),
    busiestDay: { date: keyToDate(busiest.key), count: busiest.count },
    streak: { days: streak.days, from: keyToDate(streak.from), to: keyToDate(streak.to) },
    silence: silence.days ? { days: silence.days, from: keyToDate(silence.from), to: keyToDate(silence.to) } : null,
    topEmojis: topEmojis(emojis, 10),
    emojiTotal,
    topWords: [...words].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([word, count]) => ({ word, count })),
    laughs: {
      ...laughs,
      topStyle: Object.entries(laughs.styles).sort((a, b) => b[1] - a[1])[0]?.[0] || null,
    },
    media,
    first: first ? { date: first.date, author: first.author, text: first.text } : null,
    byMonth,
    peakMonth,
    distinctive,
    questions: peopleList.reduce((s, p) => s + p.questions, 0),
    greetings: {
      morning: peopleList.reduce((s, p) => s + p.goodMorning, 0),
      night: peopleList.reduce((s, p) => s + p.goodNight, 0),
    },
    records: {
      burst: burst.count >= 2 ? burst : null,
      gap: gapRecord,
      longest: longest && longest.words > 0 ? longest : null,
    },
  };
}
