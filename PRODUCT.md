# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React (user's choice) with Vite, three.js through @react-three/fiber and drei. One serverless function (`api/sculpt.js`, Vercel style) holds the Gemini key. Deploy target: Vercel free tier (assumed, not confirmed).

## Users

- Visitors, mostly recruiters and engineers who click through from a LinkedIn post. They spend a minute or two, often on a laptop and sometimes on a phone. They want to see the thing work.
- The owner presents it as a portfolio piece, so it must show real AI and real 3D at once.

## Product Purpose

A visitor draws a doodle. A vision model names what it sees and describes a sculpture made from simple solids (boxes, spheres, cylinders, cones, tori). The site builds that sculpture in 3D and places it in a small gallery the visitor can orbit. Success: someone draws a thing, gets a recognisable sculpture within seconds, and wants to draw another.

## Positioning

The AI does not pick from a fixed list of models. It composes a new sculpture from primitives for any drawing, so every result is different.

## Operating Context

- One page. The drawing pad and the 3D gallery share the first screen (user's choice).
- AI: Gemini free tier via a key from aistudio.google.com (user's choice). The key never reaches the browser.

## Capabilities and Constraints

- Free models only.
- The AI output is untrusted: the server whitelists shapes and clamps numbers and part counts.
- Open: the site name beyond the working title "Sketch to Sculpture".

## Evidence on Hand

None yet. No real usage numbers, testimonials or users; do not invent any.

## Product Principles

1. Show the mechanism in the first second: pad on one side, sculpture appearing on the other.
2. The visitor's own line work stays visible next to what the AI made of it.
3. Fast and honest: a clear message when the AI fails or the key is missing.
