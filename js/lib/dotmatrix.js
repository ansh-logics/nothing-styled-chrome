// A hand-made 5x7 dot-matrix glyph set and a few 9x9 weather icons,
// rendered as inline SVG. Unlit dots are drawn too, so it reads as a panel.

const GLYPHS = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ':': ['0', '0', '1', '0', '1', '0', '0'],
  '-': ['000', '000', '000', '111', '000', '000', '000'],
  '°': ['0110', '1001', '1001', '0110', '0000', '0000', '0000'],
  ' ': ['00', '00', '00', '00', '00', '00', '00'],
};

/**
 * Render text as a dot-matrix SVG.
 * The colon's lit dots get class "c" so CSS can blink them.
 */
export function dotSVG(text, { cell = 10, r = 3.6, label = '' } = {}) {
  const cols = [];
  [...String(text)].forEach((ch, i) => {
    const g = GLYPHS[ch] || GLYPHS[' '];
    if (i > 0) cols.push(null); // one-column gap
    for (let x = 0; x < g[0].length; x++) cols.push({ bits: g.map((row) => row[x]), colon: ch === ':' });
  });
  let dots = '';
  cols.forEach((c, x) => {
    for (let y = 0; y < 7; y++) {
      const on = !!c && c.bits[y] === '1';
      const cls = on ? (c.colon ? 'on c' : 'on') : 'off';
      dots += `<circle cx="${x * cell + cell / 2}" cy="${y * cell + cell / 2}" r="${r}" class="${cls}"/>`;
    }
  });
  const w = cols.length * cell;
  const h = 7 * cell;
  const a11y = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<svg class="dm" viewBox="0 0 ${w} ${h}" ${a11y}>${dots}</svg>`;
}

const ICONS = {
  sun: [
    '000010000',
    '010000010',
    '000111000',
    '001111100',
    '101111101',
    '001111100',
    '000111000',
    '010000010',
    '000010000',
  ],
  moon: [
    '001110000',
    '011100000',
    '111000000',
    '111000000',
    '111000000',
    '111000001',
    '011100011',
    '001111110',
    '000111100',
  ],
  partly: [
    '010100000',
    '001000000',
    '101011100',
    '000111110',
    '011111111',
    '111111111',
    '111111111',
    '011111110',
    '000000000',
  ],
  cloud: [
    '000000000',
    '000111000',
    '001111100',
    '011111110',
    '111111111',
    '111111111',
    '011111110',
    '000000000',
    '000000000',
  ],
  rain: [
    '000111000',
    '001111100',
    '011111110',
    '111111111',
    '011111110',
    '000000000',
    '100100100',
    '010010010',
    '001001001',
  ],
  snow: [
    '000111000',
    '001111100',
    '011111110',
    '111111111',
    '011111110',
    '000000000',
    '101010101',
    '000000000',
    '010101010',
  ],
  storm: [
    '000111000',
    '001111100',
    '011111110',
    '111111111',
    '011111110',
    '000011000',
    '000110000',
    '001111000',
    '000011000',
  ],
  fog: [
    '000000000',
    '111111100',
    '000000000',
    '011111111',
    '000000000',
    '111111110',
    '000000000',
    '001111111',
    '000000000',
  ],
};

export function dotIcon(name, { cell = 10, r = 3.4 } = {}) {
  const g = ICONS[name] || ICONS.cloud;
  let dots = '';
  g.forEach((row, y) => {
    [...row].forEach((b, x) => {
      dots += `<circle cx="${x * cell + cell / 2}" cy="${y * cell + cell / 2}" r="${r}" class="${b === '1' ? 'on' : 'off'}"/>`;
    });
  });
  return `<svg class="dm" viewBox="0 0 ${g[0].length * cell} ${g.length * cell}" aria-hidden="true">${dots}</svg>`;
}

/** Points on a circle, for the dotted focus ring. */
export function ringDots(n, { cx = 60, cy = 60, radius = 52, r = 2.6 } = {}) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const x = (cx + Math.cos(a) * radius).toFixed(2);
    const y = (cy + Math.sin(a) * radius).toFixed(2);
    out += `<circle cx="${x}" cy="${y}" r="${r}" data-i="${i}"/>`;
  }
  return out;
}
