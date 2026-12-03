// The model's JSON is untrusted. Path data may hold only SVG path commands and plain numbers
// (no exponents, no other text), and sizes are capped.
// Drawing space is 0..100 on both axes, x to the right, y down.
export const KINDS = ['outline', 'detail', 'shading'];
const MAX_PATHS = 60;
const MAX_D = 3000; // characters per path
const PATH_DATA = /^[MLHVCSQTAZ0-9.,\s-]+$/i;

const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

function path(p) {
  const d = text(p?.d, MAX_D + 1);
  if (!d || d.length > MAX_D || !PATH_DATA.test(d) || !/^\s*M/i.test(d) || !/\d/.test(d)) return null;
  return { kind: KINDS.includes(p.kind) ? p.kind : 'outline', d };
}

export function sanitize(raw) {
  const paths = (Array.isArray(raw?.paths) ? raw.paths : []).map(path).filter(Boolean).slice(0, MAX_PATHS);
  if (!paths.length) throw new Error('The model returned no usable paths.');
  return { name: text(raw.name, 40) || 'Untitled', note: text(raw.note, 90), paths };
}
