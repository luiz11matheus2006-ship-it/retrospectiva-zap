import { parseChat } from '../js/parser.js?v=3';
import { computeStats } from '../js/stats.js?v=3';
import { buildSlides, renderSlide } from '../js/slides.js?v=3';
import { sampleChat } from '../js/sample.js?v=3';

const params = new URLSearchParams(location.search);
const index = Number(params.get('tela') || 1) - 1;
const t = Number(params.get('t') || 30);

await Promise.all([600, 700, 800].map((w) => document.fonts.load(`${w} 100px "Bricolage Grotesque"`)));
const stats = computeStats(parseChat(sampleChat().text));
const slides = buildSlides(stats);
renderSlide(document.getElementById('c').getContext('2d'), slides[index], t, stats);
document.title = `${index + 1}/${slides.length} ${slides[index].id}`;
document.body.dataset.pronto = '1';
