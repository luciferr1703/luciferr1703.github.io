// Builds the voxel land the railway runs through. Everything here happens once, at load.
import * as THREE from 'three';

export const rnd = (i, s = 0) => { let h = Math.imul(i + 1, 374761393) ^ Math.imul(s + 7, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const h2 = (x, z, s = 0) => rnd(x * 7919 + z * 104729, s);
const noise = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return mix(mix(h2(a, b), h2(a + 1, b), s), mix(h2(a, b + 1), h2(a + 1, b + 1), s), t); };
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1) * .3 + noise(x * 4.3, y * 4.3 + 5) * .15;

/* ---- the line: d is the distance along it, in blocks ---- */
export const B = 16, GAP = [306, 316];
const YK = [[-40, 10], [40, 10], [68, 9], [186, 9], [232, 13], [280, 11], [335, 11], [428, 17], [600, 17]];
export const lineY = d => { let i = 0; while (i < YK.length - 2 && d > YK[i + 1][0]) i++; return B + mix(YK[i][1], YK[i + 1][1], sm(YK[i][0], YK[i + 1][0], d)); };
export const lineX = d => sm(20, 62, d) * (1 - sm(408, 438, d)) * (10 * Math.sin(d / 60) + 3 * Math.sin(d / 27));
export const point = (d, v = new THREE.Vector3()) => v.set(lineX(d), lineY(d), -d);

/* ---- block colours: [top, glow strength, lamp radius, side] ---- */
const PAL = [null];
const ID = {};
const def = (n, c, glow = 0, r = 0, side) => { ID[n] = PAL.length; const k = new THREE.Color(c), q = side && new THREE.Color(side); PAL.push({r: k.r, g: k.g, b: k.b, glow, lamp: r, side: q, kind: glow >= 1 ? 191 : /leaf|cherry|pine|fall/.test(n) ? 127 : /snow/.test(n) ? 64 : /grass|autumn|isle/.test(n) ? 0 : 255}); };
def('grass', '#7cc24a', 0, 0, '#8a5f3f'); def('grass2', '#67b043', 0, 0, '#8a5f3f'); def('dirt', '#8a5f3f'); def('stone', '#8b9196'); def('deep', '#5b6570'); def('sand', '#ead9a0'); def('path', '#cdb384');
def('plank', '#c98f55'); def('log', '#6d4930'); def('dark', '#45301f'); def('cream', '#f4e6c8'); def('white', '#f5f4ee'); def('brick', '#b4503a'); def('red', '#d8402f'); def('blue', '#2f6fb0'); def('teal', '#1f8c86'); def('gold', '#f7b718'); def('yellow', '#ffcb05'); def('ink', '#1c2a33');
def('leaf', '#4b9a3a'); def('leaf2', '#63b046'); def('cherry', '#ffb3cb'); def('cherry2', '#ff94b6'); def('pine', '#2c6a4a'); def('pine2', '#357a54'); def('fall', '#e8782a'); def('fall2', '#f2a531'); def('fall3', '#c9452b');
def('autumn', '#b9a545', 0, 0, '#8a5f3f'); def('terra', '#d9824a'); def('terra2', '#c4653a'); def('terra3', '#eda968'); def('terra4', '#a94f35'); def('snow', '#eef4fb', 0, 0, '#9aa3ab'); def('snowp', '#eef4fb');
def('obs', '#2a2440'); def('isle', '#58b98c', 0, 0, '#7b6a5c'); def('tleaf', '#27b3a2'); def('tleaf2', '#58d6bd');
def('win', '#ffc765', 1, 7); def('lamp', '#ffdf94', 1.3, 13); def('cryT', '#5ff0df', 1, 9); def('cryO', '#ffa53d', 1, 9); def('ember', '#ff7a2e', 1.2, 10); def('heart', '#f0324a', .35, 0); def('glass', '#bfe9f5'); def('wheat', '#efc64c');

/* ---- grid ---- */
const GX = 128, GY = 92, D0 = -40, GZ = 600, X0 = -64;
const cell = new Uint8Array(GX * GY * GZ);
const at = (x, y, z) => { const i = x - X0, k = -z - 1 - D0; if (y < 0 || i < 0 || i >= GX || k < 0 || k >= GZ) return 255; return y >= GY ? 0 : cell[(k * GY + y) * GX + i]; };
const put = (x, y, d, t) => { const i = x - X0, k = d - D0; if (i < 0 || i >= GX || k < 0 || k >= GZ || y < 0 || y >= GY) return; cell[(k * GY + y) * GX + i] = t ? ID[t] : 0; };
const surf = new Int16Array(GX * GZ).fill(-1);
export const ground = (x, d) => { const i = Math.round(x) - X0, k = Math.round(d) - D0; return i < 0 || i >= GX || k < 0 || k >= GZ ? -1 : surf[k * GX + i]; };
export const heights = () => { const t = new THREE.DataTexture(Uint8Array.from(surf, v => Math.max(0, v)), GX, GZ, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const box = (a, b, c, e, f, g, t) => { for (let x = a; x <= e; x++) for (let y = b; y <= f; y++) for (let d = c; d <= g; d++) put(x, y, d, t); };

const bed = d => Math.floor(lineY(d) - .6);
const height = (x, d) => {
  const S = bed(d), u = x - lineX(d), a = Math.abs(u), n = fbm(x * .05 + 40, d * .05 + 40);
  if (d >= 190 && d < 287 + (a > 4 ? (n - .5) * 12 : 0)) return -1;
  if (d < 190) {
    let h = S + sm(5, 42, a) * (n * 20 - 4) + sm(26, 46, a) * 9;
    const lake = sm(38, 56, d) * (1 - sm(106, 122, d)) * sm(6, 14, -u) * (1 - sm(34, 45, -u)); h = mix(h, B + 3, lake);
    const town = sm(58, 66, d) * (1 - sm(114, 121, d)) * (u > 2 ? 1 - sm(38, 46, u) : 0); h = mix(h, S, town);
    return Math.floor(mix(h, B + 30 + n * 26 - sm(10, 46, a) * 6, sm(119, 137, d + n * 6)));
  }
  if (d < 432) { const c = sm(298, 305, d + (a > 5 ? (n - .5) * 9 : 0)) * (1 - sm(317, 324, d + (a > 5 ? (n - .5) * 9 : 0)));
    let h = S + sm(6, 40, a) * (n * 20 - 4) + sm(24, 46, a) * 11; if (d > 342 && u > 5 && u < 20) h = mix(h, S, 1 - sm(17, 20, u)); return Math.floor(mix(h, 3 + n * 4, c)); }
  return Math.floor(S + sm(28, 46, a) * (n * 24 + 4));
};
const carved = (x, y, d) => { // the tunnel and the cave in the mountain
  if (d < 117 || d > 190) return false; const S = bed(d), u = Math.abs(x - lineX(d)); if (y < S) return false;
  if (u < 5 && y < S + 9 - (u > 3.4 ? 2 : 0)) return true;
  const e = (x - lineX(158) + 1) / 20, f = (d - 156) / 22, g = (y - S) / 17; return e * e + f * f + g * g + (h2(x >> 1, d >> 1, y >> 1) - .5) * .14 < 1;
};

function land(W) {
  for (let d = D0; d < D0 + GZ; d++) { const cx = lineX(d); for (let x = Math.max(X0, Math.floor(cx - W)); x <= Math.min(X0 + GX - 1, cx + W); x++) {
    const h = height(x, d); surf[(d - D0) * GX + x - X0] = h; if (h < 1) continue; const r = h2(x, d), mount = d > 117 && d < 190;
    const dz = d + (r - .5) * 14; let top = dz < 190 ? (r < .3 ? 'grass2' : 'grass') : dz < 345 ? (r < .5 ? 'terra3' : 'terra') : dz < 428 ? (r < .18 ? 'grass2' : 'autumn') : 'snow';
    if (d < 122 && h <= B + 7) top = 'sand'; if (mount && h > B + 20) top = h > B + 38 + r * 4 ? 'snow' : r < .5 ? 'stone' : 'grass2';
    for (let y = 0; y < h; y++) {
      let t = y === h - 1 ? top : 'stone';
      if (y < h - 1) { if (d >= 286 && d < 345) t = ['terra', 'terra2', 'terra3', 'terra2', 'terra4', 'terra'][(y + (fbm(x * .08, d * .08) * 4 | 0)) % 6]; else if (y > h - 4 && !(mount && h > B + 20)) t = 'dirt'; else if (h2(x, d, y) < .4) t = 'deep'; }
      if (mount) { if (carved(x, y, d)) continue; if (y < h - 3 && y > B + 6) { const q = h2(x, d, y + 99); if (q < .010) t = 'cryT'; else if (q < .017) t = 'cryO'; } }
      put(x, y, d, t);
    } } }
}

/* ---- things standing on the land ---- */
const blob = (x, y, d, r, a, b) => { const R = Math.ceil(r); for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) if (Math.hypot(i, j * 1.15, k) + h2(x + i, d + k, y + j) * .9 < r + .35 && !at(x + i, y + j, -(d + k) - 1)) put(x + i, y + j, d + k, h2(i + x, k + d, j) < .5 ? a : b); };
const tree = (x, y, d, kind) => {
  const q = h2(x, d, 5);
  if (kind === 'pine' || kind === 'pineS') { const n = 7 + (q * 4 | 0); for (let i = 0; i < 2; i++) put(x, y + i, d, 'log'); for (let i = 0; i < n; i++) { const r = (1 - i / n) * 3.2 * (i % 2 ? .72 : 1); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (Math.hypot(a, b) <= r + .2) put(x + a, y + 2 + i, d + b, kind === 'pineS' && (i % 2 === 0 || i === n - 1) && h2(x + a, d + b, i) < .6 ? 'snowp' : i % 2 ? 'pine' : 'pine2'); } return; }
  const h = 3 + (q * 3 | 0); for (let i = 0; i < h; i++) put(x, y + i, d, 'log'); const c = {oak: ['leaf', 'leaf2'], cherry: ['cherry', 'cherry2'], fall: q < .4 ? ['fall', 'fall2'] : q < .7 ? ['fall2', 'fall'] : ['fall3', 'fall'], sky: ['tleaf', 'tleaf2']}[kind];
  blob(x, y + h + 1, d, 2.4 + q, ...c); if (q > .4) blob(x + (q > .7 ? 2 : -2), y + h, d + 1, 1.7, ...c);
};
// s: how finished it is (1 frame, 2 half built, 3 done)
const house = (x, y, d, w, l, roof, {h = 4, s = 3, snow = 0, face = -1} = {}) => {
  const X = x + w - 1, D = d + l - 1; box(x, y - 1, d, X, y - 1, D, 'stone');
  for (let i = x; i <= X; i++) for (let k = d; k <= D; k++) for (let j = 0; j < h; j++) {
    const ex = i === x || i === X, ez = k === d || k === D; if (!ex && !ez) continue; const corner = ex && ez, top = j === h - 1;
    if (s === 1 && !corner && !top) continue; if (s === 2 && j > 1 + h2(i, k) * 2 && !corner && !top) continue;
    const along = ex ? k - d : i - x, len = ex ? l : w, win = j === 2 - (h < 4) && along % 3 === 2 && along < len - 1;
    put(i, y + j, k, corner || top ? 'log' : j === 0 ? 'stone' : win && s === 3 ? 'win' : 'cream');
  }
  const door = face < 0 ? x : X, m = d + (l >> 1); if (s > 1) { put(door, y, m, 'dark'); put(door, y + 1, m, 'dark'); }
  if (s === 3) { for (let k = 0; k * 2 <= w + 1; k++) for (let j = d - 1; j <= D + 1; j++) for (const i of [x - 1 + k, X + 1 - k]) { put(i, y + h + k - (k ? 0 : 1) + (k ? 0 : 1), j, snow ? 'snowp' : roof); if (snow) put(i, y + h + k - 1, j, roof); }
    for (let k = 0; k * 2 < w; k++) for (const j of [d, D]) for (let i = x + k; i <= X - k; i++) put(i, y + h + k, j, i === x + (w >> 1) && k === 1 ? 'win' : 'cream');
    box(X - 1, y + h, D - 1, X - 1, y + h + (w >> 1) + 2, D - 1, 'brick'); }
};
const post = (x, y, d, n = 4) => { for (let i = 0; i < n; i++) put(x, y + i, d, 'dark'); put(x, y + n, d, 'lamp'); };
const isle = (x, y, d, r) => { for (let i = -r - 1; i <= r + 1; i++) for (let k = -r - 1; k <= r + 1; k++) { const q = Math.hypot(i, k) + fbm(x + i * .3, d + k * .3) * 3 - 1.2; if (q > r) continue; const n = Math.ceil((1 - q / r) ** .7 * r * 1.15 + h2(x + i, d + k) * 2); for (let j = 0; j < n; j++) put(x + i, y - 1 - j, d + k, j === 0 ? 'isle' : j < 3 ? 'dirt' : h2(i, k, j) < .5 ? 'stone' : 'deep'); } };
const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];

export const PLAZA = {x: Math.round(lineX(88)) + 17, y: bed(88), d: 88}, CRATE = {x: Math.round(lineX(158)) - 10, y: bed(158), d: 160};
export const PLOTS = [352, 374, 396, 418], ISLES = [[24, 10, 222, 10], [-26, 17, 240, 11], [22, 22, 264, 8], [-19, 5, 270, 7], [40, 4, 246, 9], [-40, 9, 214, 8]];

function places() {
  // first station
  const y = B + 10; box(3, y - 1, -14, 8, y, 20, 'stone'); box(3, y, -14, 3, y, 20, 'yellow'); box(4, y, -14, 8, y, 20, 'plank');
  house(10, y, 0, 8, 11, 'brick', {h: 5}); box(6, y + 1, 1, 6, y + 4, 1, 'dark'); box(6, y + 1, 11, 6, y + 4, 11, 'dark'); box(5, y + 5, 0, 9, y + 5, 12, 'red'); for (const d of [-12, 17]) post(7, y + 1, d, 3);
  for (const [x, d] of [[-20, 12], [-23, 24], [-19, 34], [12, 20], [11, -8], [14, 32], [-26, 4], [20, 26], [13, 44]]) tree(x, Math.max(1, ground(x, d)), d, 'cherry');
  // village
  const {x: px, y: py, d: pd} = PLAZA; for (let i = -10; i <= 10; i++) for (let k = -10; k <= 10; k++) if (Math.hypot(i, k) < 10) put(px + i, py - 1, pd + k, h2(i, k) < .25 ? 'sand' : 'path');
  for (let x = Math.round(lineX(88)) + 3; x < px; x++) for (const d of [87, 88, 89]) put(x, py - 1, d, 'path');
  for (const [x, d, w, l, r] of [[14, 76, 7, 9, 'brick'], [14, 90, 8, 8, 'blue'], [11, 103, 7, 8, 'teal'], [-3, 104, 7, 9, 'brick'], [-14, 103, 7, 7, 'blue'], [0, 65, 7, 8, 'teal'], [11, 64, 7, 7, 'brick']]) house(px + x, py, d, w, l, r, {h: 4 + (w & 1)});
  for (const [a, b] of [[-9, -6], [-9, 6], [6, -9], [6, 9]]) post(px + a, py, pd + b);
  // tunnel mouth
  const tx = Math.round(lineX(119)), ty = bed(119); for (let i = -7; i <= 7; i++) for (let j = 0; j <= 12; j++) for (let d = 116; d <= 119; d++) if (Math.abs(i) > 4 || j > 8) put(tx + i, ty + j, d, j === 12 || j === 9 ? 'deep' : 'stone'); for (const i of [-6, 6]) put(tx + i, ty + 5, 115, 'lamp');
  for (let d = 124; d < 188; d += 9) { const x = Math.round(lineX(d)), s = bed(d); if (d > 140 && d < 176) continue; put(x - 5, s + 4, d, 'lamp'); put(x + 5, s + 4, d, 'lamp'); }
  // workshop floor and shelves in the cave
  for (let i = -6; i <= 6; i++) for (let k = -6; k <= 6; k++) put(CRATE.x + i, CRATE.y - 1, CRATE.d + k, (i + k) & 1 ? 'deep' : 'stone'); box(CRATE.x - 3, CRATE.y, CRATE.d - 3, CRATE.x + 2, CRATE.y, CRATE.d + 2, 'obs');
  // the portal at the end of the tunnel
  const ox = Math.round(lineX(190)), oy = bed(190); for (let i = -8; i <= 8; i++) for (let j = -2; j <= 13; j++) for (const d of [189, 190, 191]) if (Math.abs(i) > 5 || j < 0 || j > 10) put(ox + i, oy + j, d, h2(i, j, d) < .08 ? 'cryT' : 'obs');
  // floating servers
  const I = ISLES.map(([u, h, d, r]) => { const x = Math.round(lineX(d)) + u; isle(x, B + h, d, r); return [x, B + h, d]; });
  house(I[0][0] - 3, I[0][1], I[0][2] - 2, 7, 8, 'brick'); tree(I[0][0] - 6, I[0][1], I[0][2] - 4, 'sky'); post(I[0][0] + 6, I[0][1], I[0][2]);
  box(I[1][0] - 3, I[1][1], I[1][2] - 3, I[1][0] + 3, I[1][1] + 9, I[1][2] + 3, 'stone'); for (const a of [-3, 0, 3]) for (const b of [-3, 0, 3]) put(I[1][0] + a, I[1][1] + 10, I[1][2] + b, 'stone'); for (const j of [3, 6]) for (const a of [-1, 1]) { put(I[1][0] + a, I[1][1] + j, I[1][2] - 3, 'win'); put(I[1][0] + 3, I[1][1] + j, I[1][2] + a, 'win'); } tree(I[1][0] + 7, I[1][1], I[1][2] - 3, 'sky');
  HEART.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') for (const k of [0, 1]) put(I[2][0] - 3 + i, I[2][1] + 8 - j, I[2][2] + k, 'heart'); })); for (const a of [-5, 5]) post(I[2][0] + a, I[2][1], I[2][2], 3);
  tree(I[3][0], I[3][1], I[3][2], 'sky'); post(I[3][0] + 3, I[3][1], I[3][2] - 2, 2); house(I[4][0] - 3, I[4][1], I[4][2] - 3, 6, 7, 'blue'); tree(I[5][0], I[5][1], I[5][2], 'sky'); tree(I[5][0] - 4, I[5][1], I[5][2] + 3, 'sky');
  // stone bridge over the canyon
  const S = bed(300); for (let d = 298; d < 325; d++) { const cx = Math.round(lineX(d)); if (d >= GAP[0] && d < GAP[1]) continue; const pier = d === 303 || d === 304 || d === 317 || d === 318; for (let i = -2; i <= 2; i++) { put(cx + i, S - 1, d, 'stone'); put(cx + i, S - 2, d, 'deep'); if (pier) for (let j = 0; j < S - 2; j++) put(cx + i, j, d, h2(i, j, d) < .4 ? 'deep' : 'stone'); else if (Math.abs(d - 303.5) < 3 || Math.abs(d - 317.5) < 3) put(cx + i, S - 3, d, 'stone'); } }
  // four building plots, one for every step
  PLOTS.forEach((d, n) => { const x = Math.round(lineX(d)) + 8, s = bed(d); for (let i = -1; i <= 9; i++) for (let k = -5; k <= 6; k++) { for (let j = s; j < s + 6; j++) put(x + i, j, d + k, null); put(x + i, s - 1, d + k, n ? 'path' : (i + k) & 1 ? 'path' : 'autumn'); }
    if (!n) { for (const i of [0, 8]) for (const k of [-4, 5]) { box(x + i, s, d + k, x + i, s + 1, d + k, 'plank'); put(x + i, s + 2, d + k, 'red'); } for (let i = 1; i < 8; i++) for (const k of [-4, 5]) put(x + i, s - 1, d + k, 'white'); for (let k = -3; k < 5; k++) for (const i of [0, 8]) put(x + i, s - 1, d + k, 'white'); }
    else house(x, s, d - 4, 9, 10, 'red', {h: 5, s: n});
    if (n === 1 || n === 2) { box(x - 1, s, d - 5, x - 1, s + 7, d - 5, 'plank'); box(x - 1, s, d + 6, x - 1, s + 7, d + 6, 'plank'); for (let k = -5; k <= 6; k++) put(x - 1, s + 3, d + k, 'plank'); }
    if (n === 2) { box(x + 4, s + 5, d, x + 4, s + 13, d, 'yellow'); box(x - 3, s + 13, d, x + 8, s + 13, d, 'yellow'); box(x - 3, s + 10, d, x - 3, s + 12, d, 'ink'); put(x - 3, s + 9, d, 'plank'); }
    if (n === 3) { post(x - 1, s, d - 6); post(x - 1, s, d + 7); } });
  // the last town
  const T = bed(470); box(3, T, 440, 7, T, 502, 'stone'); box(3, T, 440, 3, T, 502, 'yellow'); for (let d = 444; d < 502; d += 12) post(6, T + 1, d, 3); for (let d = 438; d < 502; d += 12) post(-5, T, d, 4);
  for (const [x, d, w, l, r, h] of [[11, 440, 8, 9, 'brick', 5], [11, 453, 9, 9, 'blue', 4], [12, 467, 7, 10, 'teal', 6], [11, 482, 9, 9, 'brick', 5], [23, 446, 7, 8, 'teal', 4], [24, 462, 8, 9, 'brick', 5], [23, 478, 7, 9, 'blue', 4], [-17, 446, 9, 9, 'teal', 5], [-16, 460, 8, 9, 'brick', 4], [-18, 474, 9, 10, 'blue', 5], [-16, 489, 8, 8, 'brick', 5], [-29, 452, 7, 9, 'blue', 4], [-30, 470, 8, 9, 'brick', 5], [-14, 432, 7, 8, 'blue', 4]]) house(x, T, d, w, l, r, {h, snow: 1, face: x > 0 ? -1 : 1});
  // station hall with its clock tower
  house(-12, T, 508, 25, 10, 'teal', {h: 7, snow: 1}); box(-4, T, 504, 4, T + 20, 512, 'cream'); for (const i of [-4, 4]) for (const d of [504, 512]) box(i, T, d, i, T + 21, d, 'log'); box(-5, T + 21, 503, 5, T + 21, 513, 'teal'); for (let k = 0; k < 5; k++) box(-4 + k, T + 22 + k * 2, 504 + k, 4 - k, T + 23 + k * 2, 512 - k, k % 2 ? 'snowp' : 'teal');
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const q = Math.hypot(i, j); if (q < 3.5) put(i, T + 16 + j, 503, q > 2.7 ? 'ink' : (i === 0 && j >= 0) || (j === 0 && i > 0) ? 'ink' : 'lamp'); }
  for (const i of [-2, 0, 2]) for (const j of [5, 9]) box(i, T + j, 504, i, T + j + 1, 504, 'win'); box(-3, T, 502, 3, T + 1, 502, 'red'); box(-1, T, 503, 1, T + 3, 504, 'dark');
}
function woods() {
  for (let d = D0 + 4; d < D0 + GZ - 4; d += 5) { const cx = lineX(d); for (let q = -44; q <= 44; q += 5) {
    const r = h2(q, d, 3), x = Math.round(cx + q + r * 4 - 2), D = Math.round(d + h2(q, d, 4) * 4 - 2), a = Math.abs(x - cx), g = ground(x, D); if (g < B + 8 || a < 9 || h2(q, d, 6) > (d > 425 ? .5 : .42)) continue;
    if (x < cx && a < 19 && (d < 122 || d > 325)) continue; if (d > 270 && d < 305 && x > cx && a < 26) continue; if (d > 114 && d < 192 && g > B + 36) continue; if (d < 24 && x > 0 && a < 24) continue; if (d > 54 && d < 122 && x > cx && a < 42) continue; if (d > 340 && d < 430 && x > cx && a < 22) continue; if (d > 426 && a < 36) continue; if (d > 284 && d < 340 && h2(q, d, 8) < .75) continue;
    if (at(x, g, -D - 1) || !at(x, g - 1, -D - 1)) continue;
    tree(x, g, D, d < 50 ? (r < .6 ? 'cherry' : 'oak') : d < 190 ? (d > 116 ? 'pine' : 'oak') : d < 425 ? (d < 340 ? 'pine' : 'fall') : 'pineS');
  } }
}

/* ---- faces ---- */
const DIR = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
const QUAD = [[0, 0], [1, 0], [1, 1], [0, 1]], AO = [.5, .7, .86, 1];
const lamps = new Map();
export const addLamp = (x, y, z, r, c, k = 1) => { for (let b = Math.floor((z - r) / 16); b <= Math.floor((z + r) / 16); b++) { if (!lamps.has(b)) lamps.set(b, []); lamps.get(b).push([x, y, z, r, c.r * k, c.g * k, c.b * k]); } };
function findLamps() {
  const near = []; for (let k = 0; k < GZ; k++) for (let y = 0; y < GY; y++) for (let i = 0; i < GX; i++) { const p = PAL[cell[(k * GY + y) * GX + i]]; if (!p || !p.lamp) continue; const x = i + X0, z = -(k + D0) - 1;
    if (DIR.every(([n]) => at(x + n[0], y + n[1], z + n[2]))) continue; if (near.some(q => q[2] - z < 5 && Math.abs(q[0] - x) + Math.abs(q[1] - y) + Math.abs(q[2] - z) < 4)) continue; near.push([x, y, z]); if (near.length > 60) near.shift();
    addLamp(x + .5, y + .5, z + .5, p.lamp, p, p.lamp > 10 ? 1.25 : .8); }
}
const SIZE = 30;
function chunk(c) {
  const pos = [], nor = [], col = [], glo = [], uv = [], idx = []; let v = 0;
  for (let k = c * SIZE; k < Math.min(GZ, (c + 1) * SIZE); k++) for (let y = 0; y < GY; y++) { const row = (k * GY + y) * GX; for (let i = 0; i < GX; i++) {
    const t = cell[row + i]; if (!t) continue; const p = PAL[t], x = i + X0, z = -(k + D0) - 1, j = .93 + h2(x, z, y) * .14, L = lamps.get(Math.floor(z / 16));
    for (let f = 0; f < 6; f++) { const [n, a, b] = DIR[f], nx = x + n[0], ny = y + n[1], nz = z + n[2]; if (at(nx, ny, nz)) continue;
      const ao = [0, 0, 0, 0];
      for (let q = 0; q < 4; q++) { const s = QUAD[q][0] * 2 - 1, w = QUAD[q][1] * 2 - 1, A = at(nx + a[0] * s, ny + a[1] * s, nz + a[2] * s) ? 1 : 0, C = at(nx + b[0] * w, ny + b[1] * w, nz + b[2] * w) ? 1 : 0, E = A && C ? 1 : at(nx + a[0] * s + b[0] * w, ny + a[1] * s + b[1] * w, nz + a[2] * s + b[2] * w) ? 1 : 0; ao[q] = 3 - A - C - E;
        const [qu, qv] = QUAD[q], X = x + Math.max(0, n[0]) + a[0] * qu + b[0] * qv, Y = y + Math.max(0, n[1]) + a[1] * qu + b[1] * qv, Z = z + Math.max(0, n[2]) + a[2] * qu + b[2] * qv;
        pos.push(X, Y, Z); nor.push(n[0] * 127, n[1] * 127, n[2] * 127, 0); uv.push(qu, qv);
        let r = p.r, g = p.g, B2 = p.b; if (p.side && f !== 2) { const m = Y > y ? .55 : 0; r = mix(p.side.r, r, m); g = mix(p.side.g, g, m); B2 = mix(p.side.b, B2, m); }
        const l = j * (p.glow ? 1 : AO[ao[q]]); col.push(Math.min(255, r * l * 255), Math.min(255, g * l * 255), Math.min(255, B2 * l * 255), 255);
        let R = p.glow, G = p.glow, H = p.glow; if (L && !p.glow) for (const m of L) { const dx = m[0] - X, dy = m[1] - Y, dz = m[2] - Z, e = Math.sqrt(dx * dx + dy * dy + dz * dz); if (e > m[3]) continue; const o = (1 - e / m[3]) ** 2 * (.45 + .55 * Math.max(0, (dx * n[0] + dy * n[1] + dz * n[2]) / (e + .01))) * AO[ao[q]]; R += m[4] * o; G += m[5] * o; H += m[6] * o; }
        glo.push(Math.min(255, R * 127), Math.min(255, G * 127), Math.min(255, H * 127), p.side && f !== 2 ? 255 : p.kind); // the last number tells the shader what the block is
      }
      if (ao[0] + ao[2] > ao[1] + ao[3]) idx.push(v, v + 1, v + 2, v, v + 2, v + 3); else idx.push(v + 1, v + 2, v + 3, v + 1, v + 3, v); v += 4;
    } } }
  if (!v) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Int16Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint8Array(uv), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 4, true)); g.setAttribute('glow', new THREE.BufferAttribute(new Uint8Array(glo), 4, true)); g.setIndex(v > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1)); g.computeBoundingSphere(); return g;
}
const rest = () => new Promise(r => setTimeout(r, 0));
export async function build(scene, mat, narrow) {
  land(narrow ? 36 : 46); await rest(); places(); woods(); await rest(); findLamps();
  const list = []; for (let c = 0; c * SIZE < GZ; c++) { const g = chunk(c); if (g) { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData.d = [D0 + c * SIZE, D0 + (c + 1) * SIZE]; m.matrixAutoUpdate = false; scene.add(m); list.push(m); } if (c % 2) await rest(); }
  return list;
}
export const free = (x, d) => { const g = ground(x, d); return g > 0 && !at(Math.round(x), g, -Math.round(d) - 1) && at(Math.round(x), g - 1, -Math.round(d) - 1) ? g : 0; };
export const solid = (x, y, z) => at(Math.floor(x), Math.floor(y), Math.floor(z)) > 0;

/* ---- models for the village square, as plain block lists ---- */
export const MODES = (() => {
  const make = f => { const m = new Map(), s = (x, y, z, c) => m.set(x + ',' + y + ',' + z, [x, y, z, c]); f(s, (a, b, c, d, e, g, t) => { for (let x = a; x <= d; x++) for (let y = b; y <= e; y++) for (let z = c; z <= g; z++) s(x, y, z, t); }); return [...m.values()].sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(b => { const p = PAL[ID[b[3]]]; return {x: b[0], y: b[1], z: b[2], c: p}; }); };
  return {
    smp: make((s, b) => { for (const [x, z, c] of [[-7, -5, 'red'], [2, -6, 'blue'], [-7, 3, 'teal'], [3, 3, 'yellow']]) { for (const i of [0, 4]) for (const k of [0, 3]) b(x + i, 0, z + k, x + i, 3, z + k, 'log'); b(x, 0, z, x + 4, 0, z, 'plank'); s(x + 1, 1, z, 'wheat'); s(x + 2, 1, z, 'red'); s(x + 3, 1, z, 'leaf2'); for (let i = -1; i <= 5; i++) for (let k = -1; k <= 4; k++) s(x + i, k < 0 || k > 3 ? 3 : 4, z + k, i & 1 ? c : 'white'); }
      for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { const d = Math.hypot(x, z); if (d < 2.6) s(x, 0, z, d > 1.9 ? 'stone' : 'glass'); } b(0, 1, 0, 0, 4, 0, 'stone'); s(0, 5, 0, 'glass'); }),
    heart: make((s, b) => { for (let a = 0; a < 64; a++) { const x = Math.round(Math.cos(a / 32 * Math.PI) * 8), z = Math.round(Math.sin(a / 32 * Math.PI) * 8); if (Math.abs(z) < 2 && x < 0) continue; s(x, 0, z, 'stone'); s(x, 1, z, a % 4 < 2 ? 'stone' : 'deep'); if (a % 8 === 0) { b(x, 2, z, x, 4, z, 'deep'); s(x, 5, z, 'ember'); } }
      ['.###...###.', '#####.#####', '###########', '###########', '###########', '.#########.', '..#######..', '...#####...', '....###....', '.....#.....'].forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') for (const k of [-1, 0, 1]) { if (k && (y === 9 || x === 0 || x === 10)) continue; s(k, 14 - y, x - 5, (x === 2 || x === 3) && y > 0 && y < 3 && k < 0 ? 'white' : 'heart'); } })); }),
    pick: make((s, b) => { b(-6, 0, -6, 0, 3, 0, 'log'); b(-5, 0, -5, -1, 3, -1, 'plank'); for (let k = 0; k < 5; k++) { b(-7 + k, 4 + k, -7, -7 + k, 4 + k, 1, 'pine'); b(1 - k, 4 + k, -7, 1 - k, 4 + k, 1, 'pine'); } for (let k = 1; k < 4; k++) { b(-7 + k, 3 + k, -6, 1 - k, 3 + k, -6, 'plank'); b(-7 + k, 3 + k, 0, 1 - k, 3 + k, 0, 'plank'); } s(-6, 1, -3, 'dark'); s(-6, 0, -3, 'dark'); s(-6, 2, -5, 'win'); s(-6, 2, -1, 'win');
      for (let x = -7; x <= 1; x++) for (let z = 3; z <= 8; z++) s(x, z === 5 || z === 6 ? 0 : 0, z, z === 5 ? 'glass' : 'wheat'); for (let x = -7; x <= 1; x += 2) for (const z of [3, 7]) s(x, 1, z, 'wheat'); s(5, 0, 1, 'log'); s(6, 0, 1, 'ember'); s(6, 1, 1, 'ember'); s(7, 0, 1, 'log'); s(6, 0, 0, 'log'); s(6, 0, 2, 'log'); b(5, 0, -6, 5, 4, -6, 'log'); for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) if (Math.hypot(x, y, z) < 2.5) s(5 + x, 6 + y, -6 + z, (x + y + z) & 1 ? 'leaf' : 'leaf2'); }),
    crown: make((s, b) => { for (let y = 0; y < 13; y++) { const r = y < 2 ? 4.3 : y > 9 ? 4.2 : 3.2; for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { const d = Math.hypot(x, z); if (d <= r && d > r - 1.3) s(x, y, z, y === 10 || y === 2 ? 'log' : y === 6 && (x === 0 || z === 0) || y === 11 && (Math.abs(x) + Math.abs(z)) % 3 === 0 ? 'win' : (x * 3 + y * 7 + z * 5) % 4 ? 'stone' : 'deep'); } }
      for (let y = 0; y < 9; y++) for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const r = 5.2 - y * .62, d = Math.hypot(x, z); if (d <= r && d > r - 1.4) s(x, 13 + y, z, y % 3 ? 'teal' : 'tleaf'); } s(0, 22, 0, 'lamp'); for (let a = 0; a < 10; a++) { const x = Math.round(Math.cos(a / 5 * Math.PI) * 7.4), z = Math.round(Math.sin(a / 5 * Math.PI) * 7.4), y = 2 + a; s(x, y, z, 'obs'); s(x, y + 1, z, a & 1 ? 'cryT' : 'cryO'); s(Math.round(x * .8), y, Math.round(z * .8), 'obs'); } b(-3, 0, 0, -3, 2, 0, 'dark'); })
  };
})();
