// Gera uma conversa de mentira (Bia e Caio) no formato do Android, pra testar o site
// sem precisar usar uma conversa de verdade. É sempre a mesma conversa (sorteio com semente fixa).

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PHRASES = [
  'bom diaaa', 'bom dia', 'boa noite', 'boa noite, dorme bem', 'oii', 'oi sumida', 'oi sumido',
  'já acordou?', 'que sono', 'to morrendo de sono', 'já comeu?', 'que fome', 'bora pedir uma pizza?',
  'pizza de novo?', 'hoje tem filme?', 'bora ver um filme hj?', 'qual filme?', 'escolhe vc', 'esse filme é muito bom',
  'to saindo agora', 'chegou?', 'cheguei', 'to chegando', 'onde vc tá?', 'me liga quando puder', 'te ligo daqui a pouco',
  'olha isso', 'olha essa foto', 'que foto linda', 'manda a foto', 'tira foto', 'socorro', 'mds', 'não acredito',
  'mentira', 'verdade', 'simmm', 'nããão', 'aaaaa', 'eita', 'affs', 'amei', 'amei demais', 'que lindo',
  'saudade', 'saudade de vc', 'vamos na praia sábado?', 'praia!!', 'partiu', 'bora', 'vamos sim', 'pode ser',
  'hoje não dá', 'amanhã então', 'combinado', 'fechou', 'rlx', 'que calor', 'tá chovendo aí?', 'vou dormir',
  'acordei agora', 'trabalho tá puxado', 'aula chata demais', 'prova amanhã', 'passei!!!', 'parabéns!!',
  'que orgulho', 'tô ouvindo aquela música', 'manda a playlist', 'essa música é a nossa', 'cafe?', 'café agora',
  'vou fazer brigadeiro', 'guarda um pra mim', 'comprei o ingresso', 'show!!', 'foto do show ficou incrível',
  'tô no ônibus', 'o ônibus atrasou', 'chegando em casa', 'que dia', 'conta tudo', 'depois te conto',
];
// Jeito de falar de cada um (pra tela "Jeito de falar").
const SIGNATURE = {
  Bia: ['mds', 'socorro', 'amei', 'tipo assim', 'gente??', 'aaaa amei', 'mds que vergonha', 'socorro que fofo', 'tô passada', 'chocada'],
  Caio: ['mano', 'pô', 'suave', 'fechou', 'tranquilo', 'massa', 'demorou', 'mano do céu', 'pô que massa', 'suave, fechou'],
};
const EMOJIS = ['😂', '😂', '😂', '❤️', '❤️', '🥺', '😭', '😭', '🔥', '👀', '🙏', '😍', '🤡', '💀', '✨', '🥰', '😅', '🤣'];
const OPENING = [
  [0, 0, 'Bia', 'oi! aqui é a Bia, da aula de fotografia 😅'],
  [0, 2, 'Caio', 'oiii Bia! salvei teu número aqui'],
  [0, 3, 'Bia', 'kkkkk vc esqueceu a lente na sala, tá comigo'],
  [0, 3, 'Caio', 'NÃO ACREDITO kkkkkkkkk'],
  [0, 4, 'Caio', 'vc salvou minha vida 🙏'],
  [0, 6, 'Bia', 'te entrego quinta, pode ser?'],
  [0, 7, 'Caio', 'pode! te pago um café como agradecimento ☕'],
  [0, 8, 'Bia', 'combinado então 😄'],
];

export function sampleChat() {
  const rand = seeded(20250314);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const lines = [];
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = (d) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const ymd = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  let mediaId = 1;

  const begin = new Date(2025, 2, 14, 19, 42);
  lines.push(`${stamp(begin)} - As mensagens e ligações são protegidas com a criptografia de ponta a ponta. Ninguém fora desta conversa, nem mesmo o WhatsApp, pode ler ou ouvi-las.`);
  for (const [, minute, who, text] of OPENING) {
    lines.push(`${stamp(new Date(begin.getTime() + minute * 60000))} - ${who}: ${text}`);
  }

  const laugh = () => 'k'.repeat(rand() < 0.04 ? 40 + Math.floor(rand() * 60) : 4 + Math.floor(rand() * 12));

  function message(date, who) {
    const r = rand();
    const id = `${ymd(date)}-WA${String(mediaId++).padStart(4, '0')}`;
    if (r < 0.055) return `PTT-${id}.opus (arquivo anexado)`;
    if (r < 0.10) return `STK-${id}.webp (arquivo anexado)`;
    if (r < 0.135) return `IMG-${id}.jpg (arquivo anexado)`;
    if (r < 0.145) return `VID-${id}.mp4 (arquivo anexado)`;
    if (r < 0.15) return who === 'Bia' ? 'Você apagou esta mensagem' : 'Mensagem apagada';
    if (r < 0.24) return laugh();
    let text = rand() < 0.3 ? pick(SIGNATURE[who]) : pick(PHRASES);
    if (rand() < 0.004) text = Array.from({ length: 5 + Math.floor(rand() * 6) }, () => pick(PHRASES)).join(', ');
    if (rand() < 0.18) text += ' ' + laugh();
    if (rand() < 0.3) text += ' ' + pick(EMOJIS) + (rand() < 0.3 ? pick(EMOJIS) : '');
    if (rand() < 0.02) text += '\nsério';
    if (rand() < 0.012) text += ' <Mensagem editada>';
    return text;
  }

  // Horários com cara de casal que fica acordado até tarde.
  const HOURS = [7, 8, 12, 12, 13, 18, 19, 20, 21, 21, 22, 22, 22, 23, 23, 23, 0, 0, 1];
  const end = new Date(2026, 10, 28);
  const day = new Date(2025, 2, 15);
  while (day <= end) {
    const isNewYear = day.getMonth() === 11 && day.getDate() === 31;
    if (!isNewYear && rand() < 0.07) { day.setDate(day.getDate() + 1); continue; }
    const sessions = isNewYear ? 6 : 1 + Math.floor(rand() * 3);
    const starts = isNewYear
      ? [10, 13, 16, 19, 21, 23]
      : Array.from({ length: sessions }, () => pick(HOURS)).sort((a, b) => ((a + 18) % 24) - ((b + 18) % 24));
    let who = rand() < 0.55 ? 'Bia' : 'Caio';
    for (const hour of starts) {
      const t = new Date(day);
      if (hour < 5) t.setDate(t.getDate() + 1);
      t.setHours(hour, Math.floor(rand() * 60));
      const count = isNewYear ? 70 + Math.floor(rand() * 40) : 4 + Math.floor(Math.pow(rand(), 2) * 45);
      for (let i = 0; i < count; i++) {
        lines.push(`${stamp(t)} - ${who}: ${message(t, who)}`);
        const switched = rand() < (who === 'Bia' ? 0.58 : 0.72);
        if (switched) who = who === 'Bia' ? 'Caio' : 'Bia';
        t.setMinutes(t.getMinutes() + (rand() < 0.75 ? Math.floor(rand() * 3) : Math.floor(rand() * 25)));
        if (switched && who === 'Caio' && rand() < 0.25) t.setMinutes(t.getMinutes() + 5 + Math.floor(rand() * 40));
      }
    }
    day.setDate(day.getDate() + 1);
  }

  return { text: lines.join('\n'), fileName: 'Conversa do WhatsApp com Bia.txt' };
}
