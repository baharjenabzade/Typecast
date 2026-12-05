// Vercel serverless function: POST { word } -> { name, note, paths }.
// The Gemini key stays here; the browser never sees it.
//
// A word goes through these steps:
// 1. A sketch saved for the word earlier is sent back at once.
// 2. Real Quick, Draw! doodles of the object are found, to show the model its shape.
// 3. The model plans and draws the sketch.
// 4. A fast vision model rates the drawn result. Below REDRAW_BELOW, the drawing model sees its
//    picture and the problems, and draws it once more; the better-rated drawing is kept.
// 5. A sketch rated SAVE_AT or more is saved for the next visitor.
import { sanitize, KINDS } from './sanitize.js';
import { EXAMPLES } from '../src/example.js';
import { CATEGORIES, drawingsFor, findCategory, handmadeFor, illustrationsFor } from './reference.js';
import { generate, modelList } from './gemini.js';
import { rate } from './judge.js';
import { addScore, load, loadStats, save } from './store.js';

// Full Flash with thinking draws best: it plans the shape before writing coordinates. gemini-3-flash-preview
// is next: fast (under 10 s) and better than the lite models in a December 2026 test, with its own free quota.
// Override with GEMINI_MODEL (comma-separated, best first).
const MODELS = modelList(process.env.GEMINI_MODEL || 'gemini-3.5-flash,gemini-3-flash-preview,gemini-3.5-flash-lite,gemini-3.1-flash-lite');
// A small fast model maps words that are not Quick, Draw! objects to the closest one ("poodle" to "dog").
const MATCH_MODELS = modelList(process.env.GEMINI_MATCH_MODEL || 'gemini-3.1-flash-lite,gemini-3.5-flash-lite');
const REDRAW_BELOW = 7;
const SAVE_AT = 8; // and drawn by the best model: a fallback's drawing is shown, never kept
// A redraw takes as long again as the first drawing. Past this point there is no time for one before
// the function's 60 s limit (vercel.json), and the visitor has waited long enough.
const REDRAW_BY_MS = 25_000;

const shown = ({ word, plan, name, note, paths }) => `"${word.toLowerCase()}": ${JSON.stringify({ plan, name, note, paths })}`;

// The rules and worked examples stay the same for every word, so they go in the system instruction.
const SYSTEM = `You draw clean pencil sketches as SVG path data, like an engineer's patent drawing.

Canvas: viewBox 0 0 100 100, x to the right, y down. Keep the drawing inside 10..90 and centred, and make it big: its widest side spans at least 60 units.

Steps:
1. plan: name the object's parts and give each a rough box (x and y ranges), with the proportions of the real thing. Say what each part really looks like and where it attaches (a teapot: spout on one side, a looped handle on the other, lid on top). Pick the one flat view that shows the object best: side view for most things, front view for faces, buildings and furniture, top view only for flat things. No perspective. Then list the key points: exact coordinates where parts meet or end (where the spout leaves the body, the spout tip, where each end of the handle joins, wheel centres, feet). These fix the shape before you draw.
2. paths: draw what the plan says. Each path is SVG "d" data using only M L H V C S Q T A Z commands with absolute numbers. Paths that join start or end exactly on the shared key point, so no part floats or overlaps. A line stops where it meets another part: it never runs through or behind it (a stem ends at the bottom of the flower head, it does not cross a petal) unless the real object is like that.
   - kind "outline": the silhouette and main parts. Smooth curves use C or Q, circles and ovals use two A arcs.
   - kind "detail": inner lines that make it recognisable (wheel spokes, a handle, buttons, windows, eyes).
   - kind "shading": 3 to 10 short parallel hatch lines on the right side (light comes from the left), and a short ground shadow.
3. Use 8 to 30 paths. Few confident lines beat many fussy ones. Every part in the plan must appear. Do not mirror parts unless the real object is symmetric.

name: the object's name in 1 to 4 words. note: one dry, witty line under 80 characters about it.
If the word is not a physical thing, draw a simple object that stands for it.

Worked examples, each a word and the JSON you would return for it:
${EXAMPLES.map(shown).join('\n')}`;

// The kinds of reference, in the order they are tried for an object that has no scores yet.
// "illustration": a cartoon picture from the posters, sent as an image. "handmade": the owner's own
// pen drawings, traced. "doodle": Quick, Draw! doodles. Override with SKETCH_REFERENCE (comma-separated).
const REFERENCES = modelList(process.env.SKETCH_REFERENCE || 'illustration,handmade,doodle');

const has = { illustration: illustrationsFor, handmade: handmadeFor, doodle: drawingsFor };
export const kindsFor = (name) => REFERENCES.filter((kind) => has[kind]?.(name).length);

// The kind to use for an object, from the judge's past scores of first drawings made with each:
// a kind not tried yet is tried first, so every one gets a score; after that, the best average wins.
export function pickKind(name, stats) {
  const kinds = kindsFor(name);
  const mean = (k) => stats[k].sum / stats[k].n;
  return kinds.find((k) => !stats[k]?.n) ?? kinds.sort((a, b) => mean(b) - mean(a))[0] ?? 'none';
}

// One kind of reference for an object, as message parts after the "Draw" line.
export function reference(word, name, kind) {
  const who = name === findCategory(word) ? 'this' : `a ${name}, the closest known object,`;
  if (kind === 'handmade' && handmadeFor(name).length) {
    return { kind, parts: [{ text: `

Reference: an illustrator drew ${who} in the style this site wants:
${handmadeFor(name).map((d) => `- ${d}`).join('\n')}
Each is scaled to fill 15..85 and was traced from a scan, so its lines are jagged and broken. Follow its shape, proportions, parts and level of detail closely, and draw it with smooth, joined, confident lines. Where there are several, pick one or combine them; do not draw more than one.` }] };
  }
  if (kind === 'illustration' && illustrationsFor(name).length) {
    return { kind, parts: [
      { text: `

Reference: the picture below shows ${who} as a simple cartoon. Take its shape, proportions and parts, and draw them as a clean line sketch in the style of the examples: outlines and details only, no colour or fills, hatching for shade.` },
      { inlineData: { mimeType: 'image/png', data: illustrationsFor(name)[0] } },
    ] };
  }
  if (kind === 'doodle' && drawingsFor(name).length) {
    return { kind, parts: [{ text: `

Reference: people asked to draw ${who} drew it like this:
${drawingsFor(name).map((d) => `- ${d}`).join('\n')}
These are quick doodles, each scaled to fill 15..85. Take the overall shape, the proportions and the parts they show from them, not their exact positions or size, then draw your own clean version. Do not copy their wobble.` }] };
  }
  return { kind: 'none', parts: [] };
}

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    plan: { type: 'STRING' },
    name: { type: 'STRING' },
    note: { type: 'STRING' },
    paths: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          kind: { type: 'STRING', enum: KINDS },
          d: { type: 'STRING' },
        },
        required: ['kind', 'd'],
      },
    },
  },
  required: ['plan', 'name', 'note', 'paths'],
  propertyOrdering: ['plan', 'name', 'note', 'paths'], // plan is written first, so the drawing follows it
};

export async function draw(contents, key) {
  const { text, model } = await generate(
    MODELS,
    {
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents,
      generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0.4, thinkingConfig: { thinkingBudget: 2048 } },
    },
    key,
  );
  return { text, model, sketch: sanitize(JSON.parse(text)) };
}

const FIX = ({ score, guess, problems }) =>
  `This is how your drawing came out. A reviewer who saw only the picture took it for: ${guess || 'unclear'}, and rated it ${score}/10.
Fix these problems and return the whole drawing again, in the same JSON:
${problems.map((p) => `- ${p}`).join('\n') || '- Make the object clearer and easier to recognise.'}`;

// The closest Quick, Draw! object to a word, or null. Any failure just means no reference.
async function closestCategory(word, key) {
  try {
    const { text } = await generate(
      MATCH_MODELS,
      {
        // The list goes in the text: as a schema enum, 345 values is more than the API will serve.
        contents: [{ parts: [{ text: `Objects: ${CATEGORIES.join(', ')}.\n\nWhich object above is "${word}", or looks most like it when drawn? Reply with the object's name exactly as listed, or "none" if nothing is close in shape.` }] }],
        generationConfig: { maxOutputTokens: 20, temperature: 0, thinkingConfig: { thinkingBudget: 0 } },
      },
      key,
    );
    const name = text.trim().toLowerCase().replace(/[."']/g, '');
    return CATEGORIES.includes(name) ? name : null;
  } catch {
    return null;
  }
}

async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  let data = '';
  for await (const chunk of req) data += chunk;
  return JSON.parse(data || '{}');
}

const send = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return send(res, 500, { error: 'GEMINI_API_KEY is not set. Add it to .env.' });

  let word;
  try {
    word = String((await readBody(req)).word ?? '').replace(/[^\p{L}\p{N} '-]/gu, '').trim().slice(0, 24);
  } catch {
    return send(res, 400, { error: 'Body must be JSON.' });
  }
  if (!word) return send(res, 400, { error: 'Type a word first.' });

  const saved = await load(word);
  if (saved) {
    console.info(`sketch: "${word}" from the store`);
    return send(res, 200, saved);
  }

  const start = Date.now();
  try {
    const name = findCategory(word) ?? (await closestCategory(word, key));
    const ref = name ? reference(word, name, pickKind(name, await loadStats(name))) : { kind: 'none', parts: [] };
    const ask = [{ role: 'user', parts: [{ text: `Draw: "${word}".` }, ...ref.parts] }];
    const first = await draw(ask, key);
    // Judged against what was drawn ("Soaring bird" for "freedom"), not the typed word.
    let best = { ...first, ...(await rate(first.sketch.name, first.sketch.paths, key)) };
    // The first drawing's score is what the reference earned; only the best model's, so a fallback
    // model's weaker drawing does not count against it.
    if (best.score !== null && ref.kind !== 'none' && first.model === MODELS[0]) await addScore(name, ref.kind, best.score);
    let log = `${first.model} ${best.score ?? '?'}/10 in ${Math.round((Date.now() - start) / 1000)} s`;

    if (best.score !== null && best.score < REDRAW_BELOW && Date.now() - start < REDRAW_BY_MS) {
      try {
        const fix = [...ask, { role: 'model', parts: [{ text: first.text }] }, { role: 'user', parts: [{ inlineData: { mimeType: 'image/png', data: best.png } }, { text: FIX(best) }] }];
        const second = await draw(fix, key);
        const rated = { ...second, ...(await rate(second.sketch.name, second.sketch.paths, key)) };
        log += `, redrawn ${rated.score ?? '?'}/10`;
        if (rated.score !== null && rated.score > best.score) best = rated;
      } catch (e) {
        log += `, redraw failed (${e.message})`; // the first drawing still stands
      }
    }

    if (best.score >= SAVE_AT && best.model === MODELS[0]) await save(word, best.sketch);
    console.info(`sketch: "${word}" reference: ${name ?? 'none'} (${ref.kind}); ${log}; total ${Math.round((Date.now() - start) / 1000)} s`);
    return send(res, 200, best.sketch);
  } catch (e) {
    return send(res, 502, { error: e.message || 'The model call failed.' });
  }
}
