// Rates a finished sketch the way a visitor would see it: the paths are drawn to a PNG and a fast
// vision model says how clearly it shows the object, and what to fix. A low score earns one redraw.
import { Resvg } from '@resvg/resvg-js';
import { generate, modelList } from './gemini.js';

const JUDGE_MODELS = modelList(process.env.GEMINI_JUDGE_MODEL || 'gemini-3.1-flash-lite,gemini-3.5-flash-lite');
const WIDTH = { outline: 1.15, detail: 0.8, shading: 0.5 }; // as src/Sketch.jsx draws them, in 0..100 units

export function toPng(paths) {
  const lines = paths.map((p) => `<path d="${p.d}" stroke-width="${WIDTH[p.kind] ?? 1}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#f3ecdc"/><g fill="none" stroke="#333" stroke-linecap="round" stroke-linejoin="round">${lines}</g></svg>`;
  return new Resvg(svg, { fitTo: { mode: 'width', value: 512 } }).render().asPng().toString('base64');
}

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    guess: { type: 'STRING' },
    score: { type: 'NUMBER' },
    problems: { type: 'ARRAY', items: { type: 'STRING' } },
  },
  required: ['guess', 'score', 'problems'],
  propertyOrdering: ['guess', 'score', 'problems'],
};

// The judge's role, so its marks follow one viewpoint: can a visitor tell at a glance what it is?
const ROLE = `You are a professional illustrator and art director with 20 years of experience in clear, readable line drawings for books and signs. You review pencil sketches for a website where a visitor types a word and sees a sketch of it. Your one question: would a visitor who was not told the word name the object within two seconds? You judge readability first: a clear silhouette, the parts that make the object recognisable, correct proportions and clean, joined lines. Style and charm come second. You are honest and hard to please.`;

const ASK = (name) => `This pencil sketch is meant to show: ${name}.
guess: first say what object the picture shows, judging only from the picture.
score: 0 to 10, how clearly and correctly it shows ${name}. Most sketches deserve 5 to 7. Take marks off for each of these: a main part missing; the wrong number of parts (petals, legs, wheels, windows); parts that overlap or cross where the real thing has them apart; parts that float instead of joining; proportions unlike the real thing; stray or tangled lines; a silhouette that does not read at a glance. 9 or 10 only when none of these apply and anyone would name it at once. 5: recognisable with effort. 0: it looks like something else, or like nothing.
problems: up to 4 concrete fixes, most important first. Name the part and say what to change, with positions in the drawing's 0..100 box (x to the right, y down). Leave it empty for a 9 or 10.`;

// { score, problems, png }, or { score: null } when the rating could not be done: the sketch is still shown.
export async function rate(name, paths, key) {
  try {
    const png = toPng(paths);
    const { text } = await generate(
      JUDGE_MODELS,
      {
        systemInstruction: { parts: [{ text: ROLE }] },
        contents: [{ parts: [{ inlineData: { mimeType: 'image/png', data: png } }, { text: ASK(name) }] }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0, thinkingConfig: { thinkingBudget: 512 } },
      },
      key,
    );
    const out = JSON.parse(text);
    const score = Math.min(10, Math.max(0, Number(out.score)));
    if (!Number.isFinite(score)) return { score: null };
    const problems = (Array.isArray(out.problems) ? out.problems : []).map((p) => String(p).slice(0, 200)).slice(0, 4);
    return { score, problems, guess: String(out.guess ?? '').slice(0, 80), png };
  } catch (e) {
    console.warn(`judge: ${e.message}`);
    return { score: null };
  }
}
