// The train, the weather, the moving parts and the camera.
import * as THREE from 'three';
import {build, rnd, clamp, mix, sm, lineX, lineY, point, ground, free, solid, heights, B, GAP, PLAZA, CRATE, PLOTS, ISLES, MODES} from './land.js';
import {sky as sk, skin, flat, skyMat, waterMat, mistMat, portalMat, smokeMesh, beamMesh, picture, mirrorCamera} from './shaders.js';

const C = h => new THREE.Color(h), V = (x, y, z) => new THREE.Vector3(x, y, z);
/* Light along the line. Each row: distance, sky top, middle, horizon, sun colour, sun strength, ambient sky, ambient ground, ambient strength, lamps, stars, northern lights, high cloud, view distance, sun shafts, picture tint, sun direction */
const ENV = [
  [-40, '#3a78d6', '#f9b9b4', '#ffe0b4', '#ffc88c', 3.9, '#c4d6ff', '#b88a72', 1.5, .45, 0, 0, .9, 250, .6, '#fff6ec', [-.62, .40, -.68]],
  [34, '#2f76d8', '#a9c9ee', '#ffe2b8', '#ffd39a', 3.9, '#c2daff', '#a08a68', 1.5, .35, 0, 0, .9, 245, .55, '#fffaf2', [-.66, .48, -.58]],
  [64, '#1f6fd6', '#6db6f0', '#d9f0ff', '#ffe9c4', 4.0, '#c4deff', '#8f8a5c', 1.45, .3, 0, 0, 1, 235, .5, '#ffffff', [-.62, .62, -.48]],
  [112, '#1f6fd6', '#6db6f0', '#d9f0ff', '#ffe9c4', 4.0, '#c4deff', '#8f8a5c', 1.45, .3, 0, 0, 1, 235, .5, '#ffffff', [-.62, .62, -.48]],
  [126, '#06121a', '#08202a', '#0b2a34', '#9fd0d8', 0, '#7fb0b8', '#5a4a3a', .52, 1.05, 0, 0, 0, 95, 0, '#eafcff', [-.3, .9, .2]],
  [183, '#06121a', '#08202a', '#0b2a34', '#9fd0d8', 0, '#7fb0b8', '#5a4a3a', .52, 1.05, 0, 0, 0, 95, 0, '#eafcff', [-.3, .9, .2]],
  [193, '#0a1748', '#5f86d2', '#ffc6ae', '#ffb888', 3.2, '#93a8ee', '#b8657e', 1.35, 1.15, .9, .9, .25, 225, .6, '#fff6f4', [-.55, .42, -.62]],
  [276, '#0a1748', '#5f86d2', '#ffc6ae', '#ffb888', 3.2, '#93a8ee', '#b8657e', 1.35, 1.15, .9, .9, .25, 225, .6, '#fff6f4', [-.55, .42, -.62]],
  [292, '#2a68bd', '#86b4de', '#ffdcae', '#ffc487', 4.0, '#bcd2f2', '#b8693f', 1.5, .5, 0, 0, .9, 200, .8, '#fff8f0', [-.60, .48, -.58]],
  [345, '#3a69b4', '#dca695', '#ffcb86', '#ffb26a', 3.9, '#c0cdf0', '#b8693f', 1.45, .6, 0, 0, .9, 200, 1, '#fff4e8', [-.64, .38, -.62]],
  [415, '#2a2f78', '#cf5f7c', '#ffa456', '#ff8f48', 3.5, '#a7a8e6', '#8a4a50', 1.45, .95, .25, 0, .9, 195, 1, '#fff0ea', [-.60, .25, -.72]],
  [448, '#040a22', '#122a5c', '#3c6c9e', '#a9c6ff', 1.25, '#6f8cd0', '#343c5c', .95, 1.1, 1, .75, .12, 185, .35, '#e8f0ff', [-.42, .42, -.72]],
  [600, '#040a22', '#122a5c', '#3c6c9e', '#a9c6ff', 1.25, '#6f8cd0', '#343c5c', .95, 1.1, 1, .75, .12, 185, .35, '#e8f0ff', [-.42, .42, -.72]]
].map(r => ({d: r[0], top: C(r[1]), mid: C(r[2]), hor: C(r[3]), sun: C(r[4]), si: r[5], hs: C(r[6]), hg: C(r[7]), hi: r[8], glow: r[9], stars: r[10], aur: r[11], veil: r[12], far: r[13], rays: r[14], tint: C(r[15]), dir: V(...r[16]).normalize()}));
/* Camera beside the train: distance, [along, side, up], [look along, side, up], lens */
const CAM = [
  [4, [-17, -7, 6.5], [13, 3, 2], 40], [40, [-15, -9, 9], [14, 4, 2], 42], [74, [-15, -8, 13], [15, 10, 2], 42], [104, [-13, -5, 9], [14, 1, 2], 46], [122, [-10, 0, 5], [14, 0, 2.5], 52], [142, [-9, 1, 5], [12, -2, 2.5], 54],
  [157, [-8, 7.5, 8], [3, -6.5, 1.5], 50], [172, [-9, 1.5, 5], [12, 0, 2.5], 54], [186, [-9, 0, 5], [14, 0, 3], 54], [203, [-9, -1, 5.5], [16, 1, 2], 52], [213, [-15, -8, 11], [18, 4, 0], 48], [234, [-23, -12, 15], [20, 5, 0], 46], [274, [-14, 9, 9], [16, 0, 1], 46],
  [300, [-9, 17, 9], [10, 0, -1], 42], [330, [-14, 6, 8], [14, 2, 2], 44], [352, [-13, -10, 8], [8, 7, 2], 42], [418, [-13, -10, 8.5], [8, 7, 2.5], 42], [436, [-16, -8, 10], [18, 2, 3], 44], [456, [-15, -7, 8.5], [20, 3, 3], 42], [474, [-17, -2.6, 6], [34, 0, 14], 50], [600, [-17, -2.6, 6], [34, 0, 14], 50]
];
const span = (K, d, f) => { let i = 0; while (i < K.length - 2 && d > f(K[i + 1])) i++; const a = K[i], b = K[i + 1]; return [a, b, sm(f(a), f(b), d)]; };

/* ---- small helpers for built things ---- */
const boxes = list => { // [x, y, z, w, h, l, colour, glow]
  const pos = [], nor = [], col = [], glo = [], uv = [], idx = []; let v = 0;
  for (const [x, y, z, w, h, l, c, e = 0] of list) { const k = C(c), g = new THREE.BoxGeometry(w, h, l), p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(t.getX(i), t.getY(i)); col.push(k.r, k.g, k.b); glo.push(e / 2, e / 2, e / 2, e >= 1 ? .75 : 1); } for (const i of g.index.array) idx.push(i + v); v += p.count; }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['glow', glo, 4], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(idx); return g;
};
const ribbon = (f, a, b, step, side, w, top, h, colour) => { // a bar that follows a curve; f(t, out) gives the point
  const pos = [], nor = [], col = [], glo = [], uv = [], idx = [], k = C(colour), p = V(), q = V(), r = V(); let v = 0; const n = Math.max(1, Math.round((b - a) / step)), ring = [];
  for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; f(t, p); f(t + .05, q); r.subVectors(q, p).setY(0).normalize(); const sx = -r.z, sz = r.x; ring.push([[-1, 1], [1, 1], [1, 0], [-1, 0]].map(([s, u]) => [p.x + sx * (side + s * w / 2), p.y + top - (1 - u) * h, p.z + sz * (side + s * w / 2)]).concat([[sx, sz]])); }
  for (let i = 0; i < n; i++) for (let s = 0; s < 4; s++) { const A = ring[i], D = ring[i + 1], e = (s + 1) % 4, N = [[0, 1, 0], [A[4][0], 0, A[4][1]], [0, -1, 0], [-A[4][0], 0, -A[4][1]]][s]; for (const c of [A[s], A[e], D[e], D[s]]) { pos.push(...c); nor.push(...N); const j = .94 + rnd(i, s) * .12; col.push(k.r * j, k.g * j, k.b * j); glo.push(0, 0, 0); } uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['glow', glo, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(idx); return g;
};

export async function start(canvas, {calm = false, lay, d: first = 4, onGap = () => {}} = {}) {
  const narrow = innerWidth < 860;
  const R = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'}); R.info.autoReset = false; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .3, 420), eye2 = new THREE.PerspectiveCamera(), pic = picture(R, narrow);
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(narrow ? 1024 : 2048); Object.assign(sun.shadow.camera, {left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 190}); sun.shadow.bias = -.0005; sun.shadow.normalBias = .06;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.6), torch = new THREE.PointLight(0xffc277, 0, 30, 1.5); S.add(sun, sun.target, hemi, torch);

  // one 16 x 16 speckle gives every block its pixel texture
  const tx = document.createElement('canvas'); tx.width = tx.height = 16; { const g = tx.getContext('2d'); for (let i = 0; i < 256; i++) { const x = i % 16, y = i >> 4, q = 226 + rnd(i, 1) * 20 + rnd((x >> 1) + (y >> 1) * 8, 2) * 9 - (x === 0 || y === 0 ? 8 : 0); g.fillStyle = `rgb(${q},${q},${q})`; g.fillRect(x, y, 1, 1); } }
  const map = new THREE.CanvasTexture(tx); map.magFilter = THREE.NearestFilter; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const blocks = () => skin(new THREE.MeshLambertMaterial({map, vertexColors: true}), {glow: true, block: true});
  const mat = blocks(), paint = skin(new THREE.MeshLambertMaterial({map, vertexColors: true}), {glow: true, gloss: .55}), steel = skin(new THREE.MeshLambertMaterial({map, vertexColors: true}), {glow: true, gloss: .9});
  const plain = skin(new THREE.MeshLambertMaterial({map}), {block: true}), bright = flat(new THREE.MeshBasicMaterial());
  const add = (g, m = mat, shadow = true) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = shadow; S.add(o); return o; };
  const inst = (n, g, m, shadow) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = o.receiveShadow = !!shadow; o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); S.add(o); return o; };
  const unit = new THREE.BoxGeometry(1, 1, 1), O = new THREE.Object3D(), T1 = V(), T2 = V(), T3 = V(), K = new THREE.Color();
  const setI = (m, i, x, y, z, a, b = a, c = a, rx = 0, ry = 0, rz = 0) => { O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.set(a, b, c); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };

  const land = await build(S, mat, narrow);

  /* sky, water and the sea of cloud */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), skyMat), U = skyMat.uniforms; sky.renderOrder = -1; sky.frustumCulled = false; S.add(sky);
  const bedMap = heights(), waters = [[78, 92, B + 6.35, '#0a5f9a', '#4fd6d8', -99, 126], [311, 44, 9.4, '#0e5a72', '#5cc9b8', 262, 338]].map(([d, l, y, deep, shallow, from, to]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(90, l), waterMat(y, bedMap, deep, shallow)); m.rotation.x = -Math.PI / 2; m.position.set(lineX(d), y, -d); S.add(m); m.material.uniforms.refl.value = pic.mirror.texture; return {m, y, from, to, u: m.material.uniforms}; });
  const mist = new THREE.Mesh(new THREE.PlaneGeometry(380, 106), mistMat); mist.rotation.x = -Math.PI / 2; mist.position.set(0, 12, -240); S.add(mist);

  /* track */
  for (const [a, b] of [[-40, GAP[0]], [GAP[1], 502]]) { add(ribbon(point, a, b, 1, 0, 3.7, -.34, 1.0, '#97918a')); for (const s of [-.85, .85]) add(ribbon(point, a, b, 1, s, .22, .02, .24, '#c9d3da'), steel); }
  const along = (f, t, out) => { f(t, T1); f(t + .05, T2); T2.sub(T1).normalize(); out.position.copy(T1); out.rotation.set(0, Math.atan2(-T2.x, -T2.z), 0); out.rotateX(Math.asin(clamp(T2.y, -1, 1))); };
  { const list = []; for (let d = -39; d < 501; d += 1.15) if (d < GAP[0] || d > GAP[1]) list.push(d); const m = inst(list.length, unit, plain, true); list.forEach((d, i) => { along(point, d, O); O.position.y -= .3; O.scale.set(2.7, .2, .5); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, K.set('#7a5233').multiplyScalar(.85 + rnd(i) * .3)); }); }

  /* the train */
  const INK = '#22323c', RED = '#e0452f', YEL = '#ffcb05';
  const engine = add(boxes([[0, .55, 0, 1.9, .5, 4.6, INK], [0, 1.45, -.75, 1.5, 1.45, 2.9, RED], [0, 1.45, -2.28, 1.3, 1.2, .2, INK], [0, 2.22, -.75, 1.1, .16, 2.6, YEL], [0, 2.6, -1.6, .55, .8, .55, INK], [0, 3.05, -1.6, .8, .25, .8, YEL], [0, 2.45, -.5, .5, .5, .5, YEL], [0, 1.5, 1.4, 1.95, 1.7, 1.5, RED], [0, 2.9, 1.4, 1.7, 1.1, 1.3, '#bfe9f5', .25], ...[-.85, .85].flatMap(x => [.75, 2.05].map(z => [x, 2.9, z, .22, 1.2, .22, RED])), [0, 3.58, 1.4, 2.3, .22, 2.0, INK], [0, 1.95, -2.42, .55, .5, .25, '#fff2c4', 1.6], [0, .45, -2.6, 2.1, .35, .5, YEL]]), paint);
  const wagon = c => [[0, .55, 0, 1.9, .35, 3.5, INK], [0, .85, 0, 1.9, .3, 3.4, c], [-.9, 1.3, 0, .18, .7, 3.4, c], [.9, 1.3, 0, .18, .7, 3.4, c], [0, 1.3, -1.62, 1.9, .7, .18, c], [0, 1.3, 1.62, 1.9, .7, .18, c], [0, .6, -2.1, .25, .2, .9, INK]];
  const w1 = add(boxes([...wagon('#f0e4cc'), [0, 1.35, .9, 1.5, .25, .8, '#8a5a36']]), paint), w2 = add(boxes([...wagon('#1f8c86'), [-.35, 1.5, -.7, .95, .95, .95, '#c98f55'], [-.35, 1.5, -1.19, .95, .2, .04, YEL], [.35, 1.35, .45, .8, .8, .8, '#7cc24a'], [-.4, 1.3, .95, .75, .7, .75, '#8b9196'], [.3, 2.05, .45, .5, .6, .5, '#5ff0df', 1.1]]), paint);
  // the driver has small red horns, like the name
  const rider = new THREE.Group(); const part = (l, y = 0) => { const m = new THREE.Mesh(boxes(l), mat); m.castShadow = true; m.position.y = y; rider.add(m); return m; };
  part([[0, .45, 0, .8, .95, .45, '#1c2a33'], [0, .65, -.24, .3, .3, .03, YEL], [-.2, -.1, -.3, .34, .34, .9, '#33495a'], [.2, -.1, -.3, .34, .34, .9, '#33495a']]); const head = part([[0, .4, 0, .78, .78, .78, '#e9b38a'], [0, .72, .04, .84, .26, .84, '#3a2418'], [0, .45, .38, .84, .6, .12, '#3a2418'], [-.18, .4, -.4, .14, .14, .03, '#fff'], [.18, .4, -.4, .14, .14, .03, '#fff'], [-.15, .4, -.42, .08, .14, .02, '#1c2a33'], [.15, .4, -.42, .08, .14, .02, '#1c2a33'], [-.3, .98, -.1, .18, .34, .18, RED], [.3, .98, -.1, .18, .34, .18, RED]], .95);
  const arm = part([[0, -.28, 0, .26, .8, .3, '#1c2a33'], [0, -.72, 0, .26, .2, .3, '#e9b38a']], .85); arm.position.x = .54; part([[-.54, .5, -.15, .26, .75, .3, '#1c2a33']]); rider.position.set(0, 1.55, .6); w1.add(rider);
  const wheels = []; { const g = new THREE.CylinderGeometry(.42, .42, .2, 10); g.rotateZ(Math.PI / 2); const wmAt = skin(new THREE.MeshLambertMaterial({map, color: INK}), {gloss: .5}), rim = new THREE.BoxGeometry(.24, .6, .14), rm = skin(new THREE.MeshLambertMaterial({map, color: YEL}), {gloss: .5}); for (const [car, zs] of [[engine, [-1.6, -.3, 1.4]], [w1, [-1.1, 1.1]], [w2, [-1.1, 1.1]]]) for (const z of zs) for (const x of [-.86, .86]) { const o = new THREE.Mesh(g, wmAt), b = new THREE.Mesh(rim, rm); o.position.set(x, .42, z); o.add(b); o.castShadow = true; car.add(o); wheels.push(o); } }

  /* other trains between the floating servers */
  const loops = [[[0, 1, 2, 3], '#f0e4cc', 2], [[1, 5, 0, 4], '#e0452f', 2]].map(([ids, c, n]) => { const p = ids.map(i => { const [u, h, d, r] = ISLES[i]; return V(lineX(d) + u, B + h + .75, -d); }); const curve = new THREE.CatmullRomCurve3(p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [a, a.clone().lerp(b, .5).add(V(0, 3.5, 0))]; }), true), L = curve.getLength(), f = (t, o) => curve.getPointAt(((t / L) % 1 + 1) % 1, o);
    add(ribbon(f, 0, L, 1.2, 0, 1.9, -.15, .3, '#8a5a36')); for (const s of [-.6, .6]) add(ribbon(f, 0, L, 1.2, s, .16, .02, .16, '#dfe7ec'), steel);
    return {f, L, carts: Array.from({length: n * 2}, (_, i) => { const m = add(boxes([[0, .6, 0, 1.5, .75, 2.1, [c, '#1f8c86', YEL, '#2f6fb0'][i % 4]], [0, 1, 0, 1.2, .1, 1.8, INK], [0, 1.25, 0, .55, .7, .4, ['#2f6fb0', '#d8402f', '#4b9a3a', '#f7b718'][i % 4]], [0, 1.85, 0, .55, .55, .55, '#e9b38a']])); m.userData.o = i * L / (n * 2); return m; })}; });

  /* portal surface */
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), portalMat); portal.position.set(Math.round(lineX(190)) + .5, lineY(190) + 4.6, -190.5); S.add(portal);

  /* clouds */
  const clouds = inst(150, unit, skin(new THREE.MeshLambertMaterial({emissive: 0xffffff, emissiveIntensity: .42})), false), puffs = []; for (let i = 0; i < 30; i++) for (let k = 0; k < 5; k++) puffs.push({x: rnd(i, 1) * 260 - 130 + k * 6 - 12 + rnd(i * 5 + k, 2) * 4, z: -rnd(i, 3) * 640 + 60 + rnd(i * 5 + k, 4) * 8, y: B + 48 + rnd(i, 5) * 20 + (k % 2) * 1.5, w: 7 + rnd(i * 5 + k, 6) * 9, h: 2 + rnd(i * 5 + k, 7) * 2.5, l: 6 + rnd(i * 5 + k, 8) * 8});

  /* grass that bends in the wind, and flowers standing in it */
  { const list = []; for (let i = 0; list.length < (narrow ? 1300 : 4200) && i < 30000; i++) { const d = rnd(i, 21) * 460 - 34, s = rnd(i, 22) < .5 ? -1 : 1, x = lineX(d) + s * (2.8 + rnd(i, 23) ** 1.6 * 24); if ((d > 110 && d < 346) || d > 426) continue; const g = free(x, d); if (!g || g < B + 8) continue; if (d > 54 && d < 122 && x > lineX(d) + 6) continue; if (d < 22 && x > 2 && x < 20) continue; if (d > 340 && x > lineX(d) + 6) continue; list.push([x, g, d]); }
    const pos = [], idx = []; for (let b = 0; b < 6; b++) { const a = b * 1.05 + .3, c = Math.cos(a), s = Math.sin(a), h = .62 + rnd(b, 70) * .38, r = .1 + rnd(b, 71) * .16, w = .055, o = b * 5; for (const [q, y, l] of [[-w, 0, 0], [w, 0, 0], [-w * .8, h * .55, .07], [w * .8, h * .55, .07], [0, h, .22]]) pos.push(c * (r + l) - s * q, y, s * (r + l) + c * q); idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4); }
    const tuft = new THREE.BufferGeometry(); tuft.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tuft.setIndex(idx); tuft.computeVertexNormals();
    const m = inst(list.length, tuft, skin(new THREE.MeshLambertMaterial({side: THREE.DoubleSide}), {blade: true}), false); m.receiveShadow = true; const fl = list.filter((_, i) => rnd(i, 24) < .16), f = inst(fl.length * 2, unit, plain, false);
    list.forEach(([x, g, d], i) => { setI(m, i, x, g, -d, .62 + rnd(i, 25) * .6, undefined, undefined, 0, rnd(i, 26) * 6); m.setColorAt(i, K.set(d > 300 ? i & 1 ? '#d9b04a' : '#c98f3a' : i & 1 ? '#86cf4e' : '#58aa3a')); });
    fl.forEach(([x, g, d], i) => { const h = .55 + rnd(i, 28) * .35; setI(f, i * 2, x, g + h / 2, -d, .06, h, .06); f.setColorAt(i * 2, K.set('#4b8a34')); setI(f, i * 2 + 1, x, g + h, -d, .26, .2, .26, .2, i, .15); f.setColorAt(i * 2 + 1, K.set(['#ffffff', '#ffcb05', '#ff94b6', '#e0452f'][i % 4])); }); }

  /* people */
  const walk = []; for (let i = 0; i < 12; i++) walk.push({x: PLAZA.x + .5, y: PLAZA.y, z: -PLAZA.d, r: 9.2 + rnd(i, 31) * 1.6, a: i / 12 * 6.283, v: (.1 + rnd(i, 32) * .08) * (i % 3 ? 1 : -1)}); for (let i = 0; i < 9; i++) walk.push({line: 1, x: 8.8 + rnd(i, 33) * 1.2, y: B + 16, z: -445 - rnd(i, 34) * 50, v: (i & 1 ? 1 : -1) * (.9 + rnd(i, 35))});
  const folk = inst(walk.length * 4, unit, plain, true); walk.forEach((_, i) => ['#33495a', ['#d8402f', '#2f6fb0', '#f7b718', '#1f8c86', '#f4e6c8', '#b4503a'][i % 6], '#e9b38a', ['#3a2418', '#6d4930', '#1c2a33', '#b4503a'][i % 4]].forEach((c, k) => folk.setColorAt(i * 4 + k, K.set(c))));

  /* village square that rebuilds itself */
  const NB = Math.max(...Object.values(MODES).map(m => m.length)), square = inst(NB, unit, blocks(), true); { const g = unit.clone(); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(72).fill(1), 3)); g.setAttribute('glow', new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 4)); square.geometry = g; }
  let mode = 'smp', old = [], modeAt = -9, modeBusy = true;
  const paintSquare = now => { const a = now - modeAt, list = a < .42 && old.length ? old : MODES[mode], out = list === old && old !== MODES[mode], G = square.geometry.attributes.glow; for (let i = 0; i < NB; i++) { const b = list[i]; if (!b) { setI(square, i, 0, -50, 0, 0); continue; } const u = i / list.length; let s, y = 0;
      if (out) s = 1 - clamp((a - (1 - u) * .2) / .2); else { const q = clamp((a - .42 - u * .85) / .38), e = 1 - (1 - q) ** 3; s = q ? .5 + .5 * e : 0; y = (1 - e) * 7; }
      setI(square, i, PLAZA.x + b.x + .5, PLAZA.y + b.y + .5 + y, -PLAZA.d + b.z, s); const j = .94 + rnd(i, 3) * .12; square.setColorAt(i, K.setRGB(b.c.r * j, b.c.g * j, b.c.b * j)); G.setXYZW(i, b.c.glow / 2, b.c.glow / 2, b.c.glow / 2, b.c.glow >= 1 ? .75 : 1); }
    square.instanceMatrix.needsUpdate = square.instanceColor.needsUpdate = G.needsUpdate = true; modeBusy = a < 2; };

  /* the crate in the cave */
  const crate = new THREE.Group(); crate.position.set(CRATE.x, CRATE.y + 1, -CRATE.d); S.add(crate); crate.rotation.y = 1.25;
  const trim = (w, h, l, y) => [-1, 1].flatMap(a => [-1, 1].map(b => [a * w / 2, y, b * l / 2, .5, h + .1, .5, YEL])); const P = (l, p = crate) => { const m = new THREE.Mesh(boxes(l), mat); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  P([[0, 1.5, -1.9, 6, 3, .4, '#b9733d'], [0, 1.5, 1.9, 6, 3, .4, '#b9733d'], [-2.8, 1.5, 0, .4, 3, 4, '#a5622f'], [2.8, 1.5, 0, .4, 3, 4, '#a5622f'], [0, .2, 0, 6, .4, 4, '#6d4930'], [0, 1.1, 0, 5.3, .3, 3.5, '#ffe28a', 1.6], [0, .25, 2.05, 6.3, .5, .2, '#6d4930'], [0, 2.8, 2.05, 6.3, .35, .2, '#6d4930'], ...trim(6, 3, 4.1, 1.5)]);
  const lid = new THREE.Group(); lid.position.set(0, 3.02, -2); crate.add(lid); P([[0, .5, 2, 6.2, 1, 4.2, '#c98448'], [0, 1.15, 2, 5.4, .35, 3.4, '#b9733d'], [0, .1, 4.12, 6.4, .3, .15, '#6d4930'], [0, .1, 4.2, 1.1, 1.3, .35, YEL], [0, -.1, 4.4, .35, .45, .1, INK], ...trim(6, 1, 4.1, .5).map(b => (b[2] += 2, b))], lid);
  const prizes = [[[0, 0, 0, .35, 2, .18, '#5ff0df', .5], [0, -1.05, 0, 1.2, .25, .3, YEL], [0, -1.55, 0, .3, .8, .25, '#6d4930']], [[0, 0, 0, 1.3, 1.3, 1.3, '#4fd3c8', .5], [0, 0, 0, 1.36, .3, 1.36, '#c8fff6', .6]], [[0, 0, 0, 1.5, 1, .9, '#f7b718', .25], [0, .7, 0, .35, .5, .9, '#f7b718', .25], [-.6, .7, 0, .3, .5, .9, '#f7b718', .25], [.6, .7, 0, .3, .5, .9, '#f7b718', .25], [0, 0, .47, .35, .35, .05, '#e0452f', .5]], [[0, 0, 0, 1.3, .5, 1.3, '#f0324a', .2], [0, .4, 0, 1, .4, 1, '#ffffff', .1], [0, .75, 0, .2, .4, .2, '#ffdf94', 1]], [[0, 0, 0, 1.1, 1.5, .25, '#2f6fb0', .2], [0, .1, .14, .7, .15, .05, '#fff', .5], [0, -.2, .14, .7, .15, .05, '#fff', .5]]].map((l, i) => { const m = P(l); m.scale.setScalar(.001); return m; });
  const lampRow = inst(14, unit, bright, false); for (let i = 0; i < 14; i++) { const a = i / 13 * 2.9 - 1.45; setI(lampRow, i, CRATE.x - Math.cos(a) * 6.6, CRATE.y + .35, -CRATE.d + Math.sin(a) * 6.6, .7); }
  const crateLight = new THREE.PointLight(0xffd070, 0, 26, 1.4); crateLight.position.set(CRATE.x + 1, CRATE.y + 6, -CRATE.d); S.add(crateLight);

  /* finished work: a server's logo as a floating block beside the line */
  const show = new THREE.Group(); { const d = 471; point(d, T1); const x = Math.round(T1.x - 6) + .5, y = ground(x, d); show.position.set(x, y, -d); S.add(show); P([[0, .5, 0, 4, 1, 4, '#8b9196'], [0, 2.25, 0, 2.6, 2.5, 2.6, '#a7adb1'], [0, 3.75, 0, 3.4, .5, 3.4, '#8b9196'], [0, 4.05, 0, 2.6, .12, 2.6, YEL, .6]], show); }
  const logo = new THREE.TextureLoader().load('wafflewars.png', () => { dirty = true; }); logo.colorSpace = THREE.SRGBColorSpace; logo.anisotropy = 4;
  const cube = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.2, 4.2), [.66, .66, .85, .5, 1, 1].map(k => flat(new THREE.MeshBasicMaterial({map: logo, color: C(0).setScalar(k)})))); cube.castShadow = true; show.add(cube);

  /* the missing piece of bridge */
  const gap = []; { const s = Math.floor(lineY(310) - .6); for (let d = GAP[0]; d < GAP[1]; d++) { const cx = Math.round(lineX(d)); for (let i = -2; i <= 2; i++) gap.push([cx + i + .5, s - .5, -d - .5, 1, 1, 1, rnd(d * 9 + i) < .4 ? '#a7adb1' : '#8b9196', 0]); for (let i = -1; i <= 1; i++) gap.push([cx + i * 2 + .5, s - 1.5, -d - .5, 1, 1, 1, '#5b6570', 0]); }
    for (let d = GAP[0]; d < GAP[1]; d += 1) { point(d + .5, T1); gap.push([T1.x, T1.y - .7, T1.z, 3.7, .7, 1, '#97918a', 1]); } for (let d = GAP[0] + .3; d < GAP[1]; d += 1.15) { point(d, T1); gap.push([T1.x, T1.y - .3, T1.z, 2.7, .2, .5, '#7a5233', 2]); } for (const q of [-.85, .85]) for (let d = GAP[0]; d < GAP[1]; d += 2) { point(d + 1, T1); gap.push([T1.x + q, T1.y - .1, T1.z, .22, .24, 2, '#c9d3da', 3]); } }
  const bridge = inst(gap.length, unit, plain, true); gap.forEach((g, i) => bridge.setColorAt(i, K.set(g[6]))); let fix = 0, fixTo = 0, fixDirty = true;
  const paintBridge = t => { gap.forEach((g, i) => { const order = (g[7] * .22 + (-g[2] - GAP[0]) / 10 * .5 + rnd(i, 41) * .06) / 1.3, q = clamp((fix - order) / .24), e = q * q * (3 - 2 * q), a = rnd(i, 42) * 6.283, r = 5 + rnd(i, 43) * 9, bob = Math.sin(t * 1.3 + i) * .25 * (1 - e), x = mix(g[0] + Math.cos(a) * r, g[0], e), y = mix(g[1] - 3 - rnd(i, 44) * 9, g[1], e) + Math.sin(q * Math.PI) * 3 + bob, z = mix(g[2] + Math.sin(a) * r * .7, g[2], e), w = (1 - e) * 3; setI(bridge, i, x, y, z, g[3], g[4], g[5], w * (rnd(i, 45) - .5) * 2 + (1 - e) * t * .2, w * rnd(i, 46), w * (rnd(i, 47) - .5)); }); bridge.instanceMatrix.needsUpdate = true; };
  const sig = add(boxes([[0, 2, 0, .3, 4, .3, INK], [0, 4.6, 0, .9, 1.9, .5, INK], [0, 4.1, .2, 1.1, .12, .5, INK]])); { const x = lineX(304); sig.position.set(x - 2.2, lineY(304) - .5, -304); } const lights = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, .1), new THREE.MeshBasicMaterial()); m.position.set(0, 5 - i * .8, .28); sig.add(m); return m; });

  const beam = beamMesh(); beam.position.set(0, 1.95, -2.6); beam.renderOrder = 4; engine.add(beam);

  /* birds over the daylight part of the line */
  const NF = 11, birds = inst(NF * 3, unit, skin(new THREE.MeshLambertMaterial()), false); for (let i = 0; i < NF * 3; i++) birds.setColorAt(i, K.set(i % 3 ? '#e9eef2' : '#33495a'));
  const flock = (t, d) => { point(d + 46, T3); for (let i = 0; i < NF; i++) { const a = t * .16 + i * .16 + rnd(i, 81) * .12, r = 27 + rnd(i, 82) * 7, x = T3.x + Math.cos(a) * r, z = T3.z + Math.sin(a) * r * .8, y = T3.y + 19 + rnd(i, 83) * 5 + Math.sin(t * .5 + i) * 1.2, flap = Math.sin(t * (7 + rnd(i, 84) * 2) + i * 2) * .75, yaw = -a;
    setI(birds, i * 3, x, y, z, .28, .24, 1, 0, yaw); for (const s of [-1, 1]) { const c = Math.cos(flap) * .55 * s; setI(birds, i * 3 + (s > 0 ? 1 : 2), x + Math.cos(yaw) * c, y + Math.sin(flap) * .55, z - Math.sin(yaw) * c, 1.1, .08, .5, 0, yaw, flap * s); } } birds.instanceMatrix.needsUpdate = true; };

  /* small flying pieces: smoke, sparks, prizes, fireworks */
  const NP = 420, bits = inst(NP, unit, bright, false), pool = Array.from({length: NP}, () => ({l: 0})); let nextBit = 0; const spawn = o => { Object.assign(pool[nextBit], {g: 0, drag: 0, grow: 0, s: .3, m: 1}, o, {l: o.life, max: o.life, k: C(o.c).multiplyScalar(o.hot || 1)}); nextBit = (nextBit + 1) % NP; };
  for (let i = 0; i < NP; i++) setI(bits, i, 0, -99, 0, 0);
  const NS = 64, puff = smokeMesh(NS), steam = Array.from({length: NS}, () => ({a: 1, x: 0, y: -99, z: 0})); let nextPuff = 0, flash = 0; S.add(puff.m);
  /* drifting air: petals, dust, motes, leaves, snow */
  const NA = narrow ? 120 : 240, air = inst(NA, unit, bright, false), A = Array.from({length: NA}, (_, i) => V(rnd(i, 51) * 60, rnd(i, 52) * 34, rnd(i, 53) * 60));
  const AIR = d => d < 52 ? ['#ffb3cb', .2, 1.5, .7] : d < 118 ? ['#fffbe0', .09, .3, 1] : d < 191 ? ['#ffce7a', .07, -.35, .5] : d < 288 ? ['#8ff5e6', .13, -.8, .6] : d < 345 ? ['#ffe2b8', .08, .2, 2.4] : d < 430 ? ['#f2a531', .24, 1.7, 1.4] : ['#ffffff', .17, 2.4, .6]; let airKind = '';

  /* ---------- running ---------- */
  const st = {t: 0, d: first, to: first, v: 0, crate: 0, crateTo: 0, end: false, lay, shift: null, fps: 0}; let W = 1, H = 1, dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt((narrow ? 1.1e6 : 2.3e6) / (innerWidth * innerHeight))), look = [0, 0], lookTo = [0, 0], smoke = 0, boomT = 1, burst = false;
  const size = () => { W = innerWidth; H = innerHeight; R.setPixelRatio(dpr); R.setSize(W, H, false); pic.size(Math.max(2, W * dpr | 0), Math.max(2, H * dpr | 0)); cam.aspect = W / H; dirty = true; }; let dirty = true, turn = 0;
  if (!calm) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') lookTo = [e.clientX / W - .5, e.clientY / H - .5]; }, {passive: true});
  const env = {top: C(0), mid: C(0), hor: C(0), tint: C(0), sun: C(0), hs: C(0), hg: C(0), dir: V(0, 1, 0)}, cp = V(), ct = V(), side = V(), fwd = V(), sunAt = V();
  const frame = (dt, still) => {
    const t = st.t;
    // distance: eased towards the scroll position, and held at the broken bridge until it is whole again
    let goal = st.to; if (goal > 304 && !fixTo && (st.d > 270 || still)) { fixTo = 1; onGap(); } if (fix < .97 && st.d < 303 && goal > 302) goal = 302; const was = st.d;
    if (still) { st.d = st.to; fix = fixTo; } else { st.d += clamp((goal - st.d) * (1 - Math.exp(-dt * 3)), -130 * dt, 130 * dt); } if (Math.abs(st.d - st.to) < .002) st.d = st.to; st.v = dt ? (st.d - was) / dt : 0; const d = st.d, speed = clamp(Math.abs(st.v) / 30);

    [[engine, 0], [w1, 4.8], [w2, 9.1]].forEach(([m, o], i) => { along(point, d - o, m); m.position.y += still ? 0 : Math.abs(Math.sin(t * (5 + speed * 16) + i * 1.7)) * (.025 + speed * .06); if (!still) m.rotateZ(Math.sin(t * 2.1 + i * 1.3) * (.006 + speed * .02)); });
    for (const w of wheels) w.rotation.x = -d / .42; head.rotation.set(Math.sin(t * .9) * .06, Math.sin(t * .55) * .45, 0); arm.rotation.set(0, 0, st.end || d < 12 ? 2.5 + Math.sin(t * 8) * .35 : .1); if (still) { arm.rotation.z = .1; head.rotation.set(0, .3, 0); }

    // camera
    { const [a, b, k] = span(CAM, d, q => q[0]), L = i => j => mix(a[i][j], b[i][j], k), p = L(1), q = L(2); const put = (v, al, sd, up) => { point(d + al, v); point(d + al + .5, T2); fwd.subVectors(T2, v).setY(0).normalize(); v.x += -fwd.z * sd; v.z += fwd.x * sd; v.y = lineY(mix(d, d + al, .5)) + up; };
      const far = H > W ? 1.18 : 1; put(cp, p(0) * far, p(1) * (H > W ? .8 : 1), p(2) * far); put(ct, q(0), q(1), q(2)); const cave = d > 112 && d < 196; if (!cave) { const g = ground(cp.x, -cp.z) + 2.2; if (cp.y < g) cp.y = g; }
      look[0] += (lookTo[0] - look[0]) * (1 - Math.exp(-dt * 3)); look[1] += (lookTo[1] - look[1]) * (1 - Math.exp(-dt * 3)); point(d, T1); side.subVectors(ct, cp).setY(0).normalize(); cp.x += side.z * look[0] * -2.4; cp.z += side.x * look[0] * 2.4; cp.y -= look[1] * 1.6; if (!still) cp.y += Math.sin(t * .5) * .18;
      cam.position.copy(cp); cam.lookAt(ct); const f = mix(a[3], b[3], k); cam.fov = H > W ? Math.min(72, f * 1.42) : f + speed * 4; const s = st.lay; if (!st.shift || still) st.shift = {...s}; else for (const k of ['x', 'y']) st.shift[k] += (s[k] - st.shift[k]) * (1 - Math.exp(-dt * 2.6)); cam.setViewOffset(W, H, (.5 - st.shift.x) * W, (.5 - st.shift.y) * H, W, H); cam.updateProjectionMatrix(); }

    // light: sky, haze, water and sun all read the same values
    const cd = -cp.z, [a, b, k] = span(ENV, cd, q => q.d), n = c => mix(a[c], b[c], k); { for (const c of ['top', 'mid', 'hor', 'sun', 'hs', 'hg', 'tint']) env[c].copy(a[c]).lerp(b[c], k); env.dir.copy(a.dir).lerp(b.dir, k).normalize();
      sk.sTop.value.copy(env.top); sk.sMid.value.copy(env.mid); sk.sHor.value.copy(env.hor); sk.sSun.value.copy(env.sun); sk.sDir.value.copy(env.dir); sk.sAmt.value = clamp(n('si') / 3.6); sk.hFar.value = n('far'); sk.hY.value = lineY(cd + 20) - 7; sk.uT.value = t; sk.uGlow.value = n('glow'); U.stars.value = n('stars'); U.aur.value = n('aur'); U.veil.value = n('veil'); sky.position.copy(cp);
      sun.color.copy(env.sun); sun.intensity = n('si'); hemi.color.copy(env.hs); hemi.groundColor.copy(env.hg); flash *= Math.exp(-dt * 5); hemi.intensity = n('hi') + flash; beam.material.uniforms.pow_.value = clamp(n('glow') - .2, 0, 1);
      point(d + 14, sunAt); sunAt.set(Math.round(sunAt.x / 2) * 2, Math.round(sunAt.y / 2) * 2, Math.round(sunAt.z / 2) * 2); sun.target.position.copy(sunAt); sun.position.copy(sunAt).addScaledVector(env.dir, 90);
      point(d + 5, torch.position); torch.position.y += 4; torch.intensity = clamp(n('glow') - .7) * 110; clouds.material.color.copy(env.sun).lerp(K.set('#ffffff'), .5); clouds.material.emissive.copy(env.mid).lerp(env.hor, .5); clouds.visible = !(cd > 124 && cd < 190) && cd < 436;
      const lit = clamp(.12 + n('si') * .24, .2, 1); for (const w of waters) { w.m.visible = cd > w.from - 60 && cd < w.to; w.u.lit.value = lit; } mist.visible = cd > 150 && cd < 300; puff.m.material.uniforms.lit.value = clamp(.22 + n('si') * .2, .25, 1);
      pic.ray.k.value = n('rays'); pic.mix.cool.value.copy(env.tint); pic.mix.rush.value = still ? 0 : sm(.35, 1, speed) * .8; pic.mix.warp.value = still ? 0 : Math.exp(-(((cd - 190) / 4.5) ** 2)) * .8; }
    for (const m of land) m.visible = m.userData.d[1] > cd - 34 && m.userData.d[0] < cd + sk.hFar.value + 6;
    birds.visible = (cd < 108 || (cd > 284 && cd < 425)); if (birds.visible) flock(t, d);

    // moving parts
    show.visible = cd > 380; cube.scale.setScalar(Math.max(.001, 1 - sm(462, 470, d))); cube.position.y = 7.8 + (still ? 0 : Math.sin(t * 1.1) * .3); cube.rotation.y = still ? .5 : .5 + t * .45;
    for (const l of loops) for (const c of l.carts) { c.visible = cd > 180 && cd < 300; if (c.visible) along(l.f, c.userData.o + t * 5.5, c); }
    if (cd < 300 || !clouds.userData.set) { clouds.userData.set = 1; puffs.forEach((p, i) => setI(clouds, i, ((p.x + t * 1.1 + 130) % 260 + 260) % 260 - 130, p.y, p.z, p.w, p.h, p.l)); clouds.instanceMatrix.needsUpdate = true; }
    if (d < 130 || d > 425) { walk.forEach((w, i) => { let x, z, r; if (w.line) { const q = Math.abs(((w.z + w.v * t + 445) % 100 + 100) % 100 - 50); z = -445 - q; x = w.x; r = (((w.z + w.v * t + 445) % 100 + 100) % 100 < 50) === (w.v > 0) ? 0 : Math.PI; } else { const a = w.a + w.v * t; x = w.x + Math.cos(a) * w.r; z = w.z + Math.sin(a) * w.r; r = -a + (w.v > 0 ? 0 : Math.PI); } const y = w.y + Math.abs(Math.sin(t * 6 + i)) * .12; setI(folk, i * 4, x, y + .4, z, .5, .8, .35, 0, r); setI(folk, i * 4 + 1, x, y + 1.15, z, .75, .8, .42, 0, r); setI(folk, i * 4 + 2, x, y + 1.85, z, .62, .6, .6, 0, r); setI(folk, i * 4 + 3, x, y + 2.18, z, .68, .2, .66, 0, r); }); folk.instanceMatrix.needsUpdate = true; }
    if (modeBusy || still) paintSquare(still ? 1e3 + modeAt : t);
    if (!still && fixTo !== fix) { fix = fixTo ? Math.min(1, fix + dt * .62) : Math.max(0, fix - dt * .9); fixDirty = true; } if (fixDirty || still || (fix < 1 && d > 250 && d < 345)) { paintBridge(still ? 0 : t); fixDirty = false; }
    lights[0].material.color.set(fix > .97 ? '#4a1a16' : Math.sin(t * 6) > 0 || still ? '#ff4a33' : '#8a2a20'); lights[1].material.color.set(fix > .97 ? '#4dff9a' : '#123a26');
    st.crate += ((st.crateTo) - st.crate) * (still ? 1 : 1 - Math.exp(-dt * (st.crateTo ? 1.6 : 4))); const lit = st.crate * 1.6, op = sm(.55, .95, st.crate); lid.rotation.x = -op * 1.95; crateLight.intensity = op * 80; for (let i = 0; i < 14; i++) { const on = Math.abs(i - 6.5) / 6.5 > 1 - lit; lampRow.setColorAt(i, K.set(on ? '#ffc75a' : '#5a3a22').multiplyScalar(on ? 3 : 1)); } lampRow.instanceColor.needsUpdate = true;
    prizes.forEach((m, i) => { const q = sm(.6 + i * .05, .8 + i * .05, st.crate), a = t * .6 + i * 1.257; m.scale.setScalar(Math.max(.001, q * .95)); m.position.set(Math.cos(a) * 3.1 * q, 2 + q * (4 + Math.sin(t * 1.4 + i * 2) * .5), Math.sin(a) * 2.3 * q); m.rotation.y = t * 1.2 + i; }); if (op > .3 && !burst && !still) { burst = true; for (let i = 0; i < 70; i++) { const a = rnd(i, 61) * 6.283; spawn({x: CRATE.x, y: CRATE.y + 4, z: -CRATE.d, vx: Math.cos(a) * (2 + rnd(i, 62) * 5), vy: 7 + rnd(i, 63) * 9, vz: Math.sin(a) * (2 + rnd(i, 64) * 5), g: 15, life: 1.3 + rnd(i, 65), s: .16 + rnd(i, 66) * .18, c: ['#ffcb05', '#5ff0df', '#ffffff', '#ff7a2e'][i % 4], hot: 3}); } } if (st.crateTo === 0) burst = false;

    if (!still) { // flying pieces
      smoke -= dt * (4 + speed * 14); if (smoke < 0) { smoke = 1; engine.localToWorld(T1.set(0, 3.3, -1.6)); Object.assign(steam[nextPuff], {a: 0, x: T1.x, y: T1.y, z: T1.z, vx: .5 + Math.random() * .4, vy: 2.6 + Math.random(), life: 2.6 + Math.random() * 1.2, seed: Math.random()}); nextPuff = (nextPuff + 1) % NS; }
      steam.forEach((p, i) => { if (p.a < 1) { p.a = Math.min(1, p.a + dt / p.life); p.vy *= 1 - dt * .55; p.x += p.vx * dt; p.y += p.vy * dt; p.z += .6 * dt; } puff.a.setXYZW(i, p.x, p.y, p.z, .35 + 1.9 * Math.sqrt(p.a)); puff.b.setXY(i, p.a, p.seed || 0); }); puff.a.needsUpdate = puff.b.needsUpdate = true;
      if (st.end && d > 466) { boomT -= dt; if (boomT < 0) { boomT = .8 + Math.random() * .8; const x = (Math.random() < .5 ? -1 : 1) * (11 + Math.random() * 22), y = B + 36 + Math.random() * 13, z = -520 - Math.random() * 14, c = ['#ffcb05', '#ff5a48', '#5ff0df', '#ffffff', '#ff94b6'][Math.random() * 5 | 0]; for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283, b = Math.acos(Math.random() * 2 - 1), v = 9 + Math.random() * 3; spawn({x, y, z, vx: Math.sin(b) * Math.cos(a) * v, vy: Math.cos(b) * v, vz: Math.sin(b) * Math.sin(a) * v, g: 4.5, drag: .9, life: 1.3 + Math.random() * .7, s: .5, c: i % 5 ? c : '#ffffff', hot: 5}); } flash = .9; } }
      pool.forEach((p, i) => { if (p.l <= 0) return; p.l -= dt; if (p.l <= 0) { setI(bits, i, 0, -99, 0, 0); return; } const e = 1 - p.drag * dt; p.vx *= e; p.vz *= e; p.vy = p.vy * e - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const a = 1 - p.l / p.max, s = (p.s + p.grow * a) * (a > .6 ? (1 - a) / .4 : 1); setI(bits, i, p.x, p.y, p.z, s, s, s, p.grow ? 0 : a * 5, p.grow ? a : a * 7); bits.setColorAt(i, p.k); }); bits.instanceMatrix.needsUpdate = bits.instanceColor.needsUpdate = true;
      const [c, s, fall, drift] = AIR(cd); if (c !== airKind) { airKind = c; for (let i = 0; i < NA; i++) air.setColorAt(i, K.set(c)); air.instanceColor.needsUpdate = true; }
      const wrap = (v, c, n) => ((v - c) % n + n * 1.5) % n - n / 2 + c; A.forEach((p, i) => { p.y -= fall * dt * (.6 + rnd(i, 54) * .8); p.x += drift * dt * (.5 + rnd(i, 55)) + Math.sin(t + i) * .01; const x = wrap(p.x, cp.x, 60), y = wrap(p.y, cp.y + 3, 34), z = wrap(p.z, cp.z - 16, 60); setI(air, i, x, y, z, s, s * (s > .18 ? .3 : 1), s, t * (.5 + rnd(i, 56)) + i, i, t * .7 + i); }); air.instanceMatrix.needsUpdate = true;
    } else air.visible = false;
    R.info.reset(); const lake = waters.find(w => cd > w.from && cd < w.to);
    if (lake) { mirrorCamera(eye2, cam, lake.y, lake.u.tm.value); const hide = [...waters.map(w => w.m), puff.m, beam], was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; }); R.shadowMap.autoUpdate = false; R.setRenderTarget(pic.mirror); R.render(S, eye2); hide.forEach((o, i) => { o.visible = was[i]; }); }
    R.shadowMap.autoUpdate = sun.intensity > .05 && (still || !(++turn & 1) || !sun.shadow.map); // shadows are redrawn every second frame
    pic.render(S, cam, sun);
  };
  let last = performance.now(), slow = .016, seen = 0;
  const loop = now => { requestAnimationFrame(loop); if (document.hidden || document.documentElement.classList.contains('watching')) { last = now; return; } const real = Math.min(.1, (now - last) / 1000); last = now;
    if (calm) { if (dirty || st.d !== st.to) { dirty = false; frame(0, true); } return; }
    st.t += real; frame(real); if (real < .09 && ++seen > 40) { slow = mix(slow, real, .06); if (slow > .027 && dpr > .75) { dpr = Math.max(.75, dpr * .84); slow = .018; seen = 0; size(); } } };
  size(); addEventListener('resize', size); R.setRenderTarget(pic.main); R.compile(S, cam); frame(0, calm); requestAnimationFrame(loop);
  return {st, touch() { dirty = true; }, mode(k) { if (k === mode) return; old = MODES[mode]; mode = k; modeAt = st.t; modeBusy = true; dirty = true; }, repair(on) { fixTo = on ? 1 : 0; dirty = true; }, fixed: () => !!fixTo,
    skip(s = 2) { for (let i = 0; i < s * 30; i++) { st.t += 1 / 30; frame(1 / 30); } }, blocked(d) { st.d = st.to = d; fixTo = fix = 1; frame(0); let n = 0; for (const x of [-.4, .4]) for (const y of [-.4, .4]) for (const z of [-.4, .4]) n += solid(cp.x + x, cp.y + y, cp.z + z); return n; }, pic, R, info: () => ({d: st.d, dpr, ms: slow * 1000, calls: R.info.render.calls, tris: R.info.render.triangles})};
}
