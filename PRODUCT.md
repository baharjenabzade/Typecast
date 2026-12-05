# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React 19 with Vite, three.js through @react-three/fiber and drei. One serverless function (`api/sketch.js`, Vercel style) holds the Gemini key and calls the drawing model, the judge (`api/judge.js`) and the store (`api/store.js`). Runs locally with `npm run dev` (Node.js 24 or newer); can be deployed to Vercel's free tier.

## Users

- Visitors, mostly recruiters and engineers who click through from a LinkedIn post or the GitHub repository. They spend a minute or two, often on a laptop and sometimes on a phone. They want to see the thing work.
- Developers who clone the repository and run it with their own free Gemini key.
- The owner presents it as a portfolio piece, so it must show real AI engineering and real 3D craft at once.

## Product Purpose

A visitor types a word on an antique typewriter in a 3D room. A Gemini model plans the object's parts and draws it as SVG pencil strokes, which appear stroke by stroke on an aged, wrinkled sheet of paper beside the machine; the machine types the sketch's name and a one-line note back on its own paper. Success: someone types a word, recognises the drawing within seconds, and types another.

## Positioning

There is no fixed library of drawings. Each new word is drawn fresh, guided by real references (Google's Quick, Draw! doodles, the owner's own pen drawings and cartoon posters), checked by an AI judge and redrawn once when it scores low. Good drawings are saved, so a word drawn well once loads instantly for the next visitor.

## Operating Context

- One page, one full-screen 3D scene. The typewriter is the input; the sketch lies on the floor beside it (wide screens) or behind it (tall screens).
- AI: the Gemini API free tier, with a key from aistudio.google.com. The key never reaches the browser. When the best model is busy or out of free quota, the next model in the list takes the request.

## Capabilities and Constraints

- Free models only. The free quota is about 20 requests a day per model, and a new word costs 2 to 5 calls.
- The serverless function must finish within 60 s, so slow models cannot draw for visitors.
- The AI output is untrusted: `api/sanitize.js` allows only SVG path commands and plain numbers, and caps sizes, before anything reaches the page.
- Third-party 3D models and doodles are CC BY 4.0 and must stay credited on the page and in the README.

## Evidence on Hand

Judge scores from the owner's own tests only: common objects (teapot, lighthouse, cup, fish) score 9/10; references and judging raised "mouse" from 2/10 to 7/10. No real usage numbers, testimonials or users; do not invent any.

## Product Principles

1. Show the mechanism in the first second: a word on the typewriter, a drawing on the paper.
2. The machine is the interface. No text boxes, panels or AI-demo chrome around the scene.
3. Recognisable beats beautiful: a visitor should name the drawn object within two seconds.
4. Fast and honest: saved drawings load at once, and a plain message appears when the AI fails, is busy or has no key.
