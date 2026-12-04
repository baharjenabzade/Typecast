# Typecast

Type a word on an antique typewriter. A Gemini model sketches it in pencil, stroke by stroke, on an old sheet of paper beside the machine.

## Run it

1. Get a free API key at https://aistudio.google.com/apikey.
2. Copy `.env.example` to `.env` and paste the key after `GEMINI_API_KEY=`.
3. `npm install`, then `npm run dev`, then open http://localhost:5173.

The site tries `gemini-3.5-flash` first and falls back to `gemini-3.5-flash-lite` when it is busy or out of free quota (set `GEMINI_MODEL` in `.env` to a comma-separated list, best first, to change it). If Google is blocked on your network, add your VPN's proxy to `.env`, for example `HTTPS_PROXY=http://127.0.0.1:2080`. `npm run dev` starts Vite through `scripts/dev.mjs`, so Node's fetch uses that proxy.

`npm test` checks the server-side sanitiser that cleans the model's JSON, the doodle lookup, the worked examples and the judge's PNG drawing.

## Deploy

Push to GitHub and import the repo on Vercel. Add `GEMINI_API_KEY` under Settings, Environment Variables. `api/sketch.js` runs as a serverless function, so the key never reaches the browser.

To keep good sketches between visits, add a Redis store under Storage (Upstash) and connect it to the project: Vercel then sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`, and saved words cost no AI quota. Without a store, sketches are only kept while the function stays warm. Locally they are saved in `.cache/sketches.json`.

## How it works

- `api/sketch.js` asks Gemini for JSON: a written plan of the parts, their boxes and the key points where they join, a name, a one-line note, and up to 60 SVG paths in a 0 to 100 box. Thinking is on. The rules and four hand-drawn worked examples (`src/example.js`: bell, cat, bicycle, chair) go in the system instruction.
- `api/judge.js` draws the finished paths to a PNG and has a fast vision model (`GEMINI_JUDGE_MODEL`) rate how clearly it shows the object, 0 to 10, with concrete problems. Below 7, the drawing model sees its own picture and the problems and draws once more; the better-rated drawing wins. A sketch rated 8 or more is saved by `api/store.js` and sent straight back the next time anyone types that word. Worst case per new word: 2 calls to the drawing model and 3 to the fast ones.
- `api/reference.js` looks the word up among the 345 objects of [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset) (Google, CC BY 4.0) and puts two real doodles of it in the prompt, so Gemini copies a real shape. A word that is not one of them ("poodle") is matched to the closest object ("dog") by a small fast model (`GEMINI_MATCH_MODEL`, default `gemini-3.1-flash-lite`). `npm run quickdraw` rebuilds `api/quickdraw.json`.
- `api/sanitize.js` allows only SVG path commands and plain numbers, and caps sizes, before anything reaches the page.
- `src/Sketch.jsx` measures each path with the browser and draws it onto an aged paper texture, one by one; `src/materials.js` paints old paper and the floor with seeded canvas textures.
- `src/Typewriter.jsx` loads the typewriter model from `public/typewriter`. Each key tips on its own lever when struck, with a crisp legend drawn over the model's own.

## The typewriter model

The model ("1930s-style typewriter wo branding") was supplied by the project owner as a zip. To rebuild `public/typewriter` from it, unpack the zip into `.model-src/` (and its `source/*.rar` into `.model-src/source/`), then run `python scripts/prepare-model.py` (needs Pillow). The script splits the keys into separate objects and shrinks the textures for the web.

Check the model's licence before publishing, and add its author credit here if the licence asks for one.
