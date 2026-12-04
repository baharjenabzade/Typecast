// Hand-made sketches in the format the model returns (SVG path data in a 0..100 box, y down).
// The desk bell is the first sketch on the desk, so it is never empty before the visitor types.
// The API shows all four to the model as worked examples: one round object, one animal, one machine
// and one piece of furniture seen from the front, so it sees each kind of view done well.
export const EXAMPLE = {
  id: 1,
  word: 'BELL',
  plan: 'Side view of a desk bell. Base: flat disc, x 18-82, y 70-84. Dome: half sphere, x 24-76, y 40-72. Plunger: thin rod, x 48-52, y 31-40, with a small round knob on top, y 25-32. Key points: dome meets base at (24,70) and (76,70); dome top (50,40); knob centre (50,28.5). Light from the left, so shading on the right of the dome. Short ground shadow to the right.',
  name: 'Desk bell',
  note: 'Rings once. Judges forever.',
  paths: [
    { kind: 'outline', d: 'M18 72 A32 7 0 1 0 82 72 A32 7 0 1 0 18 72' },
    { kind: 'outline', d: 'M18 72 L18 79 A32 7 0 0 0 82 79 L82 72' },
    { kind: 'outline', d: 'M24 70 C24 48 36 40 50 40 C64 40 76 48 76 70' },
    { kind: 'detail', d: 'M24 70 Q50 76 76 70' },
    { kind: 'outline', d: 'M48.5 40 L48.5 31 M51.5 40 L51.5 31' },
    { kind: 'outline', d: 'M45.5 28.5 A4.5 3.2 0 1 0 54.5 28.5 A4.5 3.2 0 1 0 45.5 28.5' },
    { kind: 'detail', d: 'M33 58 C34 51 38 47 43 45' },
    { kind: 'shading', d: 'M64 52 L61 67 M67 54 L64 68 M70 57 L67 69 M73 61 L71 69' },
    { kind: 'shading', d: 'M80 84 L92 84 M74 86.5 L90 86.5 M66 89 L86 89' },
  ],
};

export const EXAMPLES = [
  EXAMPLE,
  {
    word: 'cat',
    plan: 'Side view of a sitting cat facing left. Head: round, x 25-47, y 24-44, with two pointed ears on top, y 15-28. Body: pear shape, wider at the bottom, x 31-68, y 42-84. Front leg: one line down the chest, x 41-43, y 62-84. Tail: curls out from the back at the bottom and up, x 64-85, y 58-84. Key points: neck at (35,44) and (43,42); ear tips (27,15) and (45,15); tail root (64,80), tail tip (74,62). Eyes, nose and whiskers on the face. Shading on the right of the body, ground shadow under it.',
    name: 'Cat',
    note: 'Sits exactly where you were about to.',
    paths: [
      { kind: 'outline', d: 'M25 34 A11 10 0 1 0 47 34 A11 10 0 1 0 25 34' },
      { kind: 'outline', d: 'M28 27 L27 15 L35 25 M39 25 L45 15 L45 28' },
      { kind: 'outline', d: 'M43 42 C55 44 65 54 67 68 C68 77 64 83 58 84 L35 84 C31 84 30 79 33 75 C36 70 37 58 35 44' },
      { kind: 'detail', d: 'M41 62 C42 71 42 78 43 84' },
      { kind: 'outline', d: 'M64 80 C76 83 85 76 83 66 C82 60 77 58 74 62' },
      { kind: 'detail', d: 'M29 32 L33 32 M38 32 L42 32 M35 36 L35 38 M26 38 L16 36 M26 40 L16 42' },
      { kind: 'shading', d: 'M61 60 L58 70 M64 64 L61 75 M66 70 L63 80' },
      { kind: 'shading', d: 'M32 88 L72 88 M42 91 L80 91' },
    ],
  },
  {
    word: 'bicycle',
    plan: 'Side view of a bicycle. Two equal wheels, circles of radius 16: rear centred at (28,66), front at (74,66). Frame: a triangle from the rear hub (28,66) to the pedal crank (48,68) to the seat (41,40), and the top tube from the seat to the head (66,42), with the down tube from the head back to the crank. Fork from the head (66,42) to the front hub (74,66); handlebar above the head, up to (71,31). Saddle on a short post above (41,40). Key points: the hubs, crank, seat and head above. Spokes in the wheels, chainring and pedal at the crank. Shading on the right of the tyres, ground shadow under both wheels.',
    name: 'Bicycle',
    note: 'Two wheels, no fuel, all opinions.',
    paths: [
      { kind: 'outline', d: 'M12 66 A16 16 0 1 0 44 66 A16 16 0 1 0 12 66' },
      { kind: 'outline', d: 'M58 66 A16 16 0 1 0 90 66 A16 16 0 1 0 58 66' },
      { kind: 'outline', d: 'M28 66 L48 68 L41 40 L66 42 L48 68 M28 66 L41 40' },
      { kind: 'outline', d: 'M66 42 L74 66 M66 42 L64 33 L71 31' },
      { kind: 'outline', d: 'M41 40 L40 36 M34 35 L46 35' },
      { kind: 'detail', d: 'M44 68 A4 4 0 1 0 52 68 A4 4 0 1 0 44 68 M48 68 L53 76 M51 76 L56 76' },
      { kind: 'detail', d: 'M28 52 L28 80 M14 66 L42 66 M74 52 L74 80 M60 66 L88 66' },
      { kind: 'shading', d: 'M86 57 L84 61 M88 63 L86 67 M87 70 L85 74 M41 57 L39 61 M42 63 L40 67' },
      { kind: 'shading', d: 'M14 86 L90 86 M26 89 L80 89' },
    ],
  },
  {
    word: 'chair',
    plan: 'Front view of a wooden chair. Backrest: a frame x 32-68, y 18-50, with a top rail at y 25 and two slats at x 44 and x 56. Seat: a thick board x 26-74, y 50-56. Front legs: x 29 and x 71, y 56-86. Back legs, partly hidden: x 37 and x 63, y 56-80. Stretcher between the front legs at y 74. Key points: backrest corners (32,18) and (68,18); seat corners (26,50) and (74,56); leg feet (29,86) and (71,86). Shading on the right of the backrest and seat edge, ground shadow under the legs.',
    name: 'Chair',
    note: 'Holds you up. Never asks how your day was.',
    paths: [
      { kind: 'outline', d: 'M32 50 L32 18 L68 18 L68 50' },
      { kind: 'detail', d: 'M32 25 L68 25 M44 25 L44 50 M56 25 L56 50' },
      { kind: 'outline', d: 'M26 50 L74 50 L74 56 L26 56 Z' },
      { kind: 'outline', d: 'M29 56 L29 86 M71 56 L71 86' },
      { kind: 'detail', d: 'M37 56 L37 80 M63 56 L63 80 M29 74 L71 74' },
      { kind: 'shading', d: 'M64 20 L62 24 M66 28 L64 34 M66 37 L64 43 M72 57 L70 62 M73 64 L71 70' },
      { kind: 'shading', d: 'M24 89 L80 89 M34 92 L78 92' },
    ],
  },
];
