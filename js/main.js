// Página inicial, leitura do arquivo e o player de stories.

import { parseChat, titleFromFileName } from './parser.js?v=7';
import { computeStats } from './stats.js?v=7';
import { buildSlides, renderSlide, W, H } from './slides.js?v=7';
import { isZip, chatTextFromZip, makeZip } from './zip.js?v=7';
import { sampleChat } from './sample.js?v=7';

// Mude com tools/versao.sh: o número também vai nos imports (?v=) pra o navegador não usar arquivo velho.
export const VERSION = '7';

const $ = (selector) => document.querySelector(selector);
const FINAL = 30; // instante usado pra desenhar a tela "pronta" (imagens pra baixar)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const fontsReady = Promise.all(
  [600, 700, 800].map((w) => document.fonts.load(`${w} 100px "Bricolage Grotesque"`)),
).catch(() => {});

const ERRORS = {
  vazio: 'Não encontrei mensagens nesse arquivo. Ele é mesmo uma conversa exportada do WhatsApp (.txt ou .zip)?',
  'zip-sem-conversa': 'Esse .zip não tem nenhuma conversa dentro. Exporte de novo pelo WhatsApp e escolha o arquivo que ele gerar.',
  'zip-invalido': 'Não consegui abrir esse .zip. Ele pode estar incompleto. Tente exportar de novo.',
  'zip-metodo': 'Não consegui abrir esse .zip. Tente extrair o arquivo e escolher o .txt que estiver dentro.',
  'zip-navegador': 'Seu navegador é antigo demais pra abrir .zip. Atualize o navegador ou escolha o .txt que está dentro do .zip.',
};

// ------------------------------------------------------------------ avisos
let toastTimer = 0;
function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 12000);
}

function loading(on) {
  $('#loading').hidden = !on;
}

// ------------------------------------------------------------------ leitura do arquivo
async function openFile(file) {
  if (!file) return;
  loading(true);
  try {
    await new Promise((r) => setTimeout(r, 40)); // deixa o aviso de "lendo" aparecer
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const raw = isZip(bytes) ? await chatTextFromZip(buffer) : new TextDecoder('utf-8').decode(bytes);
    await start(raw, titleFromFileName(file.name));
  } catch (error) {
    console.error(error);
    toast(errorMessage(error));
  } finally {
    loading(false);
    $('#file').value = '';
  }
}

// Pega só o começo da primeira linha com data (ex.: "26/08/2026 8:06 da manhã"),
// pra mostrar qual formato o site não entendeu. Fica só na tela da pessoa.
function dateFormatHint(raw) {
  const line = String(raw).split(/\r?\n/, 50).find((l) => /^\W{0,3}\[?\d/.test(l));
  const m = line && line.match(/^\W{0,3}(\[?\d[\d/.,\-\s:]*[^\-\]\n]{0,24}?)\s*(?:[\-–]|\])/);
  return m ? m[1].trim().slice(0, 40) : '';
}

function errorMessage(error) {
  if (ERRORS[error.message] && error.message !== 'vazio') return ERRORS[error.message];
  if (error.message === 'vazio') {
    return error.hint
      ? `Não reconheci as datas desse arquivo. As linhas começam com "${error.hint}", um formato que o site ainda não conhece (versão ${VERSION}).`
      : ERRORS.vazio;
  }
  return `Algo deu errado ao ler o arquivo (${String(error.name || error).slice(0, 40)}). Tente de novo ou use outro navegador (versão ${VERSION}).`;
}

async function start(raw, title) {
  const messages = parseChat(raw);
  if (messages.length < 2) throw Object.assign(new Error('vazio'), { hint: dateFormatHint(raw) });
  const stats = computeStats(messages, { title });
  await fontsReady;
  openStory(stats);
}

// ------------------------------------------------------------------ player de stories
const story = {
  slides: [],
  stats: null,
  index: 0,
  t: 0,
  last: 0,
  paused: false,
  raf: 0,
  files: [],
  ctx: null,
};

function openStory(stats) {
  story.stats = stats;
  story.slides = buildSlides(stats);
  story.files = [];
  story.ctx = $('#story-canvas').getContext('2d');
  $('#bars').replaceChildren(...story.slides.map(() => {
    const bar = document.createElement('span');
    bar.append(document.createElement('i'));
    return bar;
  }));
  $('#story').hidden = false;
  document.body.classList.add('story-open');
  if (history.state?.story !== true) history.pushState({ story: true }, '');
  go(0);
  setPaused(false);
  story.last = performance.now();
  cancelAnimationFrame(story.raf);
  story.raf = requestAnimationFrame(frame);
  $('#close').focus();
  prerender();
}

function closeStory() {
  if ($('#story').hidden) return;
  cancelAnimationFrame(story.raf);
  $('#story').hidden = true;
  document.body.classList.remove('story-open');
  if (history.state?.story === true) history.back();
}

function go(index) {
  story.index = Math.max(0, Math.min(story.slides.length - 1, index));
  story.t = 0;
  $('#story-canvas').setAttribute('aria-label', `Tela ${story.index + 1} de ${story.slides.length}`);
}

function setPaused(paused) {
  story.paused = paused;
  $('#paused').hidden = !paused;
}

function frame(now) {
  const dt = Math.min(0.1, (now - story.last) / 1000);
  story.last = now;
  if (!story.paused && !document.hidden) story.t += dt;
  const slide = story.slides[story.index];
  renderSlide(story.ctx, slide, reducedMotion ? FINAL : story.t, story.stats);
  [...$('#bars').children].forEach((bar, i) => {
    const p = i < story.index ? 1 : i > story.index ? 0 : Math.min(1, story.t / slide.dur);
    bar.firstChild.style.transform = `scaleX(${p})`;
  });
  if (story.t >= slide.dur && story.index < story.slides.length - 1) go(story.index + 1);
  story.raf = requestAnimationFrame(frame);
}

// Toque rápido: avança (ou volta, no terço esquerdo). Segurar: pausa.
let holdTimer = 0;
let held = false;
const frameEl = () => $('.story-frame');
function onPointerDown(event) {
  if (event.target.closest('button')) return;
  held = false;
  holdTimer = setTimeout(() => { held = true; setPaused(true); }, 220);
}
function onPointerUp(event) {
  if (event.target.closest('button')) return;
  clearTimeout(holdTimer);
  if (held) { setPaused(false); return; }
  const box = frameEl().getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  if (x < 0.3) go(story.index - 1);
  else if (story.index < story.slides.length - 1) go(story.index + 1);
}

// ------------------------------------------------------------------ baixar / compartilhar
async function slideFile(i) {
  if (story.files[i]) return story.files[i];
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  renderSlide(canvas.getContext('2d'), story.slides[i], FINAL, story.stats);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  const name = `retrospectiva-${String(i + 1).padStart(2, '0')}-${story.slides[i].id}.jpg`;
  story.files[i] = new File([blob], name, { type: 'image/jpeg' });
  return story.files[i];
}

// Prepara as imagens aos poucos, pra que "baixar" seja instantâneo
// (o iPhone só deixa abrir o menu de compartilhar logo depois do toque).
async function prerender() {
  const stats = story.stats;
  for (let i = 0; i < story.slides.length; i++) {
    await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 600 }) : setTimeout(r, 60)));
    if (story.stats !== stats) return;
    await slideFile(i);
  }
}

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

async function save(files) {
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  if (files.length === 1) {
    download(files[0], files[0].name);
    return;
  }
  const entries = await Promise.all(files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })));
  download(makeZip(entries), 'retrospectiva-do-zap.zip');
}

async function saveCurrent() {
  setPaused(true);
  try { await save([await slideFile(story.index)]); } finally { setPaused(false); }
}

async function saveAll() {
  setPaused(true);
  try {
    const files = [];
    for (let i = 0; i < story.slides.length; i++) files.push(await slideFile(i));
    await save(files);
  } finally {
    setPaused(false);
  }
}

// ------------------------------------------------------------------ prévia no celular da página inicial
async function preview() {
  const canvas = $('#preview');
  if (!canvas) return;
  const { text } = sampleChat();
  const stats = computeStats(parseChat(text), { title: 'Bia' });
  const slides = buildSlides(stats);
  await fontsReady;
  const ctx = canvas.getContext('2d');
  let visible = true;
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(canvas);
  if (reducedMotion) {
    renderSlide(ctx, slides[2], FINAL, stats);
    return;
  }
  let index = 0;
  let t = 0;
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (visible && !document.hidden && $('#story').hidden) {
      t += dt;
      if (t > slides[index].dur - 1.5) { index = (index + 1) % slides.length; t = 0; }
      renderSlide(ctx, slides[index], t, stats);
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// ------------------------------------------------------------------ ligações
$('#file').addEventListener('change', (e) => openFile(e.target.files[0]));
$('#demo').addEventListener('click', async () => {
  loading(true);
  try {
    await new Promise((r) => setTimeout(r, 40));
    await start(sampleChat().text, '');
  } finally {
    loading(false);
  }
});

let dragDepth = 0;
window.addEventListener('dragenter', (e) => { e.preventDefault(); dragDepth++; document.body.classList.add('dragging'); });
window.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove('dragging'); } });
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => {
  e.preventDefault();
  dragDepth = 0;
  document.body.classList.remove('dragging');
  openFile(e.dataTransfer?.files?.[0]);
});

const frameNode = frameEl();
frameNode.addEventListener('pointerdown', onPointerDown);
frameNode.addEventListener('pointerup', onPointerUp);
frameNode.addEventListener('pointercancel', () => { clearTimeout(holdTimer); setPaused(false); });
frameNode.addEventListener('contextmenu', (e) => e.preventDefault());
$('#close').addEventListener('click', closeStory);
$('#save-one').addEventListener('click', saveCurrent);
$('#save-all').addEventListener('click', saveAll);
window.addEventListener('popstate', () => {
  if (!$('#story').hidden) {
    cancelAnimationFrame(story.raf);
    $('#story').hidden = true;
    document.body.classList.remove('story-open');
  }
});
window.addEventListener('keydown', (e) => {
  if ($('#story').hidden) return;
  if (e.key === 'Escape') closeStory();
  else if (e.key === 'ArrowRight') { if (story.index < story.slides.length - 1) go(story.index + 1); }
  else if (e.key === 'ArrowLeft') go(story.index - 1);
  else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); setPaused(!story.paused); }
});

$('#version').textContent = VERSION;
preview();
if (new URLSearchParams(location.search).has('exemplo')) $('#demo').click();
