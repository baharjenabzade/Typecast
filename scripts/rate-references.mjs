// Rates each kind of reference on every object that has all three (poster picture, pen drawing,
// Quick, Draw! doodles): one first drawing with each, scored by the judge, no redraw. Scores from the
// best model go into the store, where the sketch API reads them to pick each object's reference.
// Pairs that already have a score are skipped, so a run cut short by the daily quota can be resumed.
// Writes each drawing to .cache/rated/<object>-<kind>.png. Run: npm run rate
// Or rate only some objects, with whatever kinds they have: npm run rate -- pizza shark
import { mkdirSync, writeFileSync } from 'node:fs';
import { draw, kindsFor, reference } from '../api/sketch.js';
import { rate } from '../api/judge.js';
import { CATEGORIES } from '../api/reference.js';
import { addScore, loadStats } from '../api/store.js';
import { modelList } from '../api/gemini.js';

const key = process.env.GEMINI_API_KEY;
if (!key) throw new Error('GEMINI_API_KEY is not set. Add it to .env.');
const BEST = modelList(process.env.GEMINI_MODEL || 'gemini-3.5-flash')[0];
const PAUSE = 6000; // the free tier allows a few requests a minute
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

mkdirSync('.cache/rated', { recursive: true });
const asked = process.argv.slice(2);
const objects = asked.length ? asked.filter((name) => kindsFor(name).length) : CATEGORIES.filter((name) => kindsFor(name).length === 3);
console.log(`objects to rate: ${objects.join(', ')}`);
for (const name of objects) {
  for (const kind of kindsFor(name)) {
    if ((await loadStats(name))[kind]?.n) continue;
    try {
      const first = await draw([{ role: 'user', parts: [{ text: `Draw: "${name}".` }, ...reference(name, name, kind).parts] }], key);
      const { score, guess, problems, png } = await rate(first.sketch.name, first.sketch.paths, key);
      if (png) writeFileSync(`.cache/rated/${name}-${kind}.png`, Buffer.from(png, 'base64'));
      const counted = score !== null && first.model === BEST;
      if (counted) await addScore(name, kind, score);
      console.log(`${name} ${kind}: ${score ?? '?'}/10 by ${first.model}${counted ? '' : ' (not counted)'}; seen as "${guess}"; ${problems?.[0] ?? ''}`);
    } catch (e) {
      console.log(`${name} ${kind}: failed (${e.message.slice(0, 120)})`);
    }
    await wait(PAUSE);
  }
}
