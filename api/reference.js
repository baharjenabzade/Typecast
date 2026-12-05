// Real doodles of 345 everyday objects from Quick, Draw! by Google (CC BY 4.0), two per object, as
// SVG path data in the 0..100 box. Built by scripts/build-quickdraw.mjs. The sketch prompt shows
// them to Gemini, so it copies a real shape instead of guessing proportions from words.
// The project owner's own pen drawings (api/handmade.json, built by scripts/build-handmade.mjs) are
// in the site's style; api/illustrations.json holds cartoon pictures cropped from the posters in
// references/ (scripts/build-illustrations.mjs), sent to the model as images.
import QUICKDRAW from './quickdraw.json' with { type: 'json' };
import HANDMADE from './handmade.json' with { type: 'json' };
import ILLUSTRATIONS from './illustrations.json' with { type: 'json' };

export const CATEGORIES = [...new Set([...Object.keys(QUICKDRAW), ...Object.keys(HANDMADE), ...Object.keys(ILLUSTRATIONS)])];

// The typed word as an object name, or as a plain English plural of one ("teapots", "benches", "cherries").
export function findCategory(word) {
  const w = word.toLowerCase().trim().replace(/\s+/g, ' ');
  return [w, w.replace(/ies$/, 'y'), w.replace(/es$/, ''), w.replace(/s$/, '')].find((t) => CATEGORIES.includes(t)) ?? null;
}

export const drawingsFor = (name) => QUICKDRAW[name] ?? [];
export const handmadeFor = (name) => HANDMADE[name] ?? [];
export const illustrationsFor = (name) => ILLUSTRATIONS[name] ?? [];
