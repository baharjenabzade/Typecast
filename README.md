# Typecast

Type a word on an antique typewriter. A Gemini model sketches it in pencil, stroke by stroke, on an old sheet of paper beside the machine.

![Typing "lighthouse" on the typewriter; a pencil lighthouse appears on the sheet beside it](docs/demo.gif)

If you like it, a ⭐ on the repo helps others find it.

## Run it

You need Node.js 24 or newer and a free Gemini API key. Each copy uses its own key and its own free quota.

1. Get a free API key at https://aistudio.google.com/apikey.
2. Clone and install:

   ```sh
   git clone https://github.com/baharjenabzade/3D-Printer.git typecast
   cd typecast
   npm install
   ```

3. Copy `.env.example` to `.env` and paste the key after `GEMINI_API_KEY=`. `.env` is ignored by git: never commit it.
4. `npm run dev`, then open http://localhost:5173 and type a word.

The site tries `gemini-3.5-flash` first and falls back to `gemini-3-flash-preview`, then the lite models, when it is busy or out of free quota (each model has its own free quota; set `GEMINI_MODEL` in `.env` to a comma-separated list, best first, to change it). If Google is blocked on your network, add your VPN's proxy to `.env`, for example `HTTPS_PROXY=http://127.0.0.1:2080`. `npm run dev` starts Vite through `scripts/dev.mjs`, so Node's fetch uses that proxy.

`npm test` checks the server-side sanitiser that cleans the model's JSON, the doodle lookup, the worked examples and the judge's PNG drawing.

## Deploy

Push to GitHub and import the repo on Vercel. Add `GEMINI_API_KEY` under Settings, Environment Variables. `api/sketch.js` runs as a serverless function, so the key never reaches the browser.

To keep good sketches between visits, add a Redis store under Storage (Upstash) and connect it to the project: Vercel then sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`, and saved words cost no AI quota. Without a store, sketches are only kept while the function stays warm. Locally they are saved in `.cache/sketches.json`.

## How it works

- `api/sketch.js` asks Gemini for JSON: a written plan of the parts, their boxes and the key points where they join, a name, a one-line note, and up to 60 SVG paths in a 0 to 100 box. Thinking is on. The rules and four hand-drawn worked examples (`src/example.js`: bell, cat, bicycle, chair) go in the system instruction.
- `api/judge.js` draws the finished paths to a PNG and has a fast vision model (`GEMINI_JUDGE_MODEL`) rate how clearly it shows the object, 0 to 10, with concrete problems. It plays a professional illustrator and art director whose one question is whether a visitor would name the object within two seconds. Below 7, the drawing model sees its own picture and the problems and draws once more; the better-rated drawing wins. A sketch rated 8 or more is saved by `api/store.js` and sent straight back the next time anyone types that word. Worst case per new word: 2 calls to the drawing model and 3 to the fast ones.
- `api/reference.js` looks the word up among the 345 objects of [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset) (Google, CC BY 4.0) and puts two real doodles of it in the prompt, so Gemini copies a real shape. A word that is not one of them ("poodle") is matched to the closest object ("dog") by a small fast model (`GEMINI_MATCH_MODEL`, default `gemini-3.1-flash-lite`). `npm run quickdraw` rebuilds `api/quickdraw.json`.
- Two more kinds of reference come first when the object has one. Cartoon pictures cropped from the five posters in `references/` (144 objects) are sent to Gemini as an image (`npm run illustrations` rebuilds `api/illustrations.json`). The owner’s own pen drawings, scanned to `references/handmade-sheet.jpg`, are traced to paths (`npm run handmade` rebuilds `api/handmade.json`). In a four-word test the posters scored 7.25/10 on average and the pen drawings 6.5, so they are tried first (`SKETCH_REFERENCE` sets the order). The order is only a start: the judge's score of each first drawing is kept per object and per kind of reference (`refstats:v1:<object>` in the store). An object tries each kind it has once, then keeps the one with the best average score. `npm run rate` scores all three kinds on the objects that have them all, to seed this; it skips pairs already scored, so it can be resumed after the daily quota. `npm run rate -- pizza shark` rates only the objects named, with whatever kinds they have.
- `api/sanitize.js` allows only SVG path commands and plain numbers, and caps sizes, before anything reaches the page.
- `src/Sketch.jsx` measures each path with the browser and draws it onto an aged paper texture, one by one; `src/materials.js` paints old paper and the floor with seeded canvas textures.
- `src/Typewriter.jsx` loads the typewriter model from `public/typewriter`. Each key tips on its own lever when struck, with a crisp legend drawn over the model's own.

## The typewriter model

The model is "1930s Style Typewriter (w/o branding)" by Kuba "Volant" Wójcik (Sketchfab, CC BY 4.0). To rebuild `public/typewriter` from it, unpack the zip into `.model-src/` (and its `source/*.rar` into `.model-src/source/`), then run `python scripts/prepare-model.py` (needs Pillow). The script splits the keys into separate objects and shrinks the textures for the web.

## Desk props

- `public/models/paper.glb`: "Wrinkled Piece Of Paper" by carrot_Stinky (Sketchfab, CC BY 4.0), converted from STL with flat UVs. `src/paper.js` fits it under both sheets; the aged look (stains, burnt torn edge) is drawn in `src/materials.js`.
- `public/models/books.glb`: two stacks from "Antique Book Set" by FrodoUndead (Sketchfab, CC BY 4.0), exported from the .blend with 1024 px textures.
- `public/models/ink.glb`: "Ink Bottle with Quill" by Matthew Collings (Sketchfab, CC BY 4.0), textures shrunk from 4096 to 1024 px (35 MB to 1.5 MB).
- `public/models/floor.glb`: "Wooden Floor" by Blaine Frazier (Sketchfab, CC BY 4.0), a 6 m square of boards lying in its XY plane, turned face up in code, textures shrunk to a 4096 px colour atlas and a 2048 px normal map (42 MB to 2.6 MB). `WoodFloor` in `src/Props.jsx` scales it to 50 units across; the painted floor in `src/materials.js` shows while it loads.

## Credits

- Typewriter: "1930s Style Typewriter (w/o branding)" by Kuba "Volant" Wójcik, Sketchfab, CC BY 4.0.
- Paper: "Wrinkled Piece Of Paper" by carrot_Stinky, Sketchfab, CC BY 4.0.
- Books: "Antique Book Set" by FrodoUndead, Sketchfab, CC BY 4.0.
- Ink bottle: "Ink Bottle with Quill" by Matthew Collings, Sketchfab, CC BY 4.0.
- Floor: "Wooden Floor" by Blaine Frazier, Sketchfab, CC BY 4.0.
- Doodles: [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset) by Google Creative Lab, CC BY 4.0.

The models were converted and resized for the web; the paper and floor are also reshaped and recoloured in code.

## Licence

The code is MIT licensed (see `LICENSE`). The 3D models and doodles above keep their own CC BY 4.0 licences and credits.
