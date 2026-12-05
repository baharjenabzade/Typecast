// Sketches that scored well, kept by word, so the next visitor who types the word gets one at once
// and spends no AI quota; and, per object, how well each kind of reference has scored, so the
// sketch API can pick the best one. On Vercel: a Redis store from the Storage tab (Upstash), reached
// over its REST API; Vercel sets KV_REST_API_URL and KV_REST_API_TOKEN when you connect one.
// Locally: a JSON file in .cache. On Vercel without a store: memory only, so it lasts while the
// function stays warm.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const VERSION = 'v1'; // bump when the prompt changes enough that old sketches should be redrawn
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const FILE = '.cache/sketches.json';
const memory = new Map();

const tidy = (word) => word.toLowerCase().trim().replace(/\s+/g, ' ');
export const keyFor = (word) => `sketch:${VERSION}:${tidy(word)}`;
const statsKey = (name) => `refstats:v1:${tidy(name)}`;

async function redis(...command) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  if (!r.ok) throw new Error(`Redis returned ${r.status}.`);
  return (await r.json()).result;
}

const readFile = () => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : {});

// A stored value, or null. A store that is down only means starting fresh.
async function get(key) {
  try {
    if (URL_ && TOKEN) {
      const v = await redis('GET', key);
      return v ? JSON.parse(v) : null;
    }
    if (process.env.VERCEL) return memory.get(key) ?? null;
    return readFile()[key] ?? null;
  } catch (e) {
    console.warn(`store: ${e.message}`);
    return null;
  }
}

async function set(key, value) {
  try {
    if (URL_ && TOKEN) return void (await redis('SET', key, JSON.stringify(value)));
    if (process.env.VERCEL) return void memory.set(key, value);
    mkdirSync('.cache', { recursive: true });
    writeFileSync(FILE, JSON.stringify({ ...readFile(), [key]: value }));
  } catch (e) {
    console.warn(`store: ${e.message}`);
  }
}

export const load = (word) => get(keyFor(word));
export const save = (word, sketch) => set(keyFor(word), sketch);

// { handmade: { n, sum }, illustration: {...}, doodle: {...} } for an object: the judge's scores of
// first drawings made with each kind of reference.
export const loadStats = async (name) => (await get(statsKey(name))) ?? {};

// shortcut: read, add, write; two requests for one object at the same moment can lose one score,
// which only matters at real traffic (then use Redis HINCRBY).
export async function addScore(name, kind, score) {
  const stats = await loadStats(name);
  const s = stats[kind] ?? { n: 0, sum: 0 };
  stats[kind] = { n: s.n + 1, sum: s.sum + score };
  await set(statsKey(name), stats);
  return stats;
}
