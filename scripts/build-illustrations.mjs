// Builds api/illustrations.json: each picture of the posters in references/ (grids of labelled
// cartoon objects) cropped to a small PNG, as base64, by object name; an object on several posters
// gets every picture, the first poster's first. The sketch API shows the first to Gemini as an image.
// "a|b" stores the picture under both names: the poster's word and the Quick, Draw! name for it.
// Run after changing a poster: npm run illustrations
import { readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

// Per poster: the names row by row, each row's picture band in pixels (the labels under it left
// out), and either the first column's centre and the distance between columns (x0, dx) or each
// column's centre and one cell width (xs, w) where the columns are unevenly spaced.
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
  {
    file: 'efd155b5-0892-4fff-a22c-074cc974987e.png', xs: [122, 397, 657, 930, 1192], w: 250,
    bands: [[10, 118], [160, 262], [300, 396], [430, 535], [568, 688], [718, 816], [850, 942], [975, 1048], [1075, 1162]],
    rows: [
      ['clock', 'chair', 'table', 'book', 'pen'],
      ['backpack', 'laptop', 'phone', 'cup', 'plate'],
      ['spoon', 'fork', 'knife', 'bottle', 'glass'],
      ['apple', 'banana', 'orange', 'grapes', 'strawberry'],
      ['cat', 'dog', 'rabbit', 'bird', 'fish'],
      ['tree', 'flower', 'car', 'bus', 'bicycle'],
      ['house', 'school', 'hospital', 'market', 'bench'],
      ['sun', 'moon', 'star', 'cloud', 'rain'],
      ['balloon|hot air balloon', 'kite', 'gift', 'cake', 'ice cream'],
    ],
  },
  {
    file: 'c745f4e4-bafd-46f6-b8b5-fb72b2c6df6a.png', xs: [128, 395, 665, 925, 1190], w: 250,
    bands: [[5, 122], [160, 280], [315, 445], [478, 575], [605, 695], [730, 818], [855, 940], [972, 1052], [1078, 1170]],
    rows: [
      ['sun', 'cloud', 'star', 'moon', 'rainbow'],
      ['tree', 'flower', 'leaf', 'cactus', 'rose'],
      ['dog', 'cat', 'panda', 'bear', 'rabbit'],
      ['turtle|sea turtle', 'dolphin', 'whale', 'shark', 'fish'],
      ['car', 'truck', 'bus', 'train', 'airplane'],
      ['bicycle', 'motorcycle|motorbike', 'boat', 'ship|cruise ship', 'helicopter'],
      ['apple', 'pear', 'peach', 'grapes', 'cherry'],
      ['juice', 'tea', 'coffee', 'milk', 'water'],
      ['chair', 'table', 'bed', 'sofa|couch', 'lamp'],
    ],
  },
  {
    file: '98cf4e00-2e1b-4d3c-91cd-e79bc6e7d1ec.png', xs: [80, 232, 387, 525, 655, 785, 920, 1050, 1163], w: 124,
    bands: [[20, 160], [220, 365], [415, 540], [600, 708], [752, 875], [915, 1035], [1085, 1215]],
    rows: [
      ['hat', 'sunglasses', 'scarf', 'glove', 'sweater', 'jeans|pants', 'shoes|shoe', 'backpack', 'umbrella'],
      ['bed', 'pillow', 'blanket', 'wardrobe', 'mirror', 'door', 'window', 'lamp', 'clock'],
      ['pan|frying pan', 'pot', 'kettle', 'toaster', 'microwave', 'fridge', 'fork', 'knife', 'plate'],
      ['sandwich', 'pizza', 'burger|hamburger', 'hot dog', 'fries', 'ice cream', 'cupcake', 'cake', 'chocolate'],
      ['water', 'juice', 'milk', 'popcorn', 'drink', 'carrot', 'potato', 'tomato', 'cucumber'],
      ['broccoli', 'lettuce', 'cabbage', 'corn', 'mushroom', 'cheese', 'egg', 'yogurt', 'bread'],
      ['flower', 'rose', 'tulip', 'daisy', 'cactus', 'tree', 'leaf', 'cloud', 'star'],
    ],
  },
];
const SIZE = 128;

const out = {};
for (const { file, x0, dx, xs, w, bands, rows } of POSTERS) {
  const png = readFileSync(new URL(`../references/${file}`, import.meta.url));
  const W = png.readUInt32BE(16), H = png.readUInt32BE(20), cw = w ?? dx;
  const data = png.toString('base64');
  rows.forEach((names, r) => names.forEach((names, c) => {
    const [y0, y1] = bands[r], x = (xs ? xs[c] : x0 + c * dx) - cw / 2, h = y1 - y0, side = Math.max(cw, h);
    // A square view centred on the picture, clipped to its own cell so no label or neighbour shows.
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${x - (side - cw) / 2} ${y0 - (side - h) / 2} ${side} ${side}"><rect x="-9999" y="-9999" width="99999" height="99999" fill="#fbf7ef"/><clipPath id="c"><rect x="${x}" y="${y0}" width="${cw}" height="${h}"/></clipPath><image clip-path="url(#c)" width="${W}" height="${H}" xlink:href="data:image/png;base64,${data}"/></svg>`;
    const crop = new Resvg(svg, { fitTo: { mode: 'width', value: SIZE } }).render().asPng().toString('base64');
    for (const name of names.split('|')) (out[name] ??= []).push(crop);
  }));
}
writeFileSync(new URL('../api/illustrations.json', import.meta.url), JSON.stringify(out));
console.log(`wrote api/illustrations.json: ${Object.keys(out).length} objects`);
