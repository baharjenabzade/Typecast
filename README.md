# Typecast

Type a word on an antique typewriter. A Gemini model sketches it in pencil, stroke by stroke, on an old sheet of paper beside the machine.

## Run it

1. Get a free API key at https://aistudio.google.com/apikey.
2. Copy `.env.example` to `.env` and paste the key after `GEMINI_API_KEY=`.
3. `npm install`, then `npm run dev`, then open http://localhost:5173.

The site tries `gemini-3.5-flash` first and falls back to `gemini-3.5-flash-lite` when it is busy or out of free quota (set `GEMINI_MODEL` in `.env` to a comma-separated list, best first, to change it). If Google is blocked on your network, add your VPN's proxy to `.env`, for example `HTTPS_PROXY=http://127.0.0.1:2080`. `npm run dev` starts Vite through `scripts/dev.mjs`, so Node's fetch uses that proxy.

`npm test` checks the server-side sanitiser that cleans the model's JSON.

## Deploy

Push to GitHub and import the repo on Vercel. Add `GEMINI_API_KEY` under Settings, Environment Variables. `api/sketch.js` runs as a serverless function, so the key never reaches the browser.

## How it works

- `api/sketch.js` asks Gemini for JSON: a written plan of the parts and their positions, a name, a one-line note, and up to 60 SVG paths in a 0 to 100 box. Thinking is on, and the desk bell is shown as a worked example.
- `api/sanitize.js` allows only SVG path commands and plain numbers, and caps sizes, before anything reaches the page.
- `src/Sketch.jsx` measures each path with the browser and draws it onto an aged paper texture, one by one; `src/materials.js` paints old paper and the floor with seeded canvas textures.
- `src/Typewriter.jsx` loads the typewriter model from `public/typewriter`. Each key tips on its own lever when struck, with a crisp legend drawn over the model's own.

## The typewriter model

The model ("1930s-style typewriter wo branding") was supplied by the project owner as a zip. To rebuild `public/typewriter` from it, unpack the zip into `.model-src/` (and its `source/*.rar` into `.model-src/source/`), then run `python scripts/prepare-model.py` (needs Pillow). The script splits the keys into separate objects and shrinks the textures for the web.

Check the model's licence before publishing, and add its author credit here if the licence asks for one.
