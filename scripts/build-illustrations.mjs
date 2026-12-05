// Builds api/illustrations.json: each picture of the posters in references/ (9 x 6 grids of labelled
// cartoon objects) cropped to a small PNG, as base64, by object name; an object on both posters gets
// both pictures. The sketch API can show them to Gemini as an image reference.
// Run after changing a poster: npm run illustrations
import { readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

// Per poster: the names row by row, each row's picture band in pixels (the labels under it left
// out), the first column's centre and the distance between columns.
const POSTERS = [
  {
    file: 'illustrations-poster.png', x0: 110, dx: 165.6,
    bands: [[20, 160], [200, 337], [380, 497], [540, 660], [700, 822], [860, 973]],
    rows: [
      ['elephant', 'cat', 'dog', 'mouse', 'rabbit', 'fox', 'bird', 'fish', 'whale'],
      ['tree', 'flower', 'sunflower', 'leaf', 'apple', 'banana', 'orange', 'grapes', 'strawberry'],
      ['house', 'car', 'bus', 'truck', 'bicycle', 'train', 'airplane', 'rocket', 'boat'],
      ['teapot', 'cup', 'glass', 'bottle', 'fork', 'spoon', 'knife', 'plate', 'bowl'],
      ['chair', 'table', 'bed', 'pillow', 'sofa', 'lamp', 'clock', 'watch', 'phone'],
      ['book', 'pencil', 'pen', 'notebook', 'backpack', 'umbrella', 'hat', 'shoe', 'sock'],
    ],
  },
  {
    file: 'illustrations-poster-2.png', x0: 105, dx: 169.4,
    bands: [[15, 155], [200, 330], [372, 505], [555, 688], [718, 832], [858, 975]],
    rows: [
      ['cloud', 'sun', 'moon', 'star', 'rainbow', 'snowflake', 'tree', 'flower', 'leaf'],
      ['house', 'castle', 'car', 'bus', 'truck', 'bicycle', 'boat', 'airplane', 'rocket'],
      ['apple', 'orange', 'banana', 'grapes', 'strawberry', 'watermelon', 'pear', 'cherry', 'pineapple'],
      ['cat', 'dog', 'rabbit', 'panda', 'fox', 'lion', 'elephant', 'mouse', 'squirrel'],
      ['chair', 'table', 'bed', 'sofa', 'pillow', 'blanket', 'cup', 'bowl', 'bottle'],
      ['book', 'notebook', 'pencil', 'pen', 'brush', 'laptop', 'phone', 'watch', 'backpack'],
    ],
  },
];
const SIZE = 128;

const out = {};
for (const { file, x0, dx, bands, rows } of POSTERS) {
  const png = readFileSync(new URL(`../references/${file}`, import.meta.url));
  const W = png.readUInt32BE(16), H = png.readUInt32BE(20), half = dx / 2;
  const data = png.toString('base64');
  rows.forEach((names, r) => names.forEach((name, c) => {
    const [y0, y1] = bands[r], x = x0 + c * dx - half, h = y1 - y0, side = Math.max(dx, h);
    // A square view centred on the picture, clipped to its own cell so no label or neighbour shows.
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${x - (side - dx) / 2} ${y0 - (side - h) / 2} ${side} ${side}"><rect x="-9999" y="-9999" width="99999" height="99999" fill="#fbf7ef"/><clipPath id="c"><rect x="${x}" y="${y0}" width="${dx}" height="${h}"/></clipPath><image clip-path="url(#c)" width="${W}" height="${H}" xlink:href="data:image/png;base64,${data}"/></svg>`;
    (out[name] ??= []).push(new Resvg(svg, { fitTo: { mode: 'width', value: SIZE } }).render().asPng().toString('base64'));
  }));
}
writeFileSync(new URL('../api/illustrations.json', import.meta.url), JSON.stringify(out));
console.log(`wrote api/illustrations.json: ${Object.keys(out).length} objects`);
