// Vercel serverless function: POST { word } -> { name, note, paths }.
// The Gemini key stays here; the browser never sees it.
import { sanitize, KINDS } from './sanitize.js';
import { EXAMPLE } from '../src/example.js';

// Full Flash with thinking draws best: it plans the shape before writing coordinates.
// When a model is busy or out of free quota, the next one in the list is tried.
// Override with GEMINI_MODEL (comma-separated, best first).
const MODELS = (process.env.GEMINI_MODEL || 'gemini-3.5-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash').split(',').map((m) => m.trim());
const RETRY = new Set([429, 500, 503]);

const example = JSON.stringify({ plan: EXAMPLE.plan, name: EXAMPLE.name, note: EXAMPLE.note, paths: EXAMPLE.paths });

const PROMPT = (word) => `You draw clean pencil sketches as SVG path data, like an engineer's patent drawing.
Draw: "${word}".

Canvas: viewBox 0 0 100 100, x to the right, y down. Keep the drawing inside 10..90 and centred, and make it big: its widest side spans at least 60 units.

Steps:
1. plan: name the object's parts and give each a rough box (x and y ranges), with the proportions of the real thing. Say what each part really looks like and where it attaches (a teapot: spout on one side, a looped handle on the other, lid on top). Pick the one flat view that shows the object best: side view for most things, front view for faces, buildings and furniture, top view only for flat things. No perspective.
2. paths: draw what the plan says. Each path is SVG "d" data using only M L H V C S Q T A Z commands with absolute numbers.
   - kind "outline": the silhouette and main parts. Smooth curves use C or Q, circles and ovals use two A arcs.
   - kind "detail": inner lines that make it recognisable (wheel spokes, a handle, buttons, windows, eyes).
   - kind "shading": 3 to 10 short parallel hatch lines on the right side (light comes from the left), and a short ground shadow.
3. Use 8 to 30 paths. Few confident lines beat many fussy ones. Every part in the plan must appear. Do not mirror parts unless the real object is symmetric.

name: the object's name in 1 to 4 words. note: one dry, witty line under 80 characters about it.
If the word is not a physical thing, draw a simple object that stands for it.

Example for "bell":
${example}`;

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

  try {
    let r, data;
    for (const model of MODELS) {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ parts: [{ text: PROMPT(word) }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: SCHEMA,
            temperature: 0.4,
            thinkingConfig: { thinkingBudget: 2048 },
          },
        }),
      });
      data = await r.json().catch(() => ({ error: { message: `Gemini returned ${r.status} with a non-JSON page (often a region block: check your network or proxy).` } }));
      if (!RETRY.has(r.status)) {
        if (r.ok) console.info(`sketch: "${word}" drawn by ${model}`);
        break;
      }
    }
    if (!r.ok) return send(res, 502, { error: data?.error?.message || `Gemini returned ${r.status}.` });
    const text = data?.candidates?.[0]?.content?.parts?.find((p) => p.text && !p.thought)?.text;
    return send(res, 200, sanitize(JSON.parse(text ?? 'null')));
  } catch (e) {
    return send(res, 502, { error: e.message || 'The model call failed.' });
  }
}
