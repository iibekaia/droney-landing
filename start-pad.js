// The simulator's start pad, ported from its src/app/sim/scenery/ground/start-pad.ts: a folding landing pad of orange
// cloth on a hoop, with an H, the points of the compass and the name. Painted on canvases, so there are no files to load.
import * as THREE from './assets/vendor/three.module.js';

/** Radius in meters, as in the simulator. */
export const PAD_RADIUS = .65;
const THICK = .016;
/** The viewer's lights are brighter than the simulator's sun: this keeps the cloth its own orange under them. */
const SHADE = new THREE.Color().setScalar(.42);
const ORANGE = '#f4560f', BLACK = '#1d1e20';
/** Half the side of the picture in pixels, which is the pad's radius. */
const R = 512;
/** Radii in the picture: the black ring, and the outer band with the points of the compass. */
const RING = { inner: 330, outer: 386 }, BAND = 484;

/** Its top is at y = 0 and north at -Z, so the H reads from behind a drone that faces that way. */
export function buildStartPad(maxAnisotropy) {
 const map = new THREE.CanvasTexture(paint()), bumpMap = new THREE.CanvasTexture(creases());
 map.colorSpace = THREE.SRGBColorSpace;
 map.anisotropy = bumpMap.anisotropy = maxAnisotropy;
 const top = new THREE.Mesh(new THREE.CircleGeometry(PAD_RADIUS, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 3, roughness: .85, envMapIntensity: .3, color: SHADE, toneMapped: false }));
 const hoop = new THREE.Mesh(new THREE.TorusGeometry(PAD_RADIUS, THICK / 2, 8, 128).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: BLACK, roughness: .7 }));
 hoop.position.y = -THICK / 2;
 top.receiveShadow = true;
 return new THREE.Group().add(top, hoop);
}

/** The same numbers every time, so the wear looks the same on each visit. */
function random(seed) {
 return () => { seed = Math.imul(1664525, seed) + 1013904223 | 0; return (seed >>> 0) / 4294967296; };
}

/** A square canvas with (0, 0) in its middle. */
function sheet(fill) {
 const canvas = document.createElement('canvas');
 canvas.width = canvas.height = 2 * R;
 const g = canvas.getContext('2d');
 g.fillStyle = fill;
 g.fillRect(0, 0, 2 * R, 2 * R);
 g.translate(R, R);
 return g;
}

function paint() {
 const g = sheet(BLACK), top = -Math.PI / 2;
 const disc = (r, color) => { g.fillStyle = color; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); };
 disc(BAND, ORANGE);
 g.textAlign = 'center';
 g.textBaseline = 'middle';
 ['N', 'E', 'S', 'W'].forEach((letter, k) => {
  g.save();
  g.rotate(k * Math.PI / 2);
  // A black gap in the band, with an arrow and its letter in it.
  g.fillStyle = BLACK;
  g.beginPath();
  g.arc(0, 0, BAND + 4, top - .13, top + .13);
  g.arc(0, 0, RING.outer - 4, top + .16, top - .16, true);
  g.fill();
  g.fillStyle = ORANGE;
  g.beginPath();
  g.moveTo(0, -BAND);
  g.lineTo(50, -RING.outer - 6);
  g.lineTo(-50, -RING.outer - 6);
  g.fill();
  g.fillStyle = BLACK;
  g.font = '900 44px Arial, sans-serif';
  g.fillText(letter, 0, -RING.outer - 27);
  g.restore();
 });
 // The name along the edge, between two points of the compass on either side.
 g.fillStyle = BLACK;
 g.font = '900 52px Arial, sans-serif';
 const name = 'DRONEY', step = .098;
 for (const middle of [Math.PI / 4, Math.PI * 1.25]) [...name].forEach((letter, i) => {
  g.save();
  g.rotate(middle + (i - (name.length - 1) / 2) * step);
  g.fillText(letter, 0, -(RING.outer + BAND) / 2);
  g.restore();
 });
 disc(RING.outer, BLACK);
 disc(RING.inner, ORANGE);
 g.fillStyle = BLACK;
 g.fillRect(-155, -185, 88, 370);
 g.fillRect(67, -185, 88, 370);
 g.fillRect(-100, -44, 200, 88);
 // Dust and scuffs from use.
 const rnd = random(53);
 for (let i = 0; i < 1400; i++) {
  const a = rnd() * Math.PI * 2, r = R * Math.sqrt(rnd());
  g.fillStyle = rnd() < .6 ? `rgba(160,142,112,${.05 + rnd() * .12})` : `rgba(20,16,12,${.04 + rnd() * .08})`;
  g.beginPath();
  g.ellipse(Math.cos(a) * r, Math.sin(a) * r, 1 + rnd() * 6, 1 + rnd() * 2.5, rnd() * Math.PI, 0, Math.PI * 2);
  g.fill();
 }
 return g.canvas;
}

/** Heights of the cloth: the creases it is folded up along, and slack waves between them. */
function creases() {
 const g = sheet('#808080'), rnd = random(97);
 for (let i = 0; i < 26; i++) {
  const x = (rnd() - .5) * 2 * R, y = (rnd() - .5) * 2 * R, r = 90 + rnd() * 170;
  const wave = g.createRadialGradient(x, y, 0, x, y, r), shade = rnd() < .5 ? '255,255,255' : '0,0,0';
  wave.addColorStop(0, `rgba(${shade},.16)`);
  wave.addColorStop(1, `rgba(${shade},0)`);
  g.fillStyle = wave;
  g.fillRect(-R, -R, 2 * R, 2 * R);
 }
 g.filter = 'blur(2px)';
 g.lineWidth = 5;
 for (const [turn, shade] of [[.32, 'rgba(255,255,255,.4)'], [.32 + Math.PI / 2, 'rgba(0,0,0,.4)']]) {
  g.save();
  g.rotate(turn);
  g.strokeStyle = shade;
  g.beginPath();
  g.moveTo(-R, 0);
  g.lineTo(R, 0);
  g.stroke();
  g.restore();
 }
 return g.canvas;
}
