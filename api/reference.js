// Real doodles of 345 everyday objects from Quick, Draw! by Google (CC BY 4.0), two per object, as
// SVG path data in the 0..100 box. Built by scripts/build-quickdraw.mjs. The sketch prompt shows
// them to Gemini, so it copies a real shape instead of guessing proportions from words.
import QUICKDRAW from './quickdraw.json' with { type: 'json' };

export const CATEGORIES = Object.keys(QUICKDRAW);

// The typed word as an object name, or as a plain English plural of one ("teapots", "benches", "cherries").
export function findCategory(word) {
  const w = word.toLowerCase().trim().replace(/\s+/g, ' ');
  return [w, w.replace(/ies$/, 'y'), w.replace(/es$/, ''), w.replace(/s$/, '')].find((t) => t in QUICKDRAW) ?? null;
}

export const drawingsFor = (name) => QUICKDRAW[name] ?? [];
