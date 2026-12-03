// Hand-made first sketch, so the desk is never empty before the visitor types.
// Same format the model returns (SVG path data in a 0..100 box, y down); the API also
// shows it to the model as a worked example.
export const EXAMPLE = {
  id: 1,
  word: 'BELL',
  plan: 'Side view of a desk bell. Base: flat disc, x 18-82, y 70-84. Dome: half sphere, x 24-76, y 40-72. Plunger: thin rod, x 48-52, y 31-40, with a small round knob on top, y 25-32. Light from the left, so shading on the right of the dome. Short ground shadow to the right.',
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
