// The character: an original cartoon island voyager, built entirely from code.
// She is drawn from a set of joint positions, so the same figure works as a
// free-standing puppet and as a costume stretched over a real person.
import * as THREE from 'three';
import type { FaceState } from './tracker';
import { RiggedModel } from './rigged';

export type HairStyle = 'waves' | 'cards' | 'topknot' | 'mop' | 'sleek' | 'puffs' | 'long' | 'ponytail' | 'braids' | 'bob' | 'none';
export type Outfit = 'voyager' | 'wrap' | 'sundress' | 'gown' | 'natural' | 'dress' | 'shorts';
export type Accessory = 'none' | 'flower' | 'crown' | 'starfish' | 'bow';
export type Prop = 'oar' | 'spear' | 'lantern' | 'none';
export type Body = 'voyager' | 'mighty' | 'little' | 'star' | 'rooster' | 'piglet' | 'realistic' | 'little3d';

export interface Look {
  body: Body; skin: string; hairStyle: HairStyle; hairColor: string; eyeColor: string;
  outfit: Outfit; topColor: string; bottomColor: string;
  accessory: Accessory; accentColor: string; prop: Prop;
  beard: 'none' | 'curly'; companion: 'none' | 'owl';
}

export const DEFAULT_LOOK: Look = {
  body: 'voyager', skin: '#b47650', hairStyle: 'waves', hairColor: '#21150f', eyeColor: '#4a2c1a',
  outfit: 'voyager', topColor: '#ff7a59', bottomColor: '#f1e2c2',
  accessory: 'flower', accentColor: '#f2b134', prop: 'oar', beard: 'none', companion: 'none',
};

/** The ready-made characters at the top of Dress up. Each is a whole look; any part can be changed afterwards. */
export const CHARACTERS: { id: Body; label: string; look: Look }[] = [
  { id: 'voyager', label: 'Island voyager', look: { ...DEFAULT_LOOK } },
  { id: 'mighty', label: 'Mighty islander', look: {
    body: 'mighty', skin: '#8f5b3b', hairStyle: 'topknot', hairColor: '#1b120d', eyeColor: '#3b2416', outfit: 'wrap',
    topColor: '#1f4fb0', bottomColor: '#1f4fb0', accessory: 'none', accentColor: '#c9a26a', prop: 'spear', beard: 'curly', companion: 'none' } },
  { id: 'little', label: 'Little islander', look: {
    body: 'little', skin: '#bd7a48', hairStyle: 'mop', hairColor: '#24160f', eyeColor: '#4a2c1a', outfit: 'sundress',
    topColor: '#ffd23c', bottomColor: '#ffd23c', accessory: 'flower', accentColor: '#ff6a3d', prop: 'none', beard: 'none', companion: 'none' } },
  { id: 'star', label: 'Star navigator', look: {
    body: 'star', skin: '#a8694a', hairStyle: 'sleek', hairColor: '#17100c', eyeColor: '#3a2a1a', outfit: 'gown',
    topColor: '#1a2a64', bottomColor: '#1a2a64', accessory: 'crown', accentColor: '#e9b949', prop: 'lantern', beard: 'none', companion: 'owl' } },
  { id: 'rooster', label: 'Rooster pal', look: {
    body: 'rooster', skin: '#fff8ea', hairStyle: 'none', hairColor: '#21150f', eyeColor: '#2a1a10', outfit: 'natural',
    topColor: '#f0b23c', bottomColor: '#1d8f8a', accessory: 'none', accentColor: '#2f62c4', prop: 'none', beard: 'none', companion: 'none' } },
  // A realistic 3D model (made with Meshy from photo-style reference images of an original young woman).
  { id: 'realistic', label: 'Realistic islander', look: {
    ...DEFAULT_LOOK, body: 'realistic', hairStyle: 'none', outfit: 'natural', accessory: 'none', prop: 'none' } },
  // The little islander as a detailed 3D cartoon model (made with Meshy from a 3D-style redraw of her turnaround).
  { id: 'little3d', label: 'Detailed little islander', look: {
    ...DEFAULT_LOOK, body: 'little3d', hairStyle: 'none', outfit: 'natural', accessory: 'none', prop: 'none' } },
  { id: 'piglet', label: 'Piglet pal', look: {
    body: 'piglet', skin: '#f9b3a6', hairStyle: 'none', hairColor: '#7a4638', eyeColor: '#5a2f1c', outfit: 'natural',
    topColor: '#cf9379', bottomColor: '#f9b3a6', accessory: 'none', accentColor: '#ff7a59', prop: 'none', beard: 'none', companion: 'none' } },
];

export const PALETTE = {
  skin: ['#f6d3b8', '#e8b48c', '#c98a5e', '#b47650', '#a0673f', '#8f5b3b', '#6f4428', '#fbf1dc', '#f6b3bd'],
  hair: ['#21150f', '#5b3520', '#a8572a', '#e0b060', '#d94f70', '#3f7fd9', '#7a4fd0'],
  eyes: ['#4a2c1a', '#2f7d4f', '#2f6fb5', '#7a5cc0'],
  cloth: ['#ff7a59', '#f2b134', '#f1e2c2', '#d4513a', '#1fa8a0', '#f2c14e', '#e0456b', '#4f7fe0', '#7ac74f', '#9a5fd6'],
};

/**
 * Body proportions in scene units for puppet mode. These are the current character's
 * measurements: they are swapped in from BODIES whenever the character changes, and the
 * rig, camera framing and effects all read them from here.
 */
export const P = {
  headR: 0.235, torso: 0.46, neck: 0.07, shoulderHalf: 0.17, hipHalf: 0.1,
  upperArm: 0.27, foreArm: 0.25, hand: 0.09,
  upperLeg: 0.36, lowerLeg: 0.34, foot: 0.17, ankleH: 0.06,
};

// Torso silhouettes as (radius, height) pairs from the hips up, in torso units (0.52 tall).
const FIGURE = [[0.001, -0.03], [0.13, -0.02], [0.152, 0.03], [0.14, 0.12], [0.127, 0.2], [0.14, 0.29], [0.166, 0.37],
  [0.176, 0.43], [0.18, 0.475], [0.15, 0.52], [0.08, 0.548], [0.001, 0.555]];
// The star navigator: a longer, slimmer waist and a soft bust under square shoulders.
const STAR_FIGURE = [[0.001, -0.03], [0.125, -0.02], [0.146, 0.03], [0.134, 0.11], [0.116, 0.19], [0.112, 0.25], [0.126, 0.32],
  [0.152, 0.385], [0.164, 0.43], [0.178, 0.475], [0.15, 0.52], [0.08, 0.548], [0.001, 0.555]];
// The mighty islander: a wide round middle, a broad chest and sloping shoulders that run straight into the head.
const BARREL = [[0.001, -0.03], [0.15, -0.025], [0.178, 0.03], [0.19, 0.1], [0.192, 0.18], [0.187, 0.26], [0.181, 0.33],
  [0.182, 0.4], [0.181, 0.45], [0.174, 0.49], [0.152, 0.525], [0.11, 0.556], [0.06, 0.582], [0.001, 0.592]];
const TODDLER = [[0.001, -0.03], [0.14, -0.02], [0.176, 0.05], [0.19, 0.15], [0.186, 0.26], [0.174, 0.36], [0.165, 0.44],
  [0.155, 0.49], [0.125, 0.525], [0.07, 0.55], [0.001, 0.56]];
const BIRD = [[0.001, -0.07], [0.14, -0.06], [0.178, 0.0], [0.17, 0.1], [0.168, 0.2], [0.185, 0.3], [0.2, 0.38],
  [0.195, 0.45], [0.16, 0.5], [0.1, 0.54], [0.001, 0.555]];
// A pear: narrow shoulders, a big round belly, and a rounded bottom that hangs below the hip joints.
const PIG = [[0.001, -0.175], [0.08, -0.168], [0.15, -0.14], [0.21, -0.085], [0.25, -0.01], [0.267, 0.08], [0.265, 0.17],
  [0.245, 0.27], [0.215, 0.36], [0.18, 0.44], [0.15, 0.5], [0.085, 0.545], [0.001, 0.555]];
/** Front-to-back depth of the piglet's body relative to its width (the people are flatter). */
const PIG_DEPTH = 0.92;

interface BodySpec {
  p: typeof P;
  /** Limb thickness multiplier. */ bulk: number;
  /** Pelvis and skirt width multiplier. */ hips: number;
  profile: number[][];
  species: 'human' | 'bird' | 'pig';
  /** Eye size and spacing in head radii, resting lid angles, and eye width. `wing` adds an eyeliner flick. */
  eye: { re: number; ex: number; open: number; lower: number; sx: number; wing: boolean };
  /** Brow thickness (0 hides the brows) and nose size, relative to the voyager's. */
  brow: number; nose: number;
}
/** Characters that are rigged 3D models loaded from files rather than built from shapes. */
const MODEL_FILES: Partial<Record<Body, { model: string; face: string | null; name: string; toon?: boolean; armClear?: number; upperView?: number }>> = {
  realistic: { model: 'islander-rigged.glb', face: 'islander-face.json', name: 'realistic character' },
  little3d: { model: 'little-rigged.glb', face: 'little-face.json', name: 'detailed little islander', toon: true, armClear: 28,
    // Her skeleton's hips sit high, at the tummy, so the upper-body view reaches further down to show her dress.
    upperView: 1.3 },
};

const BODIES: Record<Body, BodySpec> = {
  little3d: { p: { headR: 0.25, torso: 0.38, neck: 0.045, shoulderHalf: 0.13, hipHalf: 0.095, upperArm: 0.17, foreArm: 0.15, hand: 0.075,
    upperLeg: 0.2, lowerLeg: 0.18, foot: 0.12, ankleH: 0.04 }, bulk: 1, hips: 1, profile: FIGURE, species: 'human',
    eye: { re: 0.2, ex: 0.4, open: -0.78, lower: -2.15, sx: 1.2, wing: true }, brow: 1, nose: 1 },
  realistic: { p: { headR: 0.11, torso: 0.5, neck: 0.08, shoulderHalf: 0.19, hipHalf: 0.09, upperArm: 0.28, foreArm: 0.25, hand: 0.08,
    upperLeg: 0.42, lowerLeg: 0.4, foot: 0.2, ankleH: 0.07 }, bulk: 1, hips: 1, profile: FIGURE, species: 'human',
    eye: { re: 0.2, ex: 0.4, open: -0.78, lower: -2.15, sx: 1.2, wing: true }, brow: 1, nose: 1 },
  voyager: { p: { ...P }, bulk: 1, hips: 1, profile: FIGURE, species: 'human',
    eye: { re: 0.2, ex: 0.4, open: -0.78, lower: -2.15, sx: 1.2, wing: true }, brow: 1, nose: 1 },
  mighty: { p: { headR: 0.245, torso: 0.6, neck: 0.03, shoulderHalf: 0.33, hipHalf: 0.16, upperArm: 0.27, foreArm: 0.24, hand: 0.12,
    upperLeg: 0.34, lowerLeg: 0.31, foot: 0.2, ankleH: 0.07 }, bulk: 1.8, hips: 1.45, profile: BARREL, species: 'human',
    eye: { re: 0.18, ex: 0.4, open: -0.9, lower: -2.35, sx: 1.1, wing: false }, brow: 1.3, nose: 1.6 },
  little: { p: { headR: 0.25, torso: 0.38, neck: 0.045, shoulderHalf: 0.13, hipHalf: 0.095, upperArm: 0.17, foreArm: 0.15, hand: 0.075,
    upperLeg: 0.2, lowerLeg: 0.18, foot: 0.12, ankleH: 0.05 }, bulk: 1.3, hips: 0.9, profile: TODDLER, species: 'human',
    eye: { re: 0.25, ex: 0.42, open: -1.1, lower: -2.5, sx: 1.0, wing: false }, brow: 0.45, nose: 0.7 },
  star: { p: { headR: 0.205, torso: 0.46, neck: 0.085, shoulderHalf: 0.15, hipHalf: 0.09, upperArm: 0.27, foreArm: 0.25, hand: 0.085,
    upperLeg: 0.44, lowerLeg: 0.42, foot: 0.15, ankleH: 0.06 }, bulk: 0.86, hips: 0.92, profile: STAR_FIGURE, species: 'human',
    eye: { re: 0.2, ex: 0.4, open: -0.74, lower: -2.12, sx: 1.28, wing: true }, brow: 0.8, nose: 0.85 },
  rooster: { p: { headR: 0.15, torso: 0.38, neck: 0.13, shoulderHalf: 0.115, hipHalf: 0.075, upperArm: 0.19, foreArm: 0.18, hand: 0.12,
    upperLeg: 0.22, lowerLeg: 0.31, foot: 0.14, ankleH: 0.04 }, bulk: 0.9, hips: 0.72, profile: BIRD, species: 'bird',
    eye: { re: 0.28, ex: 0.39, open: -1.3, lower: -2.6, sx: 1.0, wing: false }, brow: 0.9, nose: 0 },
  piglet: { p: { headR: 0.26, torso: 0.38, neck: 0, shoulderHalf: 0.19, hipHalf: 0.115, upperArm: 0.14, foreArm: 0.12, hand: 0.07,
    upperLeg: 0.12, lowerLeg: 0.11, foot: 0.1, ankleH: 0.05 }, bulk: 1.05, hips: 1.15, profile: PIG, species: 'pig',
    eye: { re: 0.25, ex: 0.47, open: -1.45, lower: -2.8, sx: 0.92, wing: false }, brow: 0.32, nose: 0 },
};

/** Joint positions for one frame. "L" and "R" are the character's own left and right. */
export interface Pose {
  hipC: THREE.Vector3; hipL: THREE.Vector3; hipR: THREE.Vector3;
  shC: THREE.Vector3; shL: THREE.Vector3; shR: THREE.Vector3;
  elbowL: THREE.Vector3; elbowR: THREE.Vector3; wristL: THREE.Vector3; wristR: THREE.Vector3;
  handL: THREE.Vector3; handR: THREE.Vector3;
  kneeL: THREE.Vector3; kneeR: THREE.Vector3; ankleL: THREE.Vector3; ankleR: THREE.Vector3;
  toeL: THREE.Vector3; toeR: THREE.Vector3;
  headC: THREE.Vector3; headQuat: THREE.Quaternion;
  /** Thickness scale for limbs and clothes. 1 in puppet mode. */
  k: number;
  /** Head size relative to P.headR. 1 in puppet mode. */
  headScale: number;
  legsVisible: boolean;
}

export function makePose(): Pose {
  const v = () => new THREE.Vector3();
  return {
    hipC: v(), hipL: v(), hipR: v(), shC: v(), shL: v(), shR: v(),
    elbowL: v(), elbowR: v(), wristL: v(), wristR: v(), handL: v(), handR: v(),
    kneeL: v(), kneeR: v(), ankleL: v(), ankleR: v(), toeL: v(), toeR: v(),
    headC: v(), headQuat: new THREE.Quaternion(), k: 1, headScale: 1, legsVisible: true,
  };
}

const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
const tA = new THREE.Vector3(), tB = new THREE.Vector3(), tC = new THREE.Vector3(), tD = new THREE.Vector3();
const tM = new THREE.Matrix4();

let gradientMap: THREE.DataTexture | null = null;
function toon(color: string | number, opts: Partial<THREE.MeshToonMaterialParameters> = {}) {
  if (!gradientMap) {
    gradientMap = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat);
    gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter;
    gradientMap.needsUpdate = true;
  }
  return new THREE.MeshToonMaterial({ color, gradientMap, ...opts });
}
const shade = (hex: string, f: number) => '#' + new THREE.Color(hex).multiplyScalar(f).getHexString();
const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

// ------------------------------------------------------------------ cloth patterns
// Painted once per look on a canvas. Transparent pixels are cut out (alphaTest),
// which gives the zigzag hems, the lattice holes and the grass fringe.
function canvasTex(w: number, h: number, repeatX: number, flipY: boolean, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = repeatX;
  t.flipY = flipY; t.anisotropy = 4;
  return t;
}
const cut = (g: CanvasRenderingContext2D, fn: () => void) => {
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); fn(); g.fill(); g.restore();
};

/** Crop top: banded tapa pattern with a shell trim. Canvas top is the neckline. */
function topTexture(base: string) {
  return canvasTex(512, 256, 3, true, (g) => {
    const dark = shade(base, 0.58), light = mix(base, '#fff2e0', 0.35);
    g.fillStyle = base; g.fillRect(0, 0, 512, 256);
    // shell trim
    g.fillStyle = shade(base, 0.8); g.fillRect(0, 34, 512, 4);
    for (let x = 0; x < 512; x += 21.33) {
      g.fillStyle = '#fff8ec'; g.beginPath(); g.ellipse(x + 10.7, 19, 9, 7.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d9c7a8'; g.fillRect(x + 10, 15, 1.5, 8);
    }
    g.fillStyle = dark;
    for (let x = 0; x < 512; x += 16) g.fillRect(x + 6, 46, 4, 11);
    // dark band with rolling waves
    g.fillRect(0, 68, 512, 98);
    g.strokeStyle = base; g.lineWidth = 9; g.lineCap = 'round';
    for (const y of [96, 136]) {
      g.beginPath();
      for (let x = -32; x <= 544; x += 64) g.arc(x + 32, y, 22, Math.PI, 0, y > 100);
      g.stroke();
    }
    g.fillStyle = light; g.fillRect(0, 160, 512, 3); g.fillRect(0, 70, 512, 3);
    // little sun marks
    g.strokeStyle = dark; g.lineWidth = 3;
    for (let x = 32; x < 512; x += 64) {
      for (let a = 0; a < 8; a++) {
        const c = Math.cos((a * Math.PI) / 4), s = Math.sin((a * Math.PI) / 4);
        g.beginPath(); g.moveTo(x + c * 4, 205 + s * 4); g.lineTo(x + c * 11, 205 + s * 11); g.stroke();
      }
    }
    // zigzag bottom edge
    cut(g, () => { for (let x = 0; x < 512; x += 21.33) { g.moveTo(x, 257); g.lineTo(x + 10.7, 238); g.lineTo(x + 21.33, 257); } });
  });
}

/** Wrap skirt: cream tapa with sun flowers, lattice cut-outs and a pointed hem. Canvas top is the waist. */
function skirtTexture(base: string, motif: string) {
  return canvasTex(512, 512, 3, false, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = motif; g.fillStyle = motif; g.lineWidth = 3;
    const dashes = (y: number) => { g.setLineDash([9, 7]); g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); g.setLineDash([]); };
    dashes(92); dashes(150);
    for (let x = 0; x < 512; x += 32) { g.beginPath(); g.moveTo(x + 6, 140); g.lineTo(x + 16, 104); g.lineTo(x + 26, 140); g.closePath(); g.stroke(); }
    // pairs of leaves on a stem
    for (let x = 85; x < 512; x += 171) {
      const y = 245;
      g.globalAlpha = 0.85; g.lineWidth = 4;
      g.beginPath(); g.moveTo(x, y + 52); g.lineTo(x, y - 52); g.stroke();
      for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) {
        g.save(); g.translate(x, y + i * 30); g.rotate(s * 0.9);
        g.beginPath(); g.ellipse(0, -20, 10, 22, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      }
      g.globalAlpha = 1;
    }
    // zigzag stitched line
    g.setLineDash([6, 5]); g.beginPath();
    for (let x = 0; x <= 512; x += 32) { g.lineTo(x, 345); g.lineTo(x + 16, 325); }
    g.stroke(); g.setLineDash([]);
    // lattice holes, then a pointed hem
    cut(g, () => {
      for (let row = 0; row < 2; row++) for (let x = (row % 2) * 16; x < 528; x += 32) {
        const cx = x, cy = 392 + row * 30;
        g.moveTo(cx, cy - 11); g.lineTo(cx + 10, cy); g.lineTo(cx, cy + 11); g.lineTo(cx - 10, cy); g.closePath();
      }
      for (let x = 0; x < 512; x += 64) { g.moveTo(x, 513); g.lineTo(x, 455); g.lineTo(x + 32, 510); g.lineTo(x + 64, 455); g.lineTo(x + 64, 513); g.closePath(); }
    });
  });
}

/** Wrap skirt: bold white zigzags and diamonds on a solid colour. Canvas top is the waist. */
function lavaTexture(base: string, motif: string) {
  return canvasTex(512, 512, 3, false, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    // A little woven shading, darker towards the folds at the top.
    const sh = g.createLinearGradient(0, 0, 0, 512);
    sh.addColorStop(0, 'rgba(0,0,40,0.22)'); sh.addColorStop(0.3, 'rgba(0,0,40,0)'); sh.addColorStop(1, 'rgba(0,0,40,0.1)');
    g.fillStyle = sh; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = motif; g.fillStyle = motif; g.lineJoin = 'miter'; g.lineCap = 'butt';
    const zig = (y: number, h: number) => { g.lineWidth = 13; g.beginPath(); for (let x = -32; x <= 544; x += 64) { g.lineTo(x, y + h); g.lineTo(x + 32, y - h); } g.stroke(); };
    zig(232, 20); zig(462, 20);
    // A row of diamonds, each with a solid middle, and a pair of dots between neighbours.
    const step = 512 / 3;
    for (let i = 0; i < 3; i++) {
      const x = step * (i + 0.5), y = 348;
      g.lineWidth = 10; g.beginPath(); g.moveTo(x, y - 54); g.lineTo(x + 38, y); g.lineTo(x, y + 54); g.lineTo(x - 38, y); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x + 14, y); g.lineTo(x, y + 20); g.lineTo(x - 14, y); g.closePath(); g.fill();
      for (const dy of [-20, 20]) { g.beginPath(); g.ellipse(step * i, y + dy, 7, 9, 0, 0, Math.PI * 2); g.fill(); }
    }
  });
}

/** Twisted rope: diagonal strands in rows, for the belt, armbands, cuffs and bindings. */
function ropeTexture(color: string, rows: number, repeatX: number) {
  const t = canvasTex(64, 64, repeatX, true, (g) => {
    g.fillStyle = shade(color, 0.62); g.fillRect(0, 0, 64, 64);
    const h = 64 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * h, dir = r % 2 ? -1 : 1;
      g.save(); g.beginPath(); g.rect(0, y + 1, 64, h - 2); g.clip();
      for (let x = -32; x < 96; x += 16) {
        g.fillStyle = color; g.beginPath();
        g.moveTo(x, y + h); g.lineTo(x + 10, y + h); g.lineTo(x + 10 + dir * h * 0.8, y); g.lineTo(x + dir * h * 0.8, y); g.closePath(); g.fill();
        g.fillStyle = mix(color, '#fff2d0', 0.35); g.beginPath();
        g.moveTo(x + 3, y + h * 0.75); g.lineTo(x + 6, y + h * 0.75); g.lineTo(x + 6 + dir * h * 0.4, y + h * 0.25); g.lineTo(x + 3 + dir * h * 0.4, y + h * 0.25); g.closePath(); g.fill();
      }
      g.restore();
    }
  });
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Sundress print: white five-petal flowers scattered on the cloth. `repeatX`/`repeatY` keep them round on each piece. */
function printTexture(base: string, repeatX = 2, repeatY = 1) {
  let seed = 4;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const t = canvasTex(512, 512, repeatX, false, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let gy = 0; gy < 4; gy++) for (let gx = 0; gx < 2; gx++) {
      const x = gx * 256 + 64 + (gy % 2) * 128 + (rnd() - 0.5) * 22, y = gy * 128 + 64 + (rnd() - 0.5) * 22, a0 = rnd() * 6.28;
      g.fillStyle = '#fffdf7';
      for (let i = 0; i < 5; i++) { const a = a0 + (i / 5) * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * 21, y + Math.sin(a) * 21, 15, 0, Math.PI * 2); g.fill(); }
      g.beginPath(); g.arc(x, y, 16, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(x, y, 8.5, 0, Math.PI * 2); g.fill();
    }
  });
  t.wrapT = THREE.RepeatWrapping; t.repeat.y = repeatY;
  return t;
}

/**
 * A piece of the sundress skirt: a lathe of (radius, height) points in world units, with gathers
 * that deepen from the waist seam (`top`) down to the hem (`hem`) and a rounder cross-section lower down.
 */
function gatheredSkirt(pts: number[][], top: number, hem: number) {
  const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 130, Math.PI);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), down = THREE.MathUtils.clamp((top - p.getY(i)) / (top - hem), 0, 1);
    const f = 1 + 0.04 * Math.pow(down, 1.3) * Math.cos(Math.atan2(x, z) * 13);
    p.setX(i, x * f); p.setZ(i, z * f * (0.78 + 0.2 * Math.pow(down, 0.8)));
  }
  g.computeVertexNormals();
  return g;
}

/** Little four-pointed stars, used on the gown and the cape. `sx` widens them where the cloth is gathered. */
function starPoint(g: CanvasRenderingContext2D, x: number, y: number, r: number, sx = 1) {
  g.beginPath();
  for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.28 : r, a = (i / 8) * Math.PI * 2; g.lineTo(x + Math.cos(a) * rr * sx, y + Math.sin(a) * rr); }
  g.closePath(); g.fill();
}
/** A sprinkle of pin-point stars with a few larger sparkles, for the gown and the cape. */
function starDust(g: CanvasRenderingContext2D, rnd: () => number, n: number, w: number, y0: number, y1: number, gold: string, sxAt: (y: number) => number) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = y0 + rnd() * (y1 - y0), big = rnd() < 0.16, sx = sxAt(y);
    g.fillStyle = big ? gold : mix(gold, '#fff6d8', 0.45);
    g.globalAlpha = big ? 1 : 0.55 + rnd() * 0.45;
    if (big) starPoint(g, x, y, 6 + rnd() * 6, sx);
    else { const r = 1.3 + rnd() * 1.6; g.beginPath(); g.ellipse(x, y, r * sx, r, 0, 0, Math.PI * 2); g.fill(); }
  }
  g.globalAlpha = 1;
}

/** Gown skirt: deep colour scattered with tiny gold stars, with a gold line at the hem. Canvas top is the waist. */
function gownTexture(base: string, gold: string) {
  let seed = 8;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return canvasTex(512, 1024, 3, false, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 1024);
    sky.addColorStop(0, base); sky.addColorStop(1, mix(base, '#2b46a0', 0.22));
    g.fillStyle = sky; g.fillRect(0, 0, 512, 1024);
    // The skirt is narrow at the waist and wide at the hem, so stars are drawn wider near the top.
    starDust(g, rnd, 110, 512, 60, 960, gold, (y) => 0.2 / (0.12 + 0.2 * (y / 1024)));
    g.fillStyle = gold; g.fillRect(0, 994, 512, 12);
    g.globalAlpha = 0.8; g.fillRect(0, 978, 512, 4); g.globalAlpha = 1;
  });
}

/**
 * Gown bodice, wrapped right round the torso (canvas centre is the front, canvas top is the hips).
 * The V neckline, the scooped back and the arm holes are cut out, leaving two shoulder straps.
 */
function bodiceTexture(base: string, gold: string) {
  let seed = 21;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const W = 1024, H = 512, top = 0.54;
  return canvasTex(W, H, 1, false, (g) => {
    const Y = (y: number) => (y / top) * H;
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    starDust(g, rnd, 26, W, 20, Y(0.4), gold, () => 0.8);
    // Soft crossover folds running from each shoulder down to the waist.
    g.strokeStyle = shade(base, 0.72); g.lineWidth = 3; g.globalAlpha = 0.7;
    for (const s of [-1, 1]) for (const k of [0, 1]) {
      g.beginPath(); g.moveTo(512 + s * (95 + k * 40), Y(0.5)); g.quadraticCurveTo(512 + s * (60 + k * 30), Y(0.36), 512 - s * (20 - k * 50), Y(0.275)); g.stroke();
    }
    g.globalAlpha = 1;
    // Gold waistline under the bust, dipping to a point at the front.
    g.strokeStyle = gold; g.lineWidth = 7; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-10, Y(0.272)); g.lineTo(512 - 150, Y(0.272)); g.lineTo(512, Y(0.232)); g.lineTo(512 + 150, Y(0.272)); g.lineTo(W + 10, Y(0.272)); g.stroke();
    // Openings: each is outlined in gold first, then cut away, which leaves a thin gold edge.
    const X = (th: number) => 512 + th * 163;      // angle round the body, from the front
    const holes: (() => void)[] = [
      () => {   // V neckline
        g.moveTo(X(0), Y(0.355));
        g.quadraticCurveTo(X(0.2), Y(0.43), X(0.4), Y(0.5)); g.lineTo(X(0.78), Y(0.56)); g.lineTo(X(-0.78), Y(0.56)); g.lineTo(X(-0.4), Y(0.5));
        g.quadraticCurveTo(X(-0.2), Y(0.43), X(0), Y(0.355));
      },
    ];
    for (const s of [-1, 1]) {
      holes.push(() => {   // arm hole
        const m = s * Math.PI / 2;
        g.moveTo(X(m), Y(0.395));
        g.bezierCurveTo(X(m - 0.5), Y(0.4), X(m - 0.72), Y(0.47), X(m - 0.42), Y(0.56));
        g.lineTo(X(m + 0.42), Y(0.56));
        g.bezierCurveTo(X(m + 0.72), Y(0.47), X(m + 0.5), Y(0.4), X(m), Y(0.395));
      });
      holes.push(() => {   // half of the scooped back (the canvas edges meet at her spine)
        const m = s * Math.PI;
        g.moveTo(X(m), Y(0.44));
        g.quadraticCurveTo(X(m - s * 0.45), Y(0.45), X(m - s * 0.8), Y(0.56)); g.lineTo(X(m), Y(0.56)); g.closePath();
      });
    }
    g.strokeStyle = gold; g.lineWidth = 9;
    for (const h of holes) { g.beginPath(); h(); g.stroke(); }
    for (const h of holes) cut(g, h);
  });
}

/** Cape: a night sky with gold stars joined by dotted constellation lines, and a gold edge. Canvas top is the neck. */
function capeTexture(base: string, gold: string) {
  let seed = 15;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const S = 1024;
  // The cape is gathered at the shoulders, so things are drawn wider towards the top.
  const sxAt = (y: number) => 1 / (0.42 + 0.58 * (y / S));
  const groups = [
    [[0.3, 0.2], [0.36, 0.28], [0.33, 0.38], [0.42, 0.45], [0.5, 0.4]],
    [[0.57, 0.24], [0.63, 0.33], [0.69, 0.28], [0.75, 0.38], [0.81, 0.33]],
    [[0.14, 0.5], [0.2, 0.58], [0.27, 0.56], [0.33, 0.65], [0.3, 0.75], [0.4, 0.77], [0.42, 0.67], [0.33, 0.65]],
    [[0.58, 0.54], [0.65, 0.62], [0.74, 0.6], [0.82, 0.7], [0.78, 0.8], [0.88, 0.85]],
    [[0.43, 0.9], [0.51, 0.84], [0.58, 0.91], [0.66, 0.87]],
    [[0.06, 0.26], [0.09, 0.38], [0.05, 0.5], [0.1, 0.66], [0.07, 0.8]],
    [[0.94, 0.3], [0.91, 0.42], [0.95, 0.56], [0.9, 0.7], [0.94, 0.86]],
  ];
  return canvasTex(S, S, 1, false, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, S);
    sky.addColorStop(0, shade(base, 0.9)); sky.addColorStop(1, mix(base, '#2b46a0', 0.25));
    g.fillStyle = sky; g.fillRect(0, 0, S, S);
    starDust(g, rnd, 150, S, 90, 970, gold, sxAt);
    for (const pts of groups) {
      g.strokeStyle = gold; g.globalAlpha = 0.6; g.lineWidth = 2.5; g.setLineDash([7, 7]);
      g.beginPath(); pts.forEach(([u, v]) => g.lineTo(u * S, v * S)); g.stroke();
      g.setLineDash([]); g.globalAlpha = 1; g.fillStyle = gold;
      pts.forEach(([u, v], i) => starPoint(g, u * S, v * S, i % 3 === 0 ? 17 : 11, sxAt(v * S)));
    }
    g.fillStyle = gold;
    g.fillRect(0, 996, S, 13); g.fillRect(0, 0, 9, S); g.fillRect(S - 9, 0, 9, S);
  });
}

/**
 * Overlapping pointed feathers, `n` across: the bottom edge is cut into rounded feather tips
 * (`tip` is how much of the height they take), with a second row of tips drawn above them.
 * Canvas top is the top edge.
 */
function featherTexture(color: string, repeat = 3, n = 4, tip = 0.4) {
  return canvasTex(256, 128, repeat, true, (g) => {
    const w = 256 / n, top = 128 * (1 - tip);
    g.fillStyle = color; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = shade(color, 0.8); g.lineWidth = 3; g.lineCap = 'round';
    for (let i = 0; i <= n; i++) {
      const x = i * w;
      g.beginPath(); g.moveTo(x - w / 2, top * 0.1); g.quadraticCurveTo(x - w / 2, top * 0.55, x, top * 0.74); g.quadraticCurveTo(x + w / 2, top * 0.55, x + w / 2, top * 0.1); g.stroke();
      g.beginPath(); g.moveTo(x + w / 2, top); g.lineTo(x + w / 2, 128 - (128 - top) * 0.45); g.stroke();
    }
    // Notches between the tips of the bottom row.
    cut(g, () => {
      for (let i = 0; i <= n; i++) {
        const x = i * w;
        g.moveTo(x - w / 2, 129); g.quadraticCurveTo(x - 4, 128 - (128 - top) * 0.3, x, top); g.quadraticCurveTo(x + 4, 128 - (128 - top) * 0.3, x + w / 2, 129); g.closePath();
      }
    });
  });
}

/**
 * Skin with a geometric tattoo for a limb. `band`: a bold zigzag band and a dotted line under the
 * armband. `shoulder`: the same, plus rings above it. `cap`: rings for the round of the shoulder.
 * `turtle`: one small sea turtle on the forearm. Canvas top is the shoulder end.
 */
function tattooTexture(skin: string, kind: 'band' | 'shoulder' | 'turtle' | 'cap') {
  const ink = '#1d130e';
  return canvasTex(256, 256, 1, true, (g) => {
    g.fillStyle = skin; g.fillRect(0, 0, 256, 256);
    g.fillStyle = ink; g.strokeStyle = ink; g.lineJoin = 'miter';
    // A solid band with a zigzag of bare skin running through it.
    const zigBand = (y: number, h: number, n: number) => {
      g.fillStyle = ink; g.fillRect(0, y, 256, h);
      g.strokeStyle = skin; g.lineWidth = h * 0.2; g.beginPath();
      const w = 256 / n;
      for (let i = -1; i <= n; i++) { g.lineTo(i * w, y + h * 0.74); g.lineTo((i + 0.5) * w, y + h * 0.26); }
      g.stroke(); g.strokeStyle = ink;
    };
    const dots = (y: number, r: number, n: number) => { for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse((i + 0.5) * 256 / n, y, r * 0.8, r, 0, 0, Math.PI * 2); g.fill(); } };
    const teeth = (y: number, h: number, n: number) => {
      const w = 256 / n; g.beginPath();
      for (let i = 0; i < n; i++) { g.moveTo(i * w, y); g.lineTo((i + 0.5) * w, y + h); g.lineTo((i + 1) * w, y); }
      g.fill();
    };
    if (kind === 'turtle') {
      // One geometric sea turtle on the front of the forearm, seen from above.
      const x = 232, y = 122;
      for (const ox of [0, -256]) {
        g.save(); g.translate(x + ox, y); g.scale(0.78, 1);
        g.fillStyle = ink;
        for (const [dx, dy, rx, ry, rot] of [[-40, -30, 26, 10, 0.75], [40, -30, 26, 10, -0.75], [-32, 36, 15, 8, -0.7], [32, 36, 15, 8, 0.7]]) {
          g.beginPath(); g.ellipse(dx, dy, rx, ry, rot, 0, Math.PI * 2); g.fill();
        }
        g.beginPath(); g.ellipse(0, -52, 12, 15, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.moveTo(-6, 44); g.lineTo(0, 62); g.lineTo(6, 44); g.fill();
        g.beginPath(); g.ellipse(0, 0, 36, 44, 0, 0, Math.PI * 2); g.fill();
        // Shell pattern: a diamond in the middle with lines out to the rim.
        g.strokeStyle = skin; g.lineWidth = 4.5;
        g.beginPath(); g.ellipse(0, 0, 28, 36, 0, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.moveTo(0, -20); g.lineTo(13, 0); g.lineTo(0, 20); g.lineTo(-13, 0); g.closePath(); g.stroke();
        g.beginPath();
        for (const [ax, ay, bx, by] of [[0, -20, 0, -36], [0, 20, 0, 36], [13, 0, 28, 0], [-13, 0, -28, 0], [7, -10, 19, -27], [-7, -10, -19, -27], [7, 10, 19, 27], [-7, 10, -19, 27]]) { g.moveTo(ax, ay); g.lineTo(bx, by); }
        g.stroke();
        g.restore();
      }
      return;
    }
    if (kind === 'cap') {
      // The round of his left shoulder: rings that carry on from the chest design.
      g.fillRect(0, 70, 256, 7); zigBand(92, 44, 10); dots(156, 6, 16); g.fillRect(0, 172, 256, 7); teeth(179, 22, 14);
      return;
    }
    if (kind === 'shoulder') {
      // The top of his left arm carries on the shoulder design down to the armband.
      g.fillRect(0, 0, 256, 8); teeth(8, 22, 12); dots(48, 6, 14); g.fillRect(0, 62, 256, 7); zigBand(74, 22, 10);
    }
    // Below the woven armband (which covers the middle): a bold zigzag band and a dotted line.
    zigBand(140, 52, 7);
    dots(214, 7.5, 13);
  });
}

/**
 * Skin for the mighty islander's torso with his tattoo painted on: rings of bands, zigzags, dots and
 * teeth spreading from his left shoulder over the upper chest and shoulder blade. `prof` is the torso
 * silhouette the texture is wrapped around, so the rings can be laid out in real distances.
 */
function chestTattooTexture(skin: string, prof: number[][], wide: number, tall: number) {
  const ink = '#1d130e', W = 1024, H = 512, n = prof.length;
  const at = (y: number) => {
    let j = 1; while (j < n - 1 && prof[j][1] < y) j++;
    const f = THREE.MathUtils.clamp((y - prof[j - 1][1]) / (prof[j][1] - prof[j - 1][1] || 1), 0, 1);
    return { r: prof[j - 1][0] + (prof[j][0] - prof[j - 1][0]) * f, v: (j - 1 + f) / (n - 1) };
  };
  // A point `dx` towards the back and `dy` up from the left shoulder joint, measured over the skin.
  const pt = (dx: number, dy: number): [number, number] => {
    dx *= 1.15; dy *= 1.15;
    const a = at(0.52 + dy / tall);
    return [(0.25 + dx / (Math.max(a.r, 0.13) * wide * 6.283)) * W, (1 - a.v) * H];
  };
  return canvasTex(W, H, 1, true, (g) => {
    g.fillStyle = skin; g.fillRect(0, 0, W, H);
    for (const ox of [0, W]) {
      g.save(); g.translate(ox, 0);
      // Soft lines under the chest.
      g.strokeStyle = shade(skin, 0.8); g.lineWidth = 5; g.lineCap = 'round';
      for (const sx of [-1, 1]) {
        g.beginPath();
        for (let i = 0; i <= 12; i++) { const k = i / 12, a = at(0.4 - 0.03 * Math.sin(k * Math.PI)); g.lineTo(sx * (0.012 + 0.125 * k) * W, (1 - a.v) * H); }
        g.stroke();
      }
      g.strokeStyle = ink; g.fillStyle = ink; g.lineJoin = 'miter'; g.lineCap = 'butt';
      const A0 = -0.75, A1 = Math.PI + 0.55;
      const ring = (rho: number, w: number, wob = 0, cnt = 0, color = ink) => {
        g.strokeStyle = color; g.lineWidth = w; g.beginPath();
        const steps = cnt ? cnt * 2 : 48;
        for (let i = 0; i <= steps; i++) { const a = A0 + (A1 - A0) * i / steps, r = rho + (cnt ? (i % 2 ? wob : -wob) : 0); g.lineTo(...pt(r * Math.cos(a), -r * Math.sin(a))); }
        g.stroke();
      };
      const dotRing = (rho: number, rad: number, cnt: number) => {
        for (let i = 0; i <= cnt; i++) { const a = A0 + (A1 - A0) * i / cnt, [x, y] = pt(rho * Math.cos(a), -rho * Math.sin(a)); g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill(); }
      };
      ring(0.118, 22); ring(0.118, 4.5, 0.011, 13, skin);
      ring(0.15, 5);
      dotRing(0.169, 4.6, 26);
      ring(0.188, 5);
      ring(0.219, 26); ring(0.219, 5, 0.013, 20, skin);
      ring(0.248, 5);
      // Teeth pointing outwards along the rim.
      g.beginPath();
      const cnt = 26;
      for (let i = 0; i < cnt; i++) {
        const a0 = A0 + (A1 - A0) * i / cnt, a1 = A0 + (A1 - A0) * (i + 1) / cnt, am = (a0 + a1) / 2;
        g.moveTo(...pt(0.25 * Math.cos(a0), -0.25 * Math.sin(a0))); g.lineTo(...pt(0.276 * Math.cos(am), -0.276 * Math.sin(am))); g.lineTo(...pt(0.25 * Math.cos(a1), -0.25 * Math.sin(a1)));
      }
      g.fill();
      g.restore();
    }
  });
}

/** Abalone shell: blue-green with wavy pearly growth lines. */
function abaloneTexture() {
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return canvasTex(128, 128, 1, true, (g) => {
    const gr = g.createLinearGradient(0, 0, 128, 128);
    gr.addColorStop(0, '#2fb8a8'); gr.addColorStop(0.5, '#2a86c9'); gr.addColorStop(1, '#3fc99a');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = ['#7ef0d8', '#1d5f9e', '#b5f5ff', '#1f7f6e'][i % 4]; g.globalAlpha = 0.35 + rnd() * 0.4; g.lineWidth = 1 + rnd() * 2.5;
      g.beginPath();
      const y0 = rnd() * 128, amp = 4 + rnd() * 10, f = 0.04 + rnd() * 0.08, ph = rnd() * 6;
      for (let x = -4; x <= 132; x += 4) g.lineTo(x, y0 + Math.sin(x * f + ph) * amp + x * (rnd() - 0.5) * 0.1);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
}

/**
 * Oar blade face: light pine with vertical grain, painted with three stacked
 * ocean-blue waves across the wide part. Canvas top is the blade tip.
 */
function oarBladeTexture() {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return canvasTex(256, 512, 1, true, (g) => {
    g.fillStyle = '#ddb07a'; g.fillRect(0, 0, 256, 512);
    // Grain: long wavering streaks, a few darker, a few lighter.
    for (let i = 0; i < 70; i++) {
      const dark = rnd() < 0.55;
      g.strokeStyle = dark ? '#b98650' : '#f0cf9c'; g.globalAlpha = 0.25 + rnd() * 0.35; g.lineWidth = 0.8 + rnd() * 2.6;
      const x0 = rnd() * 256, amp = 1 + rnd() * 3, f = 0.006 + rnd() * 0.01, ph = rnd() * 6;
      g.beginPath();
      for (let y = -4; y <= 516; y += 8) g.lineTo(x0 + Math.sin(y * f + ph) * amp, y);
      g.stroke();
    }
    g.globalAlpha = 1;
    // Three hand-painted waves, slightly uneven like a brush stroke.
    g.lineCap = 'round'; g.lineJoin = 'round';
    const rows = [150, 205, 260];
    rows.forEach((y0, r) => {
      g.strokeStyle = '#1c4f7c'; g.lineWidth = 15 - r;
      g.beginPath();
      for (let x = 34; x <= 222; x += 3) {
        const t = (x - 34) / 188;
        g.lineTo(x, y0 + Math.sin(t * Math.PI * 3 + r * 0.6) * 17 * (1 - 0.1 * r));
      }
      g.stroke();
    });
    // A thin lighter highlight along each wave for a painted, slightly worn look.
    g.globalAlpha = 0.35; g.strokeStyle = '#3d7fb0'; g.lineWidth = 3;
    rows.forEach((y0, r) => {
      g.beginPath();
      for (let x = 38; x <= 218; x += 3) {
        const t = (x - 34) / 188;
        g.lineTo(x, y0 - 3 + Math.sin(t * Math.PI * 3 + r * 0.6) * 17 * (1 - 0.1 * r));
      }
      g.stroke();
    });
    g.globalAlpha = 1;
  });
}

/** Grass underskirt: straw strands with a ragged fringe. Canvas top is the waist. */
function grassTexture() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return canvasTex(256, 256, 4, false, (g) => {
    g.fillStyle = '#e4c58e'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 140; i++) {
      g.strokeStyle = rnd() < 0.5 ? '#c9a466' : '#f2dcaa'; g.lineWidth = 1 + rnd() * 2;
      const x = rnd() * 256; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (rnd() - 0.5) * 6, 256); g.stroke();
    }
    cut(g, () => {
      for (let x = 0; x < 256; x += 6) { const d = 200 + rnd() * 50; g.moveTo(x, 257); g.lineTo(x + 3, d); g.lineTo(x + 6, 257); }
    });
  });
}

// The tunic outfits' torso shape, as (radius, height) pairs from the hips up.
const TUNIC = [[0.001, -0.03], [0.13, -0.02], [0.152, 0.03], [0.156, 0.14], [0.172, 0.3], [0.2, 0.43],
  [0.195, 0.49], [0.14, 0.535], [0.07, 0.555], [0.001, 0.56]];
const vec2s = (pts: number[][]) => pts.map(([r, y]) => new THREE.Vector2(r, y));
/** Part of a silhouette between two heights, puffed out a little, for clothes worn on top of it. */
function slice(pts: number[][], y0: number, y1: number, n: number, puff: number) {
  const out: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    let j = 1; while (j < pts.length - 1 && pts[j][1] < y) j++;
    const [r0, a] = pts[j - 1], [r1, b] = pts[j];
    out.push(new THREE.Vector2((r0 + (r1 - r0) * ((y - a) / (b - a || 1))) * puff, y));
  }
  return out;
}

/**
 * Hanging cloth for the gown's skirt and cape: a stack of ellipses from top to bottom with soft
 * folds that deepen towards the hem. Each key row is [y, half-width, half-depth, half-angle, z centre];
 * the surface is centred on the back and reaches `half-angle` round to each side (PI closes it).
 */
function drapeGeometry(keys: number[][], rowsPerKey: number, segs: number, folds: number, amp: number) {
  const shape = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(k[1], k[0], k[2])));
  const span = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(k[3], k[0], k[4] ?? 0)));
  const rows = (keys.length - 1) * rowsPerKey, closed = keys.every((k) => k[3] >= Math.PI);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    shape.getPoint(v, a); span.getPoint(v, b);
    for (let i = 0; i <= segs; i++) {
      const u = i / segs, ang = Math.PI + (u * 2 - 1) * Math.min(b.x, Math.PI), w = (u - 0.5) * Math.PI * 2;
      const f = 1 + amp * Math.pow(v, 1.4) * (Math.cos(w * folds) + 0.35 * Math.cos(w * (folds * 2 + 1) + 1));
      pos.push(a.x * f * Math.sin(ang), a.y, b.z + a.z * f * Math.cos(ang));
      uv.push(u, v);
    }
  }
  const n = segs + 1;
  for (let j = 0; j < rows; j++) for (let i = 0; i < segs; i++) {
    const p = j * n + i;
    idx.push(p, p + n, p + 1, p + 1, p + n, p + n + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (closed) {
    // Blend the normals across the seam so no crease shows where the cloth joins.
    const nm = g.attributes.normal as THREE.BufferAttribute;
    for (let j = 0; j <= rows; j++) {
      const p = j * n, q = p + segs;
      a.set(nm.getX(p) + nm.getX(q), nm.getY(p) + nm.getY(q), nm.getZ(p) + nm.getZ(q)).normalize();
      nm.setXYZ(p, a.x, a.y, a.z); nm.setXYZ(q, a.x, a.y, a.z);
    }
  }
  return g;
}

/**
 * Many round blobs (curls, beads, shells, fingers) drawn as one instanced mesh.
 * Each item is [x, y, z, sx, sy, sz, turn]; sy and sz default to sx, `turn` leans it sideways.
 */
function blobs(items: number[][], mat: THREE.Material, unit = 1, detail = 12) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, detail, Math.max(6, Math.round(detail * 0.75))), mat, items.length);
  const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  items.forEach(([x, y, z, sx, sy = sx, sz = sx, turn = 0], i) => {
    m.setMatrixAt(i, tM.compose(v.set(x, y, z).multiplyScalar(unit), q.setFromEuler(e.set(0, 0, turn)), sc.set(sx, sy, sz).multiplyScalar(unit)));
  });
  m.frustumCulled = false;
  return m;
}

/** Stretch a unit cylinder between two points. Its top radius sits at `a`. */
function placeSeg(m: THREE.Object3D | undefined, a: THREE.Vector3, b: THREE.Vector3, k: number) {
  if (!m) return;
  tA.subVectors(a, b);
  const len = Math.max(tA.length(), 1e-4);
  m.position.addVectors(a, b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(Y, tA.divideScalar(len));
  m.scale.set(k, len, k);
}

/** Quaternion from a rough x axis and a y axis. */
function frame(out: THREE.Quaternion, xRough: THREE.Vector3, yAxis: THREE.Vector3) {
  const y = tB.copy(yAxis).normalize();
  const z = tC.crossVectors(xRough, y);
  if (z.lengthSq() < 1e-8) z.set(0, 0, 1);
  z.normalize();
  const x = tD.crossVectors(y, z).normalize();
  tM.makeBasis(x, y, z);
  return out.setFromRotationMatrix(tM);
}

interface Chain {
  anchor: THREE.Vector3;           // head-local anchor
  pts: THREE.Vector3[]; prev: THREE.Vector3[];
  meshes: THREE.Mesh[]; radii: number[]; spacing: number; stiffness: number;
  init: boolean;
}

/** Fine light and dark streaks that run along the hair. */
function strandTexture() {
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const t = canvasTex(256, 64, 3, true, (g) => {
    g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 260; i++) {
      const v = rnd() < 0.55 ? 60 + rnd() * 90 : 200 + rnd() * 55;
      g.strokeStyle = `rgba(${v},${v},${v},${0.35 + rnd() * 0.5})`; g.lineWidth = 0.6 + rnd() * 1.6;
      const x = rnd() * 256; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 64); g.stroke();
    }
  });
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/**
 * Bolder strands for the hair that covers the head (cap, crown, swoops). These pieces wrap
 * all the way around, so fine lines would blur into flat colour; wide, gently wavy
 * bands stay visible.
 */
function scalpTexture() {
  let seed = 9;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const t = canvasTex(512, 128, 2, true, (g) => {
    g.fillStyle = '#ababab'; g.fillRect(0, 0, 512, 128);
    const strand = (x0: number, wdt: number, v: number, a: number) => {
      g.strokeStyle = `rgba(${v},${v},${v},${a})`; g.lineWidth = wdt; g.beginPath();
      const ph = rnd() * 6;
      for (let y = -4; y <= 132; y += 8) g.lineTo(x0 + Math.sin(y * 0.05 + ph) * 3, y);
      g.stroke();
    };
    for (let i = 0; i < 80; i++) strand(rnd() * 512, 3 + rnd() * 7, rnd() < 0.5 ? 35 + rnd() * 45 : 220 + rnd() * 35, 0.55 + rnd() * 0.35);
    for (let i = 0; i < 140; i++) strand(rnd() * 512, 1 + rnd() * 1.5, rnd() < 0.5 ? 50 : 245, 0.5);
  });
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/**
 * Wavy hair drawn as tapered tubes. A few simulated guide strands do the
 * physics; many clumps are blended between neighbouring guides, then given
 * their own wave, depth and thickness so the hair looks full rather than combed.
 */
class HairClumps {
  readonly mesh: THREE.Mesh;
  /** Optional hair cards: a curved, see-through strip of strands over the outside of each lock. */
  readonly cards: THREE.Mesh | null = null;
  private pos: Float32Array; private nrm: Float32Array;
  private cPos: Float32Array | null = null; private cNrm: Float32Array | null = null;
  private clumps: { a: number; w: number; depth: number; phase: number; amp: number; freq: number; r0: number; flat: number; len: number; flip: boolean }[] = [];
  private ctrl: THREE.Vector3[] = []; private ctr: THREE.Vector3[] = []; private side: THREE.Vector3[] = []; private out: THREE.Vector3[] = [];
  private inv = new THREE.Quaternion(); private loc = new THREE.Vector3();
  private static readonly S = 30; private static readonly M = 8;

  constructor(guides: number, count: number, mat: THREE.Material, cardMat: THREE.Material | null = null) {
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < count; k++) {
      const f = (k / (count - 1)) * (guides - 1), a = Math.min(guides - 2, Math.floor(f));
      this.clumps.push({
        // Neighbouring locks share nearly the same wave, so the hair flows instead of tangling.
        a, w: f - a, depth: ((k % 3) - 1) * 0.09 + (rnd() - 0.5) * 0.05, phase: k * 0.35 + rnd() * 0.5,
        amp: 0.07 + rnd() * 0.04, freq: 1.5 + rnd() * 0.3, r0: 0.25 + rnd() * 0.06, flat: 0.36 + rnd() * 0.08, len: 0.85 + rnd() * 0.15,
        flip: rnd() < 0.5,
      });
    }
    const S = HairClumps.S, M = HairClumps.M, per = S * (M + 1), n = count * per;
    for (let i = 0; i < 12; i++) this.ctrl.push(new THREE.Vector3());
    for (let i = 0; i < S; i++) { this.ctr.push(new THREE.Vector3()); this.side.push(new THREE.Vector3()); this.out.push(new THREE.Vector3()); }
    this.pos = new Float32Array(n * 3); this.nrm = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2), idx: number[] = [];
    for (let c = 0; c < count; c++) for (let s = 0; s < S; s++) for (let m = 0; m <= M; m++) {
      const i = c * per + s * (M + 1) + m;
      uv[i * 2] = m / M + c * 0.37; uv[i * 2 + 1] = s / (S - 1);
      if (s < S - 1 && m < M) { const j = i + M + 1; idx.push(i, i + 1, j, i + 1, j + 1, j); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;

    if (cardMat) {
      // Three columns across each card (left, middle, right) so it can curve around the lock.
      const cn = count * S * 3, cuv = new Float32Array(cn * 2), cidx: number[] = [];
      this.cPos = new Float32Array(cn * 3); this.cNrm = new Float32Array(cn * 3);
      this.clumps.forEach((c, ci) => {
        for (let s2 = 0; s2 < S; s2++) for (let k = 0; k < 3; k++) {
          const i = (ci * S + s2) * 3 + k, u = k / 2;
          cuv[i * 2] = c.flip ? 1 - u : u; cuv[i * 2 + 1] = 1 - s2 / (S - 1);
          if (s2 < S - 1 && k < 2) { const j = i + 3; cidx.push(i, i + 1, j, i + 1, j + 1, j); }
        }
      });
      const cg = new THREE.BufferGeometry();
      cg.setAttribute('position', new THREE.BufferAttribute(this.cPos, 3));
      cg.setAttribute('normal', new THREE.BufferAttribute(this.cNrm, 3));
      cg.setAttribute('uv', new THREE.BufferAttribute(cuv, 2));
      cg.setIndex(cidx);
      this.cards = new THREE.Mesh(cg, cardMat);
      this.cards.frustumCulled = false;
      this.cards.renderOrder = 1;
    }
  }

  /** `R` is the current head radius, so overlay mode scales the hair with the person. */
  update(chains: Chain[], headC: THREE.Vector3, headQuat: THREE.Quaternion, R: number) {
    const inv = this.inv.copy(headQuat).invert(), loc = this.loc;
    const S = HairClumps.S, M = HairClumps.M, pos = this.pos, nrm = this.nrm;
    const G = chains[0].pts.length, ctrl = this.ctrl, ctr = this.ctr, side = this.side;
    const T = tA, n1 = tB, n2 = tC, o = tD;
    let v = 0, cv = 0;
    const cPos = this.cPos, cNrm = this.cNrm, nOut = new THREE.Vector3();
    for (const c of this.clumps) {
      const A = chains[c.a].pts, B = chains[c.a + 1].pts;
      for (let i = 0; i < G; i++) ctrl[i].lerpVectors(A[i], B[i], c.w);
      // Smooth centre line through the guides, then the clump's own wave on top.
      for (let s = 0; s < S; s++) {
        const tt = s / (S - 1), u = tt * c.len * (G - 1);
        const i = Math.min(G - 2, Math.floor(u)), f = u - i;
        const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(G - 1, i + 2)];
        const f2 = f * f, f3 = f2 * f;
        const cr = (a: number, b: number, cc: number, d: number) =>
          0.5 * (2 * b + (-a + cc) * f + (2 * a - 5 * b + 4 * cc - d) * f2 + (-a + 3 * b - 3 * cc + d) * f3);
        const q = ctr[s].set(cr(p0.x, p1.x, p2.x, p3.x), cr(p0.y, p1.y, p2.y, p3.y), cr(p0.z, p1.z, p2.z, p3.z));
        o.set(q.x - headC.x, 0, q.z - headC.z);
        if (o.lengthSq() < 1e-8) o.set(0, 0, -1);
        o.normalize();
        side[s].set(o.z, 0, -o.x);
        this.out[s].copy(o);
        const amp = c.amp * R * THREE.MathUtils.smoothstep(tt, 0, 0.3);
        const wv = c.phase + tt * c.freq * Math.PI * 2;
        q.addScaledVector(side[s], amp * Math.sin(wv)).addScaledVector(o, amp * 0.5 * Math.cos(wv) + c.depth * R);
        // Hair hangs down her back only. Below the cheeks, every lock is eased behind the neck
        // and kept within the width of the head, measured in the head's own frame so it
        // works whichever way she turns. Nothing hangs beside her face or under her chin.
        loc.subVectors(q, headC).applyQuaternion(inv).divideScalar(R);
        const below = THREE.MathUtils.smoothstep(-loc.y, 0.05, 0.45);
        const rr = c.r0 * (1 - 0.82 * Math.pow(tt, 1.6)), zMax = -0.5 - rr, xMax = 0.95 - rr * 0.5;
        if (below > 0 && (loc.z > zMax || Math.abs(loc.x) > xMax)) {
          if (loc.z > zMax) loc.z += (zMax - loc.z) * below;
          if (Math.abs(loc.x) > xMax) loc.x += ((loc.x < 0 ? -xMax : xMax) - loc.x) * below;
          q.copy(loc).multiplyScalar(R).applyQuaternion(headQuat).add(headC);
        }
      }
      // Tube around the centre line: wide side to side, thinner front to back, tapering to the tip.
      for (let s = 0; s < S; s++) {
        const tt = s / (S - 1);
        T.subVectors(ctr[Math.min(S - 1, s + 1)], ctr[Math.max(0, s - 1)]).normalize();
        n1.copy(side[s]).addScaledVector(T, -side[s].dot(T));
        if (n1.lengthSq() < 1e-8) n1.set(1, 0, 0);
        n1.normalize();
        n2.crossVectors(T, n1);
        const r = c.r0 * R * (1 - 0.82 * Math.pow(tt, 1.6)), ry = r * c.flat;
        for (let m = 0; m <= M; m++) {
          const ang = (m / M) * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
          const q = ctr[s];
          pos[v * 3] = q.x + n1.x * ca * r + n2.x * sa * ry;
          pos[v * 3 + 1] = q.y + n1.y * ca * r + n2.y * sa * ry;
          pos[v * 3 + 2] = q.z + n1.z * ca * r + n2.z * sa * ry;
          const nx = n1.x * ca * c.flat + n2.x * sa, ny = n1.y * ca * c.flat + n2.y * sa, nz = n1.z * ca * c.flat + n2.z * sa;
          const nl = Math.hypot(nx, ny, nz) || 1;
          nrm[v * 3] = nx / nl; nrm[v * 3 + 1] = ny / nl; nrm[v * 3 + 2] = nz / nl;
          v++;
        }
        if (cPos && cNrm) {
          // The card lies over the outer face of the lock, a little wider than it, bowed outwards.
          nOut.copy(n2); if (nOut.dot(this.out[s]) < 0) nOut.negate();
          const W = c.r0 * R * 2.15 * (1 - 0.3 * tt), q = ctr[s];
          for (let k = -1; k <= 1; k++) {
            const lift = ry * 0.7 + (1 - k * k) * W * 0.12;
            cPos[cv * 3] = q.x + n1.x * k * W * 0.5 + nOut.x * lift;
            cPos[cv * 3 + 1] = q.y + n1.y * k * W * 0.5 + nOut.y * lift;
            cPos[cv * 3 + 2] = q.z + n1.z * k * W * 0.5 + nOut.z * lift;
            const nx = nOut.x + n1.x * k * 0.35, ny = nOut.y + n1.y * k * 0.35, nz = nOut.z + n1.z * k * 0.35;
            const nl = Math.hypot(nx, ny, nz) || 1;
            cNrm[cv * 3] = nx / nl; cNrm[cv * 3 + 1] = ny / nl; cNrm[cv * 3 + 2] = nz / nl;
            cv++;
          }
        }
      }
    }
    (this.mesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.mesh.geometry.attributes.normal as THREE.BufferAttribute).needsUpdate = true;
    if (this.cards) {
      (this.cards.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (this.cards.geometry.attributes.normal as THREE.BufferAttribute).needsUpdate = true;
    }
  }
}

/**
 * Strand cards that cover the top of the head: each starts at the hairline, sweeps back
 * over the crown and ends low on the back of the head, where the hanging locks take over.
 * They sit just outside the crown shape, so they follow the hair's volume.
 */
function scalpCards(R: number, mat: THREE.Material) {
  const S2 = 18, N = 32, layers = 2, cols = 3;
  const C = new THREE.Vector3(0, 0.2 * R, -0.36 * R), rad = new THREE.Vector3(1.1 * R, 1.15 * R, 1.08 * R);
  // Distance from the head centre to the outside of the hair along direction d.
  const surf = (d: THREE.Vector3) => {
    const dx = d.x / rad.x, dy = d.y / rad.y, dz = d.z / rad.z, cx = -C.x / rad.x, cy = -C.y / rad.y, cz = -C.z / rad.z;
    const a = dx * dx + dy * dy + dz * dz, b = 2 * (dx * cx + dy * cy + dz * cz), c = cx * cx + cy * cy + cz * cz - 1;
    return Math.max((-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a), 1.07 * R);
  };
  const dir = (az: number, el: number) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const n = layers * N * S2 * cols;
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx: number[] = [];
  const d = new THREE.Vector3(), prev = new THREE.Vector3(), next = new THREE.Vector3(), tan = new THREE.Vector3(), across = new THREE.Vector3();
  let v = 0, seed = 21;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const at = (d0: THREE.Vector3, dm: THREE.Vector3, d1: THREE.Vector3, t: number, out: THREE.Vector3) =>
    out.copy(d0).multiplyScalar((1 - t) ** 2).addScaledVector(dm, 2 * t * (1 - t)).addScaledVector(d1, t * t).normalize();
  for (let L = 0; L < layers; L++) for (let i = 0; i < N; i++) {
    const az0 = -1.2 + (2.4 * (i + 0.5 * L)) / (N - 1) + (rnd() - 0.5) * 0.05;
    const el0 = 0.52 - 0.28 * Math.abs(az0);
    const az1 = az0 === 0 ? Math.PI : Math.sign(az0) * (Math.PI - Math.abs(az0) * 0.85);
    const d0 = dir(az0, el0), d1 = dir(az1, -0.7 + 0.12 * L), dm = d0.clone().add(d1).add(new THREE.Vector3(0, 1.4, 0)).normalize();
    const flip = rnd() < 0.5, lift = (0.012 + 0.018 * L) * R, W0 = (0.46 + rnd() * 0.08) * R;
    for (let s = 0; s < S2; s++) {
      const t = s / (S2 - 1);
      at(d0, dm, d1, t, d);
      at(d0, dm, d1, Math.max(0, t - 0.02), prev); at(d0, dm, d1, Math.min(1, t + 0.02), next);
      const r = surf(d) + lift;
      tan.copy(next).multiplyScalar(surf(next)).sub(prev.clone().multiplyScalar(surf(prev))).normalize();
      across.crossVectors(tan, d).normalize();
      const W = W0 * (1 - 0.3 * t);
      for (let k = 0; k < cols; k++) {
        const x = k - 1, bow = (1 - x * x) * W * 0.08;
        pos.set([d.x * (r + bow) + across.x * x * W * 0.5, d.y * (r + bow) + across.y * x * W * 0.5, d.z * (r + bow) + across.z * x * W * 0.5], v * 3);
        nrm.set([d.x, d.y, d.z], v * 3);
        uv.set([flip ? 1 - k / 2 : k / 2, 1 - t], v * 2);
        if (s < S2 - 1 && k < cols - 1) idx.push(v, v + 1, v + cols, v + 1, v + cols + 1, v + cols);
        v++;
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 1;
  return m;
}

interface Eye {
  group: THREE.Group; gaze: THREE.Group; lid: THREE.Mesh; lower: THREE.Mesh; brow: THREE.Mesh; browY: number; side: number;
}

// Fully closed eyelid angle. The resting angles come from each character's body: a low upper
// lid and a high lower lid make almond eyes, wider lids make round ones.
const LID_SHUT = 1.42;

export class Character {
  readonly group = new THREE.Group();
  look: Look;

  private parts: Record<string, THREE.Object3D> = {};
  private head = new THREE.Group();
  private torso = new THREE.Group();
  private hips = new THREE.Group();
  private skirtDir = new THREE.Vector3(0, -1, 0);
  /** Star navigator: which way her cape hangs, and the lantern's swing as her hand moves. */
  private capeUp = new THREE.Vector3(0, 1, 0);
  private lanternPrev = new THREE.Vector3();
  private lanternSwing = new THREE.Vector2();
  private eyes: Eye[] = [];
  private mouth!: THREE.Mesh;
  private mouthPos!: THREE.BufferAttribute;
  private chains: Chain[] = [];
  private chainRoot = new THREE.Group();
  private hair: HairClumps | null = null;
  /** The realistic character: a rigged model loaded from a file instead of built from shapes. */
  private rigged: RiggedModel | null = null;
  /** Called when the body's measurements change after loading (so the camera can re-frame). */
  onBodyChange: (() => void) | null = null;
  /** Called when a model fails to load. */
  onLoadError: ((msg: string) => void) | null = null;
  /** How much taller the upper-body view is than "from the hips up" (for bodies whose hips sit high). */
  upperView = 1;
  private lidOpen = -0.78; private lowerLid = -2.15;
  /** The rooster's lower beak, which opens with the mouth. */
  private beakLow: THREE.Object3D | null = null;
  /** The mighty islander's chin beard (drops with the jaw) and moustache halves (lift with a smile). */
  private chinBeard: THREE.Object3D | null = null;
  private mustache: THREE.Object3D[] = [];
  private static readonly MOUTH_N = 16;

  constructor(look: Look) {
    this.look = { ...look };
    this.build();
  }

  setLook(look: Look) {
    this.look = { ...look };
    this.dispose();
    this.build();
  }

  private dispose() {
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => {
          (x as THREE.MeshToonMaterial).map?.dispose();
          x.dispose();
        });
      }
    });
    this.group.clear(); this.head = new THREE.Group(); this.torso = new THREE.Group();
    this.hips = new THREE.Group(); this.chainRoot = new THREE.Group();
    this.parts = {}; this.eyes = []; this.chains = []; this.hair = null; this.rigged = null;
  }

  // ------------------------------------------------------------------ build
  private build() {
    const L = this.look, B = BODIES[L.body] ?? BODIES.voyager;
    Object.assign(P, B.p);
    const file = MODEL_FILES[L.body];
    this.upperView = file?.upperView ?? 1;
    if (file) {
      // Load the rigged model; once it arrives, measure it so the rig and camera match its body.
      const base = `${import.meta.env.BASE_URL}characters/`;
      const model = new RiggedModel(base + file.model, file.face ? base + file.face : null, (m) => {
        if (this.rigged !== model) return;          // the look changed while it was loading
        if (m.size) Object.assign(P, m.size);
        this.onBodyChange?.();
      }, () => this.onLoadError?.(`The ${file.name} could not be loaded.`), { toon: file.toon, armClear: file.armClear });
      this.rigged = model;
      this.group.add(model.group);
      return;
    }
    const sp = B.species, b = B.bulk, hs = B.hips, prof = B.profile;
    const bird = sp === 'bird', pig = sp === 'pig';
    const V = L.outfit === 'voyager';
    // Every outfit except the two tunic ones leaves shoulders, arms and feet bare.
    const bare = L.outfit !== 'dress' && L.outfit !== 'shorts';
    const skin = toon(L.skin), top = toon(L.topColor), bottom = toon(L.bottomColor, { side: THREE.DoubleSide });
    const accent = toon(L.accentColor), boot = toon(shade(L.accentColor, 0.92));
    const add = (name: string, o: THREE.Object3D) => { this.parts[name] = o; this.group.add(o); return o; };
    const seg = (rTop: number, rBot: number, mat: THREE.Material) =>
      new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 1, 18, 1), mat);
    const ball = (r: number, mat: THREE.Material) => new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);
    const legMat = bird ? toon('#f0a531') : skin, hoofMat = toon('#5a3a32');
    // Rooster parts share two shapes: a round blob stretched into feathers, and a tapered toe.
    const featherGeo = new THREE.SphereGeometry(1, 14, 10);
    const toeGeo = new THREE.ConeGeometry(1, 1, 8).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    // The mighty islander's wrap outfit comes with his tattoos: bands on both upper arms,
    // a row of small sea turtles on his right forearm, and a design over his left shoulder.
    const inked = L.outfit === 'wrap';
    const rope = inked ? toon('#ffffff', { map: ropeTexture(L.accentColor, 2, 5) }) : accent;
    const cord = inked ? toon('#ffffff', { map: ropeTexture(L.accentColor, 1, 1) }) : accent;

    for (const s of ['L', 'R']) {
      add('upperArm' + s, seg(0.05 * b, 0.042 * b, inked ? toon('#ffffff', { map: tattooTexture(L.skin, s === 'L' ? 'shoulder' : 'band') }) : skin));
      add('foreArm' + s, seg(0.041 * b, 0.033 * b, inked && s === 'R' ? toon('#ffffff', { map: tattooTexture(L.skin, 'turtle') }) : skin));
      add('shoulder' + s, ball((bare ? 0.056 : 0.074) * b, bare ? skin : top));
      add('elbow' + s, ball(0.042 * b, skin));
      if (pig) {
        // A dark cloven hoof: a rounded cuff that widens from the wrist, ending in two blunt toes.
        const h = new THREE.Group();
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.036, 0.06, 16), hoofMat);
        cuff.scale.z = 0.85; cuff.position.y = -0.012; h.add(cuff);
        for (const tx of [-1, 1]) {
          const toe = ball(0.026, hoofMat); toe.scale.set(0.95, 1.45, 1.1); toe.position.set(tx * 0.02, 0.022, 0); h.add(toe);
        }
        add('hand' + s, h);
      } else if (bird) {
        // Wing tips: a feathered hand, with four long finger feathers fanning from a small palm.
        const h = new THREE.Group(), sgn = s === 'L' ? 1 : -1;
        const palm = new THREE.Mesh(featherGeo, skin);
        palm.scale.set(0.036, 0.045, 0.024); palm.position.y = -0.05; h.add(palm);
        for (const [a, len] of [[-0.62, 0.062], [-0.2, 0.082], [0.16, 0.086], [0.5, 0.072]]) {
          const pivot = new THREE.Group(), f = new THREE.Mesh(featherGeo, skin);
          f.scale.set(0.021, len, 0.012); f.position.y = len * 0.8;
          pivot.add(f); pivot.position.y = -0.06; pivot.rotation.z = a * sgn; h.add(pivot);
        }
        add('hand' + s, h);
      } else {
        const hand = ball(0.05 * b, skin); hand.geometry.scale(1, 1.25, 0.8); add('hand' + s, hand);
      }
      // The piglet's legs are short straight stumps.
      add('thigh' + s, pig ? seg(0.085, 0.07, skin) : seg(0.082 * b, 0.056 * b, skin));
      add('shin' + s, bird ? seg(0.021, 0.018, legMat) : pig ? seg(0.07, 0.066, skin) : seg(0.055 * b, 0.037 * b, skin));
      add('knee' + s, ball(bird ? 0.024 : pig ? 0.07 : 0.055 * b, legMat));
      if (bird) {
        // Three long toes forward and a short one back, around a round ankle.
        const foot = new THREE.Group();
        const hub = new THREE.Mesh(featherGeo, legMat); hub.scale.setScalar(0.026); hub.position.set(0, 0.004, -0.045); foot.add(hub);
        for (const a of [-0.5, 0, 0.5, Math.PI]) {
          const len = a === Math.PI ? 0.05 : a ? 0.105 : 0.125;
          const t = new THREE.Mesh(toeGeo, legMat);
          t.scale.set(0.019, 0.015, len); t.rotation.y = a; t.rotation.x = 0.1; t.position.set(0, -0.004, -0.045); foot.add(t);
        }
        add('foot' + s, foot);
      } else if (pig) {
        // A flat-bottomed hoof the width of the leg, with two toes at the front.
        const foot = new THREE.Group();
        const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 0.062, 20), hoofMat);
        heel.position.set(0, -0.004, -0.045); foot.add(heel);
        for (const tx of [-1, 1]) {
          const toe = ball(0.04, hoofMat); toe.scale.set(0.9, 0.78, 1.3); toe.position.set(tx * 0.034, -0.004, 0.0); foot.add(toe);
        }
        add('foot' + s, foot);
      } else if (bare) {
        const foot = ball(0.047 * b, skin); foot.geometry.scale(0.95, 0.62, 1.95); add('foot' + s, foot);
      } else {
        add('sleeve' + s, seg(0.07, 0.063, top));
        add('cuff' + s, seg(0.04, 0.04, accent));
        add('bootTop' + s, seg(0.062, 0.058, boot));
        const foot = ball(0.07, boot); foot.geometry.scale(0.92, 0.72, 1.55); add('foot' + s, foot);
      }
      if (L.outfit === 'shorts') add('shortLeg' + s, seg(0.098, 0.088, bottom));
      if (inked) {
        // Woven rope armbands and wide wrist cuffs.
        const band = seg(0.053 * b, 0.05 * b, rope); band.geometry.scale(1, 1.5, 1); add('band' + s, band);
        const cuff = seg(0.041 * b, 0.037 * b, rope); cuff.geometry.scale(1, 2.3, 1).translate(0, 0.6, 0); add('cuff' + s, cuff);
        // His left shoulder is tattooed all the way round.
        if (s === 'L') (this.parts.shoulderL as THREE.Mesh).material = toon('#ffffff', { map: tattooTexture(L.skin, 'cap') });
      }
      if (L.body === 'mighty') {
        // Big friendly hands with a thumb and fingers, and broad feet with toes.
        const inner = s === 'L' ? -1 : 1, r = 0.05 * b;
        const fingers = [-0.6, -0.2, 0.2, 0.6].map((x, i) => [x * r * inner, r * (1.0 - (i === 0 || i === 3 ? 0.13 : 0)), 0, r * 0.3, r * 0.5, r * 0.34]);
        fingers.push([inner * r * 0.92, r * 0.12, r * 0.12, r * 0.3, r * 0.56, r * 0.34, inner * 0.5]);
        this.parts['hand' + s].add(blobs(fingers, skin, 1, 10));
        const foot = this.parts['foot' + s] as THREE.Mesh, fr = 0.047 * b;
        foot.geometry.scale(1.18, 1.12, 0.92);
        foot.add(blobs([0, 1, 2, 3, 4].map((i) => [inner * fr * (0.82 - i * 0.42), -fr * 0.2, fr * (1.72 - i * i * 0.035), fr * (i ? 0.25 : 0.33), fr * (i ? 0.25 : 0.3), fr * 0.34]), skin, 1, 10));
      }
    }
    add('neck', seg(0.043 * b, 0.05 * b, bird ? top : skin));
    if (bird) {
      // The neck is a ruff of golden feathers that flares out over the shoulders; the thighs and
      // wings end in cuffs of cream feather tips.
      const gold = toon('#ffffff', { map: featherTexture(L.topColor, 3, 4, 0.24), alphaTest: 0.5, side: THREE.DoubleSide });
      const cream = toon('#ffffff', { map: featherTexture(L.skin, 2), alphaTest: 0.5, side: THREE.DoubleSide });
      const neck = this.parts.neck as THREE.Mesh;
      neck.geometry.dispose(); neck.geometry = new THREE.CylinderGeometry(0.082, 0.12, 1, 20, 1, true);
      neck.material = gold;
      for (const s of ['L', 'R']) {
        const thighCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.07, 0.42, 14, 1, true), cream);
        thighCuff.position.y = -0.37; this.parts['thigh' + s].add(thighCuff);
        // Round off the top of the thigh where it meets the body.
        const haunch = new THREE.Mesh(featherGeo, skin);
        haunch.scale.set(0.082 * b, 0.3, 0.082 * b); haunch.position.y = 0.5; this.parts['thigh' + s].add(haunch);
        const wingCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.06, 0.75, 14, 1, true), cream);
        wingCuff.position.y = -0.2; this.parts['foreArm' + s].add(wingCuff);
      }
    }
    if (L.body === 'little') {
      // Short, chubby toddler feet.
      for (const s of ['L', 'R']) (this.parts['foot' + s] as THREE.Mesh).geometry.scale(1.05, 1.2, 0.66);
    }

    // Torso: a lathe shape, flattened front to back.
    const torsoMesh = new THREE.Mesh(new THREE.LatheGeometry(vec2s(bare ? prof : TUNIC), 32), bare ? skin : top);
    torsoMesh.scale.z = pig ? PIG_DEPTH : 0.72;
    this.torso.add(torsoMesh);
    // A point on the torso surface (front, or back when `back`), for necklaces, spots and straps.
    const onChest = (x: number, y: number, lift: number, back = false) => {
      const r = slice(prof, y, y, 1, 1)[0].x, z = 0.72 * Math.sqrt(Math.max(0, r * r - x * x)) + lift;
      return new THREE.Vector3(x, y, back ? -z : z);
    };
    if (L.body === 'mighty') {
      // A big round belly that sits forward of the chest, with a belly button.
      const belly = ball(0.19, skin); belly.scale.set(0.95, 1.24, 0.87); belly.position.set(0, 0.18, 0.066);
      const navel = ball(0.01, toon(shade(L.skin, 0.6))); navel.scale.set(0.9, 1.3, 0.5); navel.position.set(0, 0.085, 0.213);
      this.torso.add(belly, navel);
    }
    if (V) {
      // Crop top over bare shoulders and midriff, and a pearl necklace with a shell pendant.
      const band = new THREE.Mesh(new THREE.LatheGeometry(slice(prof, 0.245, 0.43, 10, 1.05), 40, Math.PI),
        toon('#ffffff', { map: topTexture(L.topColor), alphaTest: 0.5, side: THREE.DoubleSide }));
      band.scale.z = 0.72;
      const cordPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 16; i++) { const t = i / 8 - 1; cordPts.push(onChest(t * 0.1, 0.468 + 0.07 * t * t, 0.006)); }
      const silver = toon('#dfe4e8');
      const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPts), 32, 0.0028, 5, false), silver);
      const pearl = toon('#fbf6ee');
      for (const i of [-6, -4, 4, 6]) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), pearl);
        b.position.copy(cordPts[8 + i]); cord.add(b);
      }
      // Oval pendant: abalone shell set in a silver rim, with a small engraved wave.
      const pendant = new THREE.Group();
      const pw = 0.024, ph = 0.033;
      const face = new THREE.Mesh(new THREE.CircleGeometry(1, 32), toon('#ffffff', { map: abaloneTexture() }));
      face.scale.set(pw, ph, 1); face.position.z = 0.004;
      const back = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.006, 32), silver);
      back.rotation.x = Math.PI / 2; back.scale.set(pw * 1.12, 1, ph * 1.1);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 6, 40), silver);
      rim.scale.set(pw, ph, 0.06); rim.position.z = 0.004;
      const wavePts: THREE.Vector3[] = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12; wavePts.push(new THREE.Vector3((t - 0.5) * 1.7 * pw, ph * (0.35 + 0.18 * Math.sin(t * Math.PI * 2.2)), 0.0055)); }
      const wave = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wavePts), 24, 0.0018, 4, false), silver);
      const bail = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0022, 6, 16), silver);
      bail.position.set(0, ph + 0.005, 0.002);
      pendant.add(back, face, rim, wave, bail);
      pendant.position.copy(onChest(0, 0.425, 0.012)); pendant.rotation.x = -0.32;
      this.torso.add(band, cord, pendant);
    } else if (L.outfit === 'wrap') {
      // The torso is stretched to the shoulders every frame; these undo that for round things on it.
      const wx = P.shoulderHalf * 5.6, wy = P.torso / 0.52, wz = P.shoulderHalf * 5.5;
      // Tattoo over his left shoulder, upper chest and shoulder blade, painted on the skin.
      torsoMesh.material = toon('#ffffff', { map: chestTattooTexture(L.skin, prof, (wx + wz * 0.72) / 2, wy) });
      // Necklace of big cream shells and wooden beads, low on the chest and round the back of the neck.
      const U = (t: number, back = false) => onChest(0.128 * Math.sin(t * Math.PI / 2), back ? 0.52 + 0.03 * t * t : 0.41 + 0.14 * t * t, 0.012, back);
      const loop: THREE.Vector3[] = [];
      for (let i = -8; i < 8; i++) loop.push(U(i / 8));
      for (let i = 8; i > -8; i--) loop.push(U(i / 8, true));
      const string = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop, true), 64, 0.0035, 5, true), toon('#6b4a2e'));
      const shells: number[][] = [], slits: number[][] = [], beads: number[][] = [];
      for (let i = -3; i <= 3; i++) {
        const t = i * 0.2, p = U(t), sz = 0.033 - Math.abs(i) * 0.0025, lean = -t * 0.75;
        p.x += Math.sin(-lean) * sz * 0.9 / wx; p.y -= Math.cos(lean) * sz * 1.05 / wy; p.z += 0.008 / wz;
        shells.push([p.x, p.y, p.z, sz * 0.72 / wx, sz * 1.1 / wy, sz * 0.5 / wz, lean]);
        slits.push([p.x, p.y, p.z + sz * 0.43 / wz, sz * 0.1 / wx, sz * 0.8 / wy, sz * 0.14 / wz, lean]);
      }
      for (const a of [0.1, 0.3, 0.5, 0.69, 0.79, 0.89, 0.98]) for (const sg of [-1, 1]) {
        const p = U(a * sg); beads.push([p.x, p.y, p.z + 0.004 / wz, 0.016 / wx, 0.016 / wy, 0.016 / wz]);
      }
      for (let i = -3; i <= 3; i++) { const p = U(i / 4.5, true); beads.push([p.x, p.y, p.z, 0.016 / wx, 0.016 / wy, 0.016 / wz]); }
      this.torso.add(string, blobs(shells, toon('#f6ead2')), blobs(slits, toon('#a37f58'), 1, 8), blobs(beads, toon('#7a4526'), 1, 10));
    } else if (L.outfit === 'sundress') {
      // Bodice: cut straight across the chest at armpit height; its lower edge tucks under the skirt's high waist.
      const dress = new THREE.Mesh(new THREE.LatheGeometry(slice(prof, 0.2, 0.425, 8, 1.07), 40, Math.PI),
        toon('#ffffff', { map: printTexture(L.topColor, 3, 0.62), side: THREE.DoubleSide }));
      dress.scale.z = 0.8;
      // Thin straps from the top corners of the bodice over each shoulder to the back.
      const strapMat = toon(L.topColor);
      for (const sx of [-1, 1]) {
        const x = sx * 0.1;
        const pts = [onChest(x, 0.41, 0.014), onChest(x, 0.485, 0.012), new THREE.Vector3(x * 0.95, 0.552, 0),
          onChest(x, 0.485, 0.012, true), onChest(x, 0.41, 0.014, true)];
        this.torso.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0115, 6, false), strapMat));
      }
      // The skirt is gathered at a high waist, halfway up the tummy. Its upper part moves with the
      // torso; the part below the hips hangs from the hips (see the skirt further down).
      const seam = (0.27 / 0.52) * P.torso;
      const upper = gatheredSkirt([[0.232, -0.01], [0.229, 0], [0.19, 0.1], [0.16, seam - 0.014], [0.148, seam + 0.012]], seam, -0.125);
      upper.scale(1 / ((P.shoulderHalf / 0.2) * 1.12), 0.52 / P.torso, 1 / ((P.shoulderHalf / 0.2) * 1.1));
      upper.computeVertexNormals();
      this.torso.add(dress, new THREE.Mesh(upper, toon('#ffffff', { map: printTexture(L.topColor, 4, 0.95), side: THREE.DoubleSide })));
    } else if (L.outfit === 'gown') {
      const gold = toon(L.accentColor);
      // Fitted bodice with a V neckline and shoulder straps (the openings are cut from the texture).
      const bodice = new THREE.Mesh(new THREE.LatheGeometry(slice(prof, 0.0, 0.54, 27, 1.045), 48, Math.PI),
        toon('#ffffff', { map: bodiceTexture(L.topColor, L.accentColor), alphaTest: 0.5, side: THREE.DoubleSide }));
      bodice.scale.z = 0.72;
      // A slim gold collar resting on her collarbones.
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.0095, 8, 36), gold);
      collar.rotation.x = Math.PI / 2 + 0.35; collar.scale.set(1, 1.28, 0.75); collar.position.set(0, 0.545, 0.019);
      this.torso.add(bodice, collar);
      // Round gold clasps where the cape fastens in front of each shoulder.
      for (const sx of [-1, 1]) {
        const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 10), gold);
        clasp.scale.z = 0.5; clasp.position.copy(onChest(sx * 0.148, 0.492, 0.012)); this.torso.add(clasp);
      }
      // The cape drapes over both shoulders and falls down her back to the ground. It hangs from
      // the shoulder line as its own part, so it stays nearly upright when she leans.
      const SH = P.shoulderHalf, floor = -(P.torso + P.upperLeg + P.lowerLeg + P.ankleH) + 0.012;
      const capeG = drapeGeometry([
        [0.092, 0.055, 0.055, 2.2, 0], [0.078, 0.13, 0.09, 2.25, -0.005], [0.05, SH + 0.055, 0.118, 2.25, -0.01], [-0.1, SH + 0.09, 0.14, 1.9, -0.02],
        [-0.3, SH + 0.14, 0.155, 1.72, -0.03], [-0.52, SH + 0.18, 0.175, 1.62, -0.03], [-0.76, SH + 0.21, 0.235, 1.62, -0.03],
        [-1.0, SH + 0.25, 0.31, 1.62, -0.03], [-1.2, SH + 0.285, 0.37, 1.62, -0.03], [floor, SH + 0.31, 0.42, 1.62, -0.03],
      ], 3, 40, 6, 0.045);
      const cape = new THREE.Group();
      cape.add(new THREE.Mesh(capeG, toon('#ffffff', { map: capeTexture(L.topColor, L.accentColor), side: THREE.FrontSide })));
      // The lining is a plain lighter blue with the same gold edge.
      const lining = canvasTex(256, 512, 1, false, (g) => {
        g.fillStyle = mix(L.topColor, '#3d63c4', 0.3); g.fillRect(0, 0, 256, 512);
        g.fillStyle = L.accentColor; g.fillRect(0, 498, 256, 7); g.fillRect(0, 0, 2, 512); g.fillRect(254, 0, 2, 512);
      });
      cape.add(new THREE.Mesh(capeG, toon('#ffffff', { map: lining, side: THREE.BackSide })));
      add('cape', cape);
    } else if (L.outfit === 'natural') {
      if (bird) {
        // A proud, puffed-out breast.
        const breast = new THREE.Mesh(featherGeo, skin);
        breast.scale.set(0.17, 0.17, 0.14); breast.position.set(0, 0.33, 0.055);
        // Golden neck feathers over the shoulders, coming to a point on the upper breast.
        const goldMat = toon(L.topColor);
        const hackles = new THREE.Mesh(new THREE.LatheGeometry(slice(prof, 0.3, 0.56, 10, 1.1), 36),
          toon('#ffffff', { map: featherTexture(L.topColor, 4), alphaTest: 0.5, side: THREE.DoubleSide }));
        hackles.scale.z = 0.72;
        this.torso.add(breast, hackles);
        for (const [x, y, len] of [[0, 0.375, 0.085], [-0.07, 0.4, 0.065], [0.07, 0.4, 0.065]]) {
          const bib = new THREE.Mesh(featherGeo, goldMat);
          bib.scale.set(0.055, len, 0.02); bib.position.set(x, y, 0.19 - Math.abs(x) * 0.3); bib.rotation.set(0.12, 0, x * 3);
          this.torso.add(bib);
        }
      } else if (pig) {
        // A few soft light-brown spots on the belly, sides and back. Each is a tilted oval patch
        // wrapped onto the body surface: [angle around the body (0 = front), height, width, height, tilt].
        const spot = toon(L.topColor, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        const spots = [[-0.42, 0.03, 0.05, 0.05, 0.6], [-0.3, 0.23, 0.029, 0.028, 0.3], [0.46, 0.17, 0.034, 0.036, -0.3],
          [0.36, 0.035, 0.019, 0.02, 0], [1.5, 0.2, 0.04, 0.062, 0.4], [1.75, 0.02, 0.021, 0.022, 0], [-1.5, 0.06, 0.032, 0.04, 0],
          [-1.25, -0.04, 0.016, 0.02, 0], [Math.PI + 0.4, 0.3, 0.052, 0.05, -0.5], [Math.PI + 0.62, 0.13, 0.019, 0.026, 0]];
        for (const [a0, y0, ru, rv, tilt] of spots) {
          const g = new THREE.RingGeometry(0.0001, 1, 20, 3), gp = g.attributes.position as THREE.BufferAttribute;
          const c = Math.cos(tilt), sn = Math.sin(tilt);
          for (let i = 0; i < gp.count; i++) {
            const u = gp.getX(i) * ru, v = gp.getY(i) * rv;
            const y = y0 + u * sn + v * c, r = slice(prof, y, y, 1, 1.006)[0].x, a = a0 + (u * c - v * sn) / r;
            gp.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r * PIG_DEPTH);
          }
          g.computeVertexNormals();
          this.torso.add(new THREE.Mesh(g, spot));
        }
      }
    } else {
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.022, 8, 28), accent);
      belt.rotation.x = Math.PI / 2; belt.position.y = 0.1; belt.scale.y = 0.72;
      const cord = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.009, 6, 24), toon('#7a5230'));
      cord.rotation.x = Math.PI / 2 - 0.5; cord.position.set(0, 0.5, 0.035);
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), toon('#fff3e2'));
      shell.scale.set(1, 1.15, 0.5); shell.position.set(0, 0.445, 0.142);
      this.torso.add(belt, cord, shell);
    }
    this.group.add(this.torso);

    // Hips: pelvis plus a skirt, or a tail for the animals.
    const clothHips = L.outfit === 'wrap' || L.outfit === 'sundress' || L.outfit === 'gown';
    const pelvis = ball(0.15 * hs, V ? toon('#d6b47c') : clothHips ? bottom : bare ? skin : bottom);
    pelvis.scale.set(1.08, 0.78, 0.8); pelvis.position.y = 0.01;
    this.hips.add(pelvis);
    const lathe = (pts: number[][], mat: THREE.Material) =>
      new THREE.Mesh(new THREE.LatheGeometry(vec2s(pts.map(([r, y]) => [r * hs, y])), 40, Math.PI), mat);
    if (V) {
      const sk = new THREE.Group();
      const grassPts = vec2s([[0.162, 0.11], [0.19, 0.02], [0.222, -0.12], [0.254, -0.3], [0.272, -0.45]]);
      const grass = new THREE.Mesh(new THREE.LatheGeometry(grassPts, 40, Math.PI),
        toon('#ffffff', { map: grassTexture(), alphaTest: 0.5, side: THREE.DoubleSide }));
      const wrapPts = vec2s([[0.17, 0.125], [0.2, 0.03], [0.232, -0.12], [0.266, -0.3], [0.276, -0.37]]);
      const wrap = new THREE.Mesh(new THREE.LatheGeometry(wrapPts, 40, Math.PI),
        toon('#ffffff', { map: skirtTexture(L.bottomColor, mix(L.accentColor, '#f6b13d', 0.6)), alphaTest: 0.5, side: THREE.DoubleSide }));
      grass.scale.z = wrap.scale.z = 0.85;
      // Sash tied in a knot on her right hip.
      const sash = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 8, 36), accent);
      sash.rotation.x = Math.PI / 2; sash.position.y = 0.075; sash.scale.y = 0.85;
      const knot = ball(0.042, accent); knot.scale.set(1, 1.1, 0.75); knot.position.set(-0.15, 0.07, 0.115);
      sk.add(grass, wrap, sash, knot);
      for (const [dx, len, tilt] of [[-0.012, 0.09, 0.15], [0.02, 0.065, -0.2]]) {
        const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, len, 4, 8), accent);
        tail.scale.z = 0.45; tail.position.set(-0.15 + dx, 0.05 - len * 0.55, 0.13); tail.rotation.z = tilt; tail.rotation.x = -0.15;
        sk.add(tail);
      }
      this.parts.skirt = sk; this.group.add(sk);
    } else if (L.outfit === 'wrap') {
      // Knee-length wrap: wide all the way down, with an overlapping front panel.
      const sk = new THREE.Group(), dz = 0.92;
      const wrap = lathe([[0.232, 0.1], [0.236, 0.0], [0.242, -0.13], [0.248, -0.26], [0.254, -0.39]],
        toon('#ffffff', { map: lavaTexture(L.bottomColor, '#ffffff'), side: THREE.DoubleSide }));
      wrap.scale.z = dz;
      const front = 0.24 * hs * dz;
      const fs = new THREE.Shape();
      fs.moveTo(-0.085, -0.03); fs.lineTo(0.085, -0.03); fs.lineTo(0.08, -0.31); fs.lineTo(0, -0.365); fs.lineTo(-0.08, -0.31); fs.closePath();
      const flap = new THREE.Mesh(new THREE.ShapeGeometry(fs), toon(shade(L.bottomColor, 0.8), { side: THREE.DoubleSide }));
      flap.position.set(0, 0, front + 0.012); flap.rotation.x = -0.055;
      // Rope belt that sags a little at the front under his belly, tied in a bow with two hanging ends.
      const rx = 0.236 * hs + 0.014, rz = rx * dz, beltPts: THREE.Vector3[] = [];
      const dip = (a: number) => 0.05 - 0.075 * Math.max(0, Math.cos(a)) ** 2;
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; beltPts.push(new THREE.Vector3(Math.sin(a) * rx, dip(a), Math.cos(a) * rz)); }
      const beltMat = toon('#ffffff', { map: ropeTexture(L.accentColor, 1, 46) });
      const belt = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beltPts, true), 72, 0.023, 8, true), beltMat);
      const ky = dip(0) - 0.012, kz = rz + 0.03;
      const knot = ball(0.036, cord); knot.scale.set(1.15, 0.95, 0.8); knot.position.set(0, ky, kz);
      // He carries his middle forward, so the wrap sits forward of the hips too.
      const skIn = new THREE.Group(); skIn.position.z = 0.035; skIn.scale.z = 0.9; sk.add(skIn);
      skIn.add(wrap, flap, belt, knot);
      for (const sx of [-1, 1]) {
        const bow = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.013, 6, 16), cord);
        bow.scale.set(1.25, 0.8, 1); bow.position.set(sx * 0.058, ky - 0.018, kz - 0.006); bow.rotation.set(-0.2, 0, sx * 0.5);
        const end = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.15, 4, 8), cord);
        end.position.set(sx * 0.028, ky - 0.11, kz + 0.004); end.rotation.z = sx * 0.12;
        const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 8), accent);
        tassel.position.set(sx * 0.04, ky - 0.215, kz + 0.004);
        skIn.add(bow, end, tassel);
      }
      this.parts.skirt = sk; this.group.add(sk);
    } else if (L.outfit === 'sundress') {
      // The lower part of the little flared skirt, from the hips to a hem at mid-thigh.
      const sk = new THREE.Group();
      const lower = gatheredSkirt([[0.27, -0.125], [0.252, -0.07], [0.227, 0], [0.214, 0.035]], (0.27 / 0.52) * P.torso, -0.125);
      sk.add(new THREE.Mesh(lower, toon('#ffffff', { map: printTexture(L.topColor, 4, 0.5), side: THREE.DoubleSide })));
      this.parts.skirt = sk; this.group.add(sk);
    } else if (L.outfit === 'gown') {
      // A floor-length A-line skirt with soft folds, covering her feet.
      const sk = new THREE.Group(), hem = -(P.upperLeg + P.lowerLeg + P.ankleH) + 0.01, PI = Math.PI;
      const skirt = new THREE.Mesh(drapeGeometry([
        [0.1, 0.118, 0.085, PI], [0, 0.158, 0.12, PI], [-0.15, 0.195, 0.162, PI], [-0.38, 0.245, 0.215, PI],
        [-0.62, 0.3, 0.27, PI], [hem * 0.87, 0.345, 0.312, PI], [hem, 0.385, 0.35, PI],
      ], 3, 54, 9, 0.055), toon('#ffffff', { map: gownTexture(L.topColor, L.accentColor), side: THREE.DoubleSide }));
      sk.add(skirt);
      this.parts.skirt = sk; this.group.add(sk);
    } else if (L.outfit === 'dress') {
      const pts = [[0.15, 0.1], [0.19, 0.02], [0.26, -0.13], [0.33, -0.27], [0.345, -0.3]].map(([r, y]) => new THREE.Vector2(r, y));
      const skirt = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), bottom);
      skirt.scale.z = 0.85;
      const hem = new THREE.Mesh(new THREE.TorusGeometry(0.343, 0.014, 6, 32), accent);
      hem.rotation.x = Math.PI / 2; hem.position.y = -0.3; hem.scale.y = 0.85;
      const sk = new THREE.Group(); sk.add(skirt, hem);
      this.parts.skirt = sk; this.group.add(sk);
    }
    if (bird) {
      // A tall fan of curved sickle feathers in two colours: each one rises from the rump, arches
      // back and curls over at the tip. They splay a little to both sides so the fan shows from the front.
      const tail = new THREE.Group();
      const sickle = new THREE.Shape();
      sickle.moveTo(0, 0);
      sickle.bezierCurveTo(-0.03, 0.3, 0.2, 0.5, 0.4, 0.2);
      sickle.bezierCurveTo(0.25, 0.33, 0.13, 0.25, 0.09, 0);
      const sickleGeo = new THREE.ExtrudeGeometry(sickle, { depth: 0.016, bevelEnabled: false, curveSegments: 10 });
      sickleGeo.translate(0, 0, -0.008).rotateY(Math.PI / 2);
      const tailMats = [toon(L.accentColor), toon(L.bottomColor)];
      const plumes = [[0.3, 1.0, 0.05], [0.05, 0.96, 0.5], [-0.3, 0.84, -0.75], [0.05, 0.92, -0.45], [-0.3, 0.86, 0.8],
        [-0.65, 0.68, 0.4], [-1.0, 0.5, 0], [-0.65, 0.66, -0.4]];
      plumes.forEach(([pitch, size, yaw], i) => {
        const f = new THREE.Mesh(sickleGeo, tailMats[i % 2]);
        f.rotation.order = 'YXZ'; f.rotation.set(pitch, yaw, 0); f.scale.setScalar(size * 1.25);
        tail.add(f);
      });
      // Soft white fluff where the tail meets the body.
      for (const [x, y, z, r] of [[0, -0.02, -0.03, 0.06], [-0.045, 0.0, 0.0, 0.045], [0.045, 0.0, 0.0, 0.045]]) {
        const puff = new THREE.Mesh(featherGeo, skin);
        puff.scale.set(r, r * 0.9, r * 1.1); puff.position.set(x, y, z); tail.add(puff);
      }
      tail.position.set(0, 0.06, -0.085); tail.rotation.y = 0.3;
      this.hips.add(tail);
    } else if (pig) {
      // A curly tail: a spiral that winds tighter towards its tip, poking out of the rump.
      const pts: THREE.Vector3[] = [new THREE.Vector3(0, -0.035, 0.05)];
      for (let i = 0; i <= 28; i++) {
        const t = i / 28, a = -Math.PI / 2 + t * Math.PI * 3.1, r = 0.052 - 0.04 * t;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0.015 + Math.sin(a) * r, -0.016 - t * 0.07));
      }
      const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.013, 7, false), toon(shade(L.skin, 0.9)));
      const tip = ball(0.013, tail.material); tip.position.copy(pts[pts.length - 1]); tail.add(tip);
      tail.position.set(0, 0.03, -0.245);
      this.hips.add(tail);
    }
    this.group.add(this.hips);

    if (L.prop !== 'none') add('prop', L.prop === 'spear' ? this.buildSpear() : L.prop === 'lantern' ? this.buildLantern() : this.buildOar());
    if (L.companion === 'owl') add('owl', this.buildOwl());

    this.buildHead(skin);
    this.group.add(this.head, this.chainRoot);
  }

  /**
   * A carved wooden paddle with a broad teardrop blade, painted with stacked waves.
   * Its origin is the spot her hand grips.
   */
  private buildOar() {
    const oar = new THREE.Group(), len = 1.85, grip = 0.32;
    const wood = toon('#c48d52'), pale = toon('#d9ab70');
    // Blade: narrow neck at the shaft, swelling to a wide rounded tip.
    const H = 0.6, W = 0.14;
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.bezierCurveTo(0.05, 0.035, 0.135, 0.19, 0.132, 0.37);
    sh.bezierCurveTo(0.128, 0.52, 0.07, H, 0, H);
    sh.bezierCurveTo(-0.07, H, -0.128, 0.52, -0.132, 0.37);
    sh.bezierCurveTo(-0.135, 0.19, -0.05, 0.035, 0, 0);
    const bladeG = new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 24 });
    bladeG.translate(0, 0, -0.007);
    // Map the flat faces onto the painted texture: u across the blade, v from neck to tip.
    const pos = bladeG.attributes.position, uv = bladeG.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + W) / (2 * W), pos.getY(i) / H);
    const face = toon('#ffffff', { map: oarBladeTexture() });
    const blade = new THREE.Mesh(bladeG, [face, pale]); // group 0 = faces, group 1 = edges
    const bladeBase = len * (1 - grip) - H;
    blade.position.y = bladeBase;
    // The shaft stops at the neck so it doesn't poke through the painting,
    // then a short tapered spine blends it into the blade.
    const top = bladeBase + 0.06, bottom = -len * grip;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, top - bottom, 12), wood);
    shaft.position.y = (top + bottom) / 2;
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.016, 0.1, 10), wood);
    spine.scale.z = 0.95; spine.position.y = top + 0.05;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), wood);
    knob.scale.set(1, 1.3, 1); knob.position.y = bottom;
    oar.add(shaft, spine, knob, blade);
    return oar;
  }

  /** A tall fishing spear with a carved bone tip and woven bindings. Its origin is the grip. */
  private buildSpear() {
    const g = new THREE.Group(), len = 1.95, grip = 0.38;
    const wood = toon('#6a3f22'), bone = toon('#f1e4c6'), bind = toon('#ffffff', { map: ropeTexture('#c9a26a', 3, 3) });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.026, len, 12), wood);
    shaft.position.y = len * (0.5 - grip);
    g.add(shaft);
    const tipY = len * (1 - grip);
    // Woven bindings: a long one under the tip, a ring below it and one near the foot.
    for (const [y, h, r] of [[tipY - 0.09, 0.16, 0.031], [tipY - 0.26, 0.045, 0.03], [-len * grip + 0.3, 0.09, 0.033]]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), bind);
      b.position.y = y; g.add(b);
    }
    // Carved bone tip: a long leaf point above two pairs of barbs, with a slot cut through it.
    const half = [[0.017, 0], [0.02, 0.05], [0.046, 0.075], [0.027, 0.1], [0.05, 0.145], [0.03, 0.165], [0.037, 0.215], [0.024, 0.3], [0, 0.4]];
    const sh = new THREE.Shape();
    sh.moveTo(-0.017, 0);
    for (const [x, y] of half) sh.lineTo(x, y);
    for (const [x, y] of half.slice(0, -1).reverse()) sh.lineTo(-x, y);
    const tipG = new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.005, bevelSegments: 1 });
    tipG.translate(0, 0, -0.005);
    const tip = new THREE.Mesh(tipG, bone);
    tip.position.y = tipY - 0.03;
    const slot = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.07, 3, 6), toon('#b89a6c'));
    slot.scale.z = 2; slot.position.y = tipY + 0.17;
    g.add(tip, slot);
    return g;
  }

  /** A small glowing star lantern on a short gold chain. Its origin is the hand holding the ring. */
  private buildLantern() {
    const g = new THREE.Group(), gold = toon('#e9b949');
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0035, 6, 18), gold);
    ring.position.y = -0.012; g.add(ring);
    const linkG = new THREE.TorusGeometry(0.0085, 0.0026, 5, 12);
    for (let i = 0; i < 5; i++) {
      const link = new THREE.Mesh(linkG, gold);
      link.scale.y = 1.25; link.position.y = -0.04 - i * 0.0165; link.rotation.y = i % 2 ? Math.PI / 2 : 0; g.add(link);
    }
    const cy = -0.215, cap = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.022, 8), gold);
    cap.position.y = cy + 0.092; g.add(cap);
    // An eight-pointed star with a raised centre, each facet a slightly different shade of warm light.
    const pos: number[] = [], col: number[] = [], rim: [number, number][] = [];
    for (let i = 0; i < 16; i++) {
      const r = i % 2 ? 0.034 : i % 4 ? 0.07 : 0.092, a = (i / 16) * Math.PI * 2 + Math.PI / 2;
      rim.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    const light = new THREE.Color('#fff4c4'), warm = new THREE.Color('#ffcf5a');
    for (let i = 0; i < 16; i++) {
      const [ax, ay] = rim[i], [bx, by] = rim[(i + 1) % 16], c = i % 2 ? warm : light;
      pos.push(ax, ay, 0, bx, by, 0, 0, 0, 0.036, bx, by, 0, ax, ay, 0, 0, 0, -0.036);
      for (let n = 0; n < 6; n++) col.push(c.r, c.g, c.b);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const star = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true }));
    star.position.y = cy; g.add(star);
    // A soft halo behind the star.
    const halo = canvasTex(128, 128, 1, true, (c) => {
      const gr = c.createRadialGradient(64, 64, 4, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,236,160,0.85)'); gr.addColorStop(0.45, 'rgba(255,214,110,0.3)'); gr.addColorStop(1, 'rgba(255,214,110,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    });
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.19, 24), new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false }));
    glow.position.set(0, cy, -0.04); g.add(glow);
    return g;
  }

  /** A small round golden owl with big amber eyes that rides on her shoulder. Its origin is its feet. */
  private buildOwl() {
    const g = new THREE.Group(), gold = toon('#dba640'), deep = toon('#b9822c'), cream = toon('#f6e7c2');
    const blob = (r: number, mat: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat);
      m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m;
    };
    blob(0.05, gold, 0, 0.052, 0, 1, 1.08, 0.92);                 // body
    blob(0.039, cream, 0, 0.046, 0.019, 0.95, 1.1, 0.72);          // pale belly
    blob(0.05, gold, 0, 0.108, 0.002, 1.08, 0.94, 0.98);           // big round head
    const amber = new THREE.MeshBasicMaterial({ color: '#f5a524' }), dark = new THREE.MeshBasicMaterial({ color: '#1d130e' });
    const white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    for (const sx of [-1, 1]) {
      blob(0.027, cream, sx * 0.022, 0.109, 0.031, 1, 1, 0.5);     // face disc
      blob(0.0165, amber, sx * 0.022, 0.111, 0.04, 1, 1, 0.6);
      blob(0.009, dark, sx * 0.021, 0.111, 0.0475, 1, 1, 0.5);
      blob(0.0032, white, sx * 0.021 - 0.004, 0.115, 0.052);
      blob(0.036, deep, sx * 0.045, 0.05, -0.006, 0.36, 1.05, 0.85).rotation.z = sx * 0.16;   // folded wing
      blob(0.011, deep, sx * 0.017, 0.006, 0.03, 1, 0.6, 1.3);     // foot
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.03, 6), gold);
      tuft.position.set(sx * 0.034, 0.152, 0); tuft.rotation.z = -sx * 0.45; g.add(tuft);
    }
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.018, 6), toon('#8a5a1e'));
    beak.rotation.x = Math.PI * 0.9; beak.position.set(0, 0.098, 0.05); g.add(beak);
    // A few little feather marks on the belly.
    for (const [x, y] of [[-0.012, 0.058], [0.012, 0.058], [0, 0.04]]) blob(0.006, gold, x, y, 0.046, 1.2, 0.7, 0.4);
    return g;
  }

  private buildHead(skin: THREE.Material) {
    const L = this.look, R = P.headR;
    // Hair gets real (non-toon) shading so the strand texture and a soft sheen show.
    const hairMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(L.hairColor).multiplyScalar(1.45), map: strandTexture(), roughness: 0.62, metalness: 0, side: THREE.DoubleSide,
    });
    const scalpMat = hairMat.clone();
    scalpMat.map = scalpTexture();
    const head = this.head;
    const B = BODIES[L.body] ?? BODIES.voyager, E = B.eye, sp = B.species;
    this.lidOpen = E.open; this.lowerLid = E.lower; this.beakLow = null;
    head.add(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), skin));
    if (sp === 'human') {
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.17 * R, 14, 10), skin);
        ear.scale.set(0.5, 1, 0.8); ear.position.set(s * R * 0.98, -0.1 * R, 0); head.add(ear);
      }
      // Nose: a soft tip and a faint bridge, sized per character.
      const noseMat = toon(shade(L.skin, 0.96)), n = B.nose;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09 * R * n, 16, 12), noseMat);
      tip.scale.set(1.35, 0.85, 0.8); tip.position.set(0, -0.3 * R, 0.95 * R); head.add(tip);
      const bridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.04 * R * n, 0.2 * R, 4, 8), noseMat);
      bridge.scale.z = 0.6; bridge.position.set(0, -0.16 * R, 0.965 * R); bridge.rotation.x = -0.3; head.add(bridge);
    } else if (sp === 'bird') {
      // Beak: a fixed upper half and a lower half that opens with the mouth.
      const beakGeo = new THREE.ConeGeometry(1, 1, 16).rotateX(Math.PI / 2);
      const upper = new THREE.Mesh(beakGeo, toon('#f9b62c'));
      upper.scale.set(0.36 * R, 0.25 * R, 0.84 * R); upper.position.set(0, -0.3 * R, 1.16 * R); upper.rotation.x = 0.14; head.add(upper);
      const pivot = new THREE.Group(); pivot.position.set(0, -0.37 * R, 0.82 * R);
      const lower = new THREE.Mesh(beakGeo, toon('#e98f22'));
      lower.scale.set(0.3 * R, 0.15 * R, 0.62 * R); lower.position.set(0, -0.05 * R, 0.24 * R); lower.rotation.x = 0.1; pivot.add(lower); head.add(pivot);
      this.beakLow = pivot;
      // Comb: five rounded lobes fanning from the crown, the front one tipping over the forehead.
      const red = toon('#e2342d'), lobeGeo = new THREE.SphereGeometry(1, 16, 12), dir = new THREE.Vector3();
      for (const [tilt, splay, len, wide] of [[1.05, -0.12, 0.42, 0.25], [0.5, 0.5, 0.58, 0.3], [0, -0.08, 0.68, 0.32], [-0.5, -0.52, 0.58, 0.3], [-1.0, 0.2, 0.44, 0.26]]) {
        const lobe = new THREE.Mesh(lobeGeo, red);
        dir.set(Math.sin(splay), Math.cos(tilt), Math.sin(tilt)).normalize();
        lobe.scale.set(0.24 * R, len * R, wide * R);
        lobe.quaternion.setFromUnitVectors(Y, dir);
        lobe.position.set(0, 0.62 * R, 0.05 * R).addScaledVector(dir, len * R * 0.85); head.add(lobe);
      }
      // Wattle: two teardrops hanging under the beak.
      for (const sx of [-1, 1]) {
        const w = new THREE.Mesh(lobeGeo, red);
        w.scale.set(0.15 * R, 0.28 * R, 0.12 * R); w.position.set(sx * 0.12 * R, -0.8 * R, 0.74 * R); w.rotation.z = sx * 0.12; head.add(w);
      }
      // Fluffy cheek feathers on each side of the face.
      const tuftGeo = new THREE.ConeGeometry(1, 1, 10).translate(0, 0.5, 0);
      for (const sx of [-1, 1]) for (const [x, y, z, dx, dy, r, len] of [[0.7, -0.22, 0.05, 1, -0.4, 0.3, 0.42], [0.6, -0.45, 0.1, 0.8, -0.8, 0.32, 0.5], [0.38, -0.62, 0.15, 0.4, -1, 0.3, 0.44]]) {
        const tuft = new THREE.Mesh(tuftGeo, skin);
        tuft.scale.set(r * R, len * R, r * R * 0.75);
        tuft.quaternion.setFromUnitVectors(Y, dir.set(sx * dx, dy, 0.05).normalize());
        tuft.position.set(sx * x * R, y * R, z * R); head.add(tuft);
      }
    } else {
      // Chubby cheeks: one wide, low ellipsoid that broadens the lower face without covering it.
      const cheeks = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 20), skin);
      cheeks.scale.set(1.14, 0.82, 0.8); cheeks.position.set(0, -0.2 * R, -0.02 * R); head.add(cheeks);
      // A round snout that sticks out, with two nostrils on its flat front.
      const snoutMat = toon(mix(L.skin, '#ef6f80', 0.42));
      const snout = new THREE.Mesh(new THREE.LatheGeometry(vec2s([[0.29, 0], [0.305, 0.2], [0.3, 0.29], [0.26, 0.345], [0.15, 0.37], [0.001, 0.375]]
        .map(([r, y]) => [r * R, y * R])), 28).rotateX(Math.PI / 2), snoutMat);
      snout.scale.y = 0.76; snout.position.set(0, -0.2 * R, 0.86 * R); head.add(snout);
      const nostrilMat = new THREE.MeshBasicMaterial({ color: '#b5485c' });
      // Big leaf-shaped ears that stand up and out, with lighter pink insides.
      const earG = new THREE.LatheGeometry(vec2s([[0.001, -0.05], [0.17, 0], [0.285, 0.2], [0.31, 0.4], [0.26, 0.62], [0.15, 0.83], [0.05, 0.96], [0.001, 1.0]]
        .map(([r, y]) => [r * R, y * R])), 20);
      const innerMat = toon(mix(L.skin, '#f0707c', 0.5));
      for (const sx of [-1, 1]) {
        const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.075 * R, 12, 8), nostrilMat);
        nostril.scale.set(0.55, 1, 0.25); nostril.position.set(sx * 0.105 * R, -0.195 * R, 1.228 * R); nostril.rotation.z = sx * 0.2; head.add(nostril);
        const ear = new THREE.Group();
        const outer = new THREE.Mesh(earG, skin); outer.scale.z = 0.34;
        const inner = new THREE.Mesh(earG, innerMat); inner.scale.set(0.66, 0.74, 0.22); inner.position.set(0, 0.1 * R, 0.058 * R);
        ear.add(outer, inner);
        ear.position.set(sx * 0.6 * R, 0.58 * R, -0.08 * R); ear.rotation.set(-0.1, sx * 0.5, -sx * 0.72); ear.scale.setScalar(1.12); head.add(ear);
      }
      // A little tuft on top of the head.
      for (const [tx, tz] of [[-0.09, -0.35], [0, 0], [0.09, 0.35]]) {
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.05 * R, 0.17 * R, 8), skin);
        tuft.position.set(tx * R, 1.03 * R, 0.08 * R); tuft.rotation.z = tz; head.add(tuft);
      }
    }

    // Blush, shaped to the curve of the face.
    const onSphere = (g: THREE.BufferGeometry, cx: number, cy: number, rad: number) => {
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) + cx, y = p.getY(i) + cy;
        p.setXYZ(i, x, y, Math.sqrt(Math.max(0, rad * rad - x * x - y * y)));
      }
      return g;
    };
    for (const s of [-1, 1]) {
      const g = onSphere(new THREE.CircleGeometry(0.17 * R, 24), s * 0.56 * R, -0.3 * R, R * 1.008);
      head.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#e0606a', transparent: true, opacity: 0.11, depthWrite: false })));
      if (sp === 'pig') {
        // Rosier cheeks for the piglet.
        const g2 = onSphere(new THREE.CircleGeometry(0.15 * R, 24), s * 0.6 * R, -0.33 * R, R * 1.012);
        head.add(new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ color: '#f0567a', transparent: true, opacity: 0.2, depthWrite: false })));
      }
    }

    // Eyes: round eyeballs, shaped by an upper and a lower lid (almond or round, per character).
    const re = E.re * R, ex = E.ex * R, ey = -0.03 * R;
    const ez = Math.sqrt((0.9 * R) ** 2 - ex * ex - ey * ey);
    const cap = (rad: number, ang: number, color: string | number) => {
      const g = new THREE.SphereGeometry(rad, 24, 8, 0, Math.PI * 2, 0, ang);
      g.rotateX(Math.PI / 2);
      return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color }));
    };
    const browMat = toon(shade(L.hairColor, 0.85));
    const liner = new THREE.MeshBasicMaterial({ color: '#160d0a' });
    for (const s of [-1, 1]) {
      const group = new THREE.Group();
      group.position.set(s * ex, ey, ez);
      group.rotation.y = s * 0.3;
      group.scale.set(E.sx, 1, 0.82);
      group.add(new THREE.Mesh(new THREE.SphereGeometry(re, 24, 16), new THREE.MeshBasicMaterial({ color: '#fbf8f4' })));
      const gaze = new THREE.Group();
      gaze.scale.x = 1 / 1.1;
      gaze.add(cap(re * 1.03, 0.78, L.eyeColor), cap(re * 1.04, 0.4, '#120b08'));
      for (const [gx, gy, gr] of [[-0.3, 0.3, 0.17], [0.26, -0.22, 0.08]]) {
        // Flat highlights hugging the eye surface, so a closed eyelid covers them completely.
        const glint = new THREE.Mesh(new THREE.CircleGeometry(re * gr, 14), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
        const dir = new THREE.Vector3(gx, gy, 1).normalize();
        glint.position.copy(dir).multiplyScalar(re * 1.045);
        glint.lookAt(dir.multiplyScalar(2 * re));
        gaze.add(glint);
      }
      group.add(gaze);
      const lidG = () => new THREE.SphereGeometry(re * 1.07, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
      const lid = new THREE.Mesh(lidG(), skin);
      const lashG = new THREE.TorusGeometry(re * 1.07, re * (sp === 'pig' ? 0.07 : 0.12), 6, 24, Math.PI);
      lashG.rotateX(Math.PI / 2);
      lid.add(new THREE.Mesh(lashG, liner));
      if (E.wing) {
        // A small flick of eyeliner at the outer corner.
        const wing = new THREE.Mesh(new THREE.ConeGeometry(re * 0.13, re * 0.5, 6), liner);
        wing.position.set(s * re * 1.18, re * 0.02, re * 0.12); wing.rotation.z = -s * 1.25; wing.rotation.x = -0.6;
        lid.add(wing);
      }
      lid.rotation.x = this.lidOpen;
      group.add(lid);
      const lower = new THREE.Mesh(lidG(), skin);
      lower.rotation.x = this.lowerLid;
      group.add(lower);
      if (sp === 'bird') {
        // Bird eyes: no lashes or eyeliner, just a thin soft rim along the lid.
        const lash = lid.children[0] as THREE.Mesh;
        lash.geometry.dispose();
        lash.geometry = new THREE.TorusGeometry(re * 1.07, re * 0.045, 6, 24, Math.PI).rotateX(Math.PI / 2);
        lash.material = new THREE.MeshBasicMaterial({ color: '#6b4a34' });
      }
      head.add(group);

      // Brow: a thick arch that hugs the forehead.
      const browY = ey + (sp === 'pig' ? 0.47 : 0.34) * R, bx = s * ex * 1.02, bpts: THREE.Vector3[] = [];
      const bz = Math.sqrt((R * 1.0) ** 2 - bx * bx - browY * browY);
      for (let i = 0; i <= 8; i++) {
        const t = i / 8 * 2 - 1, x = bx + s * t * 0.22 * R, y = browY + (0.06 * (1 - t * t) - 0.035 * Math.max(0, t)) * R;
        bpts.push(new THREE.Vector3(x - bx, y - browY, Math.sqrt(Math.max(0, (R * 1.01) ** 2 - x * x - y * y)) - bz));
      }
      const brow = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bpts), 16, 0.032 * R * Math.max(B.brow, 0.1), 6, false), browMat);
      brow.visible = B.brow > 0;
      brow.scale.y = 1.25;
      if (sp === 'pig') brow.scale.x = 0.6;   // short, thin brows high above the eyes
      brow.position.set(bx, browY, bz);
      head.add(brow);
      this.eyes.push({ group, gaze, lid, lower, brow, browY, side: s });
    }

    // Mouth: five ribbons (inside, tongue, teeth, upper lip, lower lip) reshaped every frame.
    const N = Character.MOUTH_N, vPer = (N + 1) * 2, S = 5;
    const pos = new Float32Array(vPer * S * 3), col = new Float32Array(vPer * S * 3), idx: number[] = [];
    const lip = new THREE.Color(L.skin).lerp(new THREE.Color('#b8404c'), 0.45).multiplyScalar(0.86);
    // The mighty islander's lips are close to his skin colour, so his grin reads as a smile, not lipstick.
    if (L.body === 'mighty') lip.set(L.skin).lerp(new THREE.Color('#7a2f2c'), 0.4).multiplyScalar(0.8);
    const cols = [new THREE.Color('#5e1a2a'), new THREE.Color('#e0707f'), new THREE.Color('#ffffff'), lip, lip.clone().multiplyScalar(1.1)];
    for (let s = 0; s < S; s++) {
      for (let i = 0; i < vPer; i++) cols[s].toArray(col, (s * vPer + i) * 3);
      for (let i = 0; i < N; i++) {
        const a = s * vPer + i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const mg = new THREE.BufferGeometry();
    this.mouthPos = new THREE.BufferAttribute(pos, 3);
    mg.setAttribute('position', this.mouthPos);
    mg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    mg.setIndex(idx);
    this.mouth = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    this.mouth.frustumCulled = false;
    this.mouth.visible = sp !== 'bird';   // the rooster talks with his beak
    head.add(this.mouth);

    if (L.body === 'little') {
      // Toddler face: round chubby cheeks with a warm blush, eyes set lower, bigger ears and a small mouth.
      const blushTex = canvasTex(64, 64, 1, false, (g) => {
        const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
        gr.addColorStop(0, 'rgba(232,84,60,0.5)'); gr.addColorStop(0.55, 'rgba(232,84,60,0.28)'); gr.addColorStop(1, 'rgba(232,84,60,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      });
      const blushMat = new THREE.MeshBasicMaterial({ map: blushTex, transparent: true, depthWrite: false });
      const earIn = toon(shade(L.skin, 0.84));
      for (const s of [-1, 1]) {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.42 * R, 24, 18), skin);
        cheek.position.set(s * 0.47 * R, -0.34 * R, 0.3 * R); head.add(cheek);
        const blush = new THREE.Mesh(onSphere(new THREE.CircleGeometry(0.2 * R, 20), 0, 0, 0.44 * R), blushMat);
        blush.position.copy(cheek.position);
        blush.lookAt(cheek.position.clone().add(new THREE.Vector3(s * 0.3, -0.05, 1)));
        head.add(blush);
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.22 * R, 14, 10), skin);
        ear.scale.set(0.5, 1, 0.8); ear.position.set(s * 1.0 * R, -0.22 * R, 0.3 * R); ear.rotation.y = -s * 0.5; head.add(ear);
        const inner = new THREE.Mesh(new THREE.SphereGeometry(0.12 * R, 12, 8), earIn);
        inner.scale.set(0.4, 1, 0.7); inner.position.set(s * 1.03 * R, -0.22 * R, 0.36 * R); inner.rotation.y = -s * 0.5; head.add(inner);
      }
      for (const e of this.eyes) {
        const x = e.group.position.x, y = -0.15 * R;
        // Flatter eyes that sit closer to the surface, so the lids don't bulge out of a baby face.
        e.group.position.set(x, y, Math.sqrt((0.935 * R) ** 2 - x * x - y * y));
        e.group.scale.z = 0.55;
        const bx = e.brow.position.x, by = e.browY - 0.05 * R;
        e.browY = by; e.brow.position.set(bx, by, Math.sqrt(R * R - bx * bx - by * by));
      }
      // The mouth ribbons are drawn on the head sphere; shrink them about the mouth's own centre.
      const ms = 0.7;
      this.mouth.scale.set(ms, ms, 0.56);
      this.mouth.position.set(0, -0.56 * R * (1 - ms), 0.376 * R);
    }

    // Hair cap, shared by every style.
    if (L.hairStyle !== 'none') {
      const capG = new THREE.SphereGeometry(R * 1.07, 36, 20, 0, Math.PI * 2, 0, 1.6);
      capG.rotateX(-0.6);
      head.add(new THREE.Mesh(capG, scalpMat));
    }
    // Curls: little round bumps of hair, used by the curly styles and the beard.
    const curl = (x: number, y: number, z: number, r: number, mat: THREE.Material = hairMat) => {
      const c = new THREE.Mesh(new THREE.SphereGeometry(r * R, 12, 9), mat);
      c.position.set(x, y, z).multiplyScalar(R); head.add(c); return c;
    };

    const chain = (ax: number, ay: number, az: number, n: number, r0: number, r1: number, spacing: number, stiffness = 0, mat: THREE.Material = hairMat, wave = 0, beads = true) => {
      const c: Chain = { anchor: new THREE.Vector3(ax, ay, az).multiplyScalar(R), pts: [], prev: [], meshes: [], radii: [], spacing: spacing * R, stiffness, init: false };
      for (let i = 0; i < n; i++) {
        const r = (r0 + (r1 - r0) * (i / Math.max(1, n - 1))) * R * (1 + wave * Math.sin(i * 2.1 + ax * 5));
        c.pts.push(new THREE.Vector3()); c.prev.push(new THREE.Vector3()); c.radii.push(r);
        if (!beads) continue;
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
        c.meshes.push(m); this.chainRoot.add(m);
      }
      this.chains.push(c);
      return c;
    };
    const fringe = (list: number[][]) => {
      for (const [az, el, sx, sy, roll] of list) {
        // Poles along the swoop's length, so the strands run along it.
        const b = new THREE.Mesh(new THREE.SphereGeometry(R * 0.26, 24, 16).rotateZ(Math.PI / 2), scalpMat);
        b.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(R * 0.98);
        b.scale.set(sx, sy, 0.55); b.lookAt(0, 0, 0); b.rotateZ(roll);
        head.add(b);
      }
    };
    const tie = toon(L.accentColor);
    let accR = 1.1;
    switch (L.hairStyle) {
      case 'waves': case 'cards': {
        // Soft volume on top, swept from a side part, falling in waves down her back.
        // The hair stays on top of and behind the head: from the front, nothing shows
        // beside her jaw or under her chin.
        fringe([[-0.5, 0.78, 1.7, 0.75, 0.25], [0.35, 0.8, 1.9, 0.75, -0.3]]);
        // Back of the head: tall and full on top, but narrower than her face at jaw height.
        const crown = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), scalpMat);
        crown.scale.set(1.1, 1.15, 1.08); crown.position.set(0, 0.2 * R, -0.36 * R);
        head.add(crown);
        // Guide strands all start at the back of the head. They are invisible;
        // the meshed locks follow them.
        for (let i = 0; i < 9; i++) {
          const a = -1.25 + i * (2.5 / 8);
          chain(Math.sin(a) * 0.95, -0.2, -Math.cos(a) * 0.75 - 0.4, 9, 0.3, 0.2, 0.29, 0, hairMat, 0, false);
        }
        if (L.hairStyle === 'cards') {
          // Realistic waves: see-through strand cards over the locks, with a soft sheen that
          // stretches across the strands. Toned to sit between the sculpted look and real hair.
          const tex = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}textures/hair-card.png`);
          tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
          const cardMat = new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(L.hairColor).multiplyScalar(1.4), map: tex, alphaTest: 0.25, alphaToCoverage: true,
            side: THREE.DoubleSide, roughness: 0.9, metalness: 0, anisotropy: 0.2, anisotropyRotation: Math.PI / 2, specularIntensity: 0.12,
          });
          // Matte layers underneath too, so bright room light doesn't turn the hair silvery.
          const under = hairMat.clone();
          under.color.multiplyScalar(0.85); under.roughness = 0.92;
          scalpMat.roughness = 0.92;
          this.hair = new HairClumps(9, 44, under, cardMat);
          this.chainRoot.add(this.hair.mesh, this.hair.cards!);
          head.add(scalpCards(R, cardMat));
        } else {
          this.hair = new HairClumps(9, 44, hairMat);
          this.chainRoot.add(this.hair.mesh);
        }
        accR = 1.28;
        break;
      }
      case 'topknot': {
        // Close curly hair hugging the head, gathered into a big curly bun on top tied with a cord.
        const matte = toon(shade(L.hairColor, 0.72)), curls: number[][] = [];
        const hug = new THREE.Mesh(new THREE.SphereGeometry(R * 1.085, 36, 20, 0, Math.PI * 2, 0, 1.6).rotateX(-0.6), matte);
        head.add(hug);
        // Along the hairline from temple to temple.
        for (let i = 0; i < 9; i++) {
          const th = (i / 8 * 2 - 1) * 1.12, c = Math.cos(th), sn = Math.sin(th);
          curls.push([sn * 1.0, 0.56 * c + 0.1, 0.83 * c - 0.07, 0.17 + (i % 2) * 0.015]);
        }
        // Over the top, sides and back, down to the nape (but clear of the ears and face).
        for (let i = 0; i < 30; i++) {
          const cb = Math.cos(0.4) - (i + 0.5) / 30 * (Math.cos(0.4) - Math.cos(1.6)), sb = Math.sqrt(1 - cb * cb), az = i * 2.39996;
          const x = Math.cos(az) * sb, y = 0.83 * cb - 0.56 * Math.sin(az) * sb, z = -0.56 * cb - 0.83 * Math.sin(az) * sb;
          if (y < 0.22 && z > -0.3) continue;
          curls.push([x * 0.96, y * 0.96 + 0.03, z * 0.96 - 0.06, 0.24 + 0.025 * Math.sin(i * 1.7)]);
        }
        // The bun.
        curls.push([0, 1.32, -0.2, 0.3, 0.26, 0.3]);
        for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; curls.push([Math.sin(a) * 0.25, 1.28 + 0.03 * Math.sin(a * 3), -0.2 + Math.cos(a) * 0.25, 0.17]); }
        for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.6; curls.push([Math.sin(a) * 0.15, 1.47, -0.2 + Math.cos(a) * 0.15, 0.16]); }
        curls.push([0, 1.56, -0.2, 0.14]);
        head.add(blobs(curls, matte, R));
        const tieCord = new THREE.Mesh(new THREE.TorusGeometry(0.27 * R, 0.055 * R, 8, 24), toon('#ffffff', { map: ropeTexture(L.accentColor, 1, 14) }));
        tieCord.position.set(0, 1.07 * R, -0.19 * R); tieCord.rotation.x = Math.PI / 2 - 0.15; head.add(tieCord);
        accR = 1.2;
        break;
      }
      case 'mop': {
        // A big round, bouncy mop of curls: a soft volume over the top, sides and back, covered in
        // curls (drawn as one instanced mesh), with a row of curls along the forehead.
        const cx = 0, cy = 0.22, cz = -0.2, sx = 1.25, sy = 1.04, sz = 1.05;
        const mop = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 24), hairMat);
        mop.scale.set(sx, sy, sz); mop.position.set(cx, cy * R, cz * R); head.add(mop);
        let seed = 31;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        const mats: THREE.Matrix4[] = [];
        const put = (x: number, y: number, z: number, r: number) => mats.push(new THREE.Matrix4().compose(
          new THREE.Vector3(x, y, z).multiplyScalar(R),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3)),
          new THREE.Vector3(r, r * (0.85 + rnd() * 0.2), r)));
        const N = 130;
        for (let i = 0; i < N; i++) {
          const dy = 1 - (2 * (i + 0.5)) / N, rr = Math.sqrt(1 - dy * dy), az = i * 2.39996;
          const x = cx + Math.cos(az) * rr * sx, y = cy + dy * sy, z = cz + Math.sin(az) * rr * sz;
          const r = 0.2 + rnd() * 0.07;
          if (z > 0.3 && y < 0.5 && Math.abs(x) < 0.85) continue;        // keep the face clear
          if (Math.abs(x) > 0.6 && y < 0.05 && z > 0.05) continue;       // and the ears
          if (y < -0.72) continue;                                        // nothing down in the collar
          put(x, y, z, r);
        }
        // Forehead and temples: curls along the hairline, well above the brows.
        for (const [x, y, r] of [[-0.78, 0.36, 0.16], [-0.6, 0.56, 0.18], [-0.36, 0.7, 0.18], [-0.1, 0.76, 0.17], [0.16, 0.75, 0.18],
          [0.4, 0.68, 0.18], [0.62, 0.54, 0.18], [0.8, 0.34, 0.16], [0.5, 0.42, 0.11]]) {
          put(x, y, Math.sqrt(Math.max(0, 1.02 - x * x - y * y)), r);
        }
        const curls = new THREE.InstancedMesh(new THREE.SphereGeometry(R, 12, 9), hairMat, mats.length);
        mats.forEach((m, i) => curls.setMatrixAt(i, m));
        curls.frustumCulled = false; head.add(curls);
        accR = 1.32;
        break;
      }
      case 'sleek': {
        // Smooth hair swept back from the face, full at the back of the head and gathered at the
        // nape by a gold band into a long ponytail that swells, then tapers to a point.
        const back = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 24), scalpMat);
        back.scale.set(1.045, 1.06, 1.08); back.position.set(0, 0.07 * R, -0.15 * R); head.add(back);
        const radii = [0.13, 0.18, 0.22, 0.245, 0.26, 0.265, 0.265, 0.26, 0.25, 0.235, 0.215, 0.19, 0.16, 0.125, 0.085];
        const c = chain(0, -0.52, -0.9, radii.length, 0.2, 0.1, 0.175, 0, hairMat, 0, false);
        radii.forEach((r, i) => {
          c.radii[i] = r * R;
          const m = new THREE.Mesh(new THREE.SphereGeometry(r * R, 14, 10), i ? hairMat : tie);
          if (i) m.geometry.scale(1, 1.45, 1); else m.geometry.scale(1.1, 0.75, 1.1);
          c.meshes.push(m); this.chainRoot.add(m);
        });
        accR = 1.2;
        break;
      }
      case 'puffs':
        fringe([[-0.75, 0.5, 1.2, 0.62, 0.5], [-0.2, 0.62, 1.5, 0.62, 0.5], [0.5, 0.55, 1.35, 0.62, 0.5]]);
        for (const s of [-1, 1]) {
          chain(s * 0.78, 0.78, -0.12, 1, 0.5, 0.5, 0, 0.3);
          const band = new THREE.Mesh(new THREE.TorusGeometry(R * 0.2, R * 0.06, 8, 16), tie);
          band.position.set(s * 0.6 * R, 0.62 * R, -0.1 * R); band.lookAt(0, 0, 0); head.add(band);
        }
        break;
      case 'long': {
        fringe([[-0.75, 0.5, 1.2, 0.62, 0.5], [-0.2, 0.62, 1.5, 0.62, 0.5], [0.5, 0.55, 1.35, 0.62, 0.5]]);
        const back = new THREE.Mesh(new THREE.SphereGeometry(R * 1.02, 24, 16), hairMat);
        back.scale.set(1.08, 1.05, 0.8); back.position.set(0, -0.2 * R, -0.36 * R); head.add(back);
        for (const a of [-2.0, -1.2, -0.4, 0.4, 1.2, 2.0]) {
          chain(Math.sin(a) * 0.95, -0.45, -Math.cos(a) * 0.75 - 0.1, 7, 0.4, 0.2, 0.34);
        }
        break;
      }
      case 'ponytail': {
        fringe([[-0.75, 0.5, 1.2, 0.62, 0.5], [-0.2, 0.62, 1.5, 0.62, 0.5], [0.5, 0.55, 1.35, 0.62, 0.5]]);
        const c = chain(0, 0.62, -0.95, 8, 0.36, 0.14, 0.3);
        c.meshes[0].material = tie;
        break;
      }
      case 'braids':
        fringe([[-0.75, 0.5, 1.2, 0.62, 0.5], [-0.2, 0.62, 1.5, 0.62, 0.5], [0.5, 0.55, 1.35, 0.62, 0.5]]);
        for (const s of [-1, 1]) {
          const c = chain(s * 0.92, -0.35, -0.15, 9, 0.24, 0.17, 0.26);
          c.meshes[c.meshes.length - 1].material = tie;
        }
        break;
      case 'bob': {
        fringe([[-0.75, 0.5, 1.2, 0.62, 0.5], [-0.2, 0.62, 1.5, 0.62, 0.5], [0.5, 0.55, 1.35, 0.62, 0.5]]);
        const g = new THREE.SphereGeometry(R * 1.16, 32, 20, 0, Math.PI * 2, 0, 2.15);
        g.rotateX(-0.95);
        const bob = new THREE.Mesh(g, hairMat); bob.scale.set(1.04, 1, 1); bob.position.y = -0.04 * R; head.add(bob);
        break;
      }
    }

    // A short curly beard: sideburns, cheeks and jaw, a chin that drops when the mouth opens, and a
    // moustache that lifts with a smile. The mouth itself stays clear.
    this.chinBeard = null; this.mustache = [];
    if (L.beard === 'curly') {
      const side: number[][] = [], chin: number[][] = [], matte = toon(shade(L.hairColor, 0.72));
      for (const sx of [-1, 1]) {
        side.push([sx * 0.93, 0.08, 0.3, 0.13], [sx * 0.95, -0.12, 0.27, 0.13], [sx * 0.92, -0.32, 0.26, 0.15],
          [sx * 0.85, -0.5, 0.33, 0.16], [sx * 0.72, -0.64, 0.45, 0.16], [sx * 0.56, -0.72, 0.56, 0.15],
          [sx * 0.9, -0.55, 0.12, 0.17], [sx * 0.8, -0.74, 0.3, 0.18], [sx * 0.62, -0.88, 0.42, 0.19], [sx * 0.4, -0.98, 0.5, 0.19]);
        side.push([sx * 0.44, -0.62, 0.7, 0.1], [sx * 0.75, -0.52, 0.5, 0.13], [sx * 0.6, -0.8, 0.3, 0.26]);
        chin.push([sx * 0.39, -0.82, 0.6, 0.15], [sx * 0.2, -0.85, 0.64, 0.15], [sx * 0.2, -1.02, 0.56, 0.19]);
      }
      chin.push([0, -0.83, 0.67, 0.12], [0, -0.95, 0.66, 0.17], [0, -1.07, 0.54, 0.19], [0, -0.98, 0.42, 0.3]);
      head.add(blobs(side, matte, R));
      this.chinBeard = blobs(chin, matte, R);
      head.add(this.chinBeard);
      for (const sx of [-1, 1]) {
        const pivot = new THREE.Group();
        pivot.position.set(0, -0.425 * R, 0.9 * R); pivot.rotation.set(0, sx * 0.34, -sx * 0.3); pivot.userData.side = sx;
        const wing = new THREE.Mesh(new THREE.SphereGeometry(R, 14, 10), matte);
        wing.scale.set(0.24, 0.062, 0.075); wing.position.x = sx * 0.2 * R;
        pivot.add(wing); head.add(pivot); this.mustache.push(pivot);
      }
    }
    if (L.body === 'mighty') {
      // Broad round cheeks and jaw under the beard.
      const jaw = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 20), skin);
      jaw.scale.set(1.04, 0.62, 0.74); jaw.position.set(0, -0.45 * R, -0.06 * R); head.add(jaw);
      // A broad, soft nose.
      const wing = toon(shade(L.skin, 0.93));
      for (const sx of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.SphereGeometry(0.085 * R, 12, 10), wing);
        w.scale.set(1, 0.8, 0.8); w.position.set(sx * 0.125 * R, -0.33 * R, 0.925 * R); head.add(w);
      }
    }

    // A crown of white five-petalled flowers with golden centres and little gold leaves,
    // worn level round the top of her head. Three instanced meshes draw the whole wreath.
    if (L.accessory === 'crown') {
      const N = 13, sh = new THREE.Shape();
      for (let i = 0; i <= 50; i++) {
        const a = (i / 50) * Math.PI * 2, r = 0.3 + 0.7 * Math.pow(Math.abs(Math.cos(a * 2.5)), 0.6);
        if (i === 0) sh.moveTo(r, 0); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      const petalG = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 1 });
      const petals = new THREE.InstancedMesh(petalG, toon('#fffaf0'), N);
      const middles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 10, 8), toon('#f7b733'), N);
      const leaves = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), toon(L.accentColor), N);
      const d = new THREE.Object3D(), out = new THREE.Vector3();
      const ringAt = (t: number, lift: number) => {
        const c = Math.cos(t);
        return d.position.set(Math.sin(t) * 0.96, 0.6 + 0.07 * c + lift, 0.02 + c * (c > 0 ? 0.87 : 1.12)).multiplyScalar(R);
      };
      for (let i = 0; i < N; i++) {
        const t = (i / N) * Math.PI * 2, size = (i % 2 ? 0.165 : 0.2) * R;
        ringAt(t, i % 2 ? 0.07 : -0.03);
        out.copy(d.position).sub(tA.set(0, 0.25 * R, -0.05 * R)).normalize();
        d.position.addScaledVector(out, 0.02 * R);
        d.lookAt(tA.copy(d.position).add(out)); d.rotateZ(i * 1.3);
        d.scale.set(size, size, size * 0.45); d.updateMatrix(); petals.setMatrixAt(i, d.matrix);
        d.position.addScaledVector(out, size * 0.11); d.scale.setScalar(size); d.updateMatrix(); middles.setMatrixAt(i, d.matrix);
        // A leaf tucked between this flower and the next.
        ringAt(t + Math.PI / N, i % 2 ? -0.1 : 0.1);
        out.copy(d.position).sub(tA.set(0, 0.25 * R, -0.05 * R)).normalize();
        d.lookAt(tA.copy(d.position).add(out)); d.rotateZ(i % 2 ? 0.5 : -0.5);
        d.scale.set(0.05 * R, 0.13 * R, 0.025 * R); d.updateMatrix(); leaves.setMatrixAt(i, d.matrix);
      }
      for (const m of [leaves, petals, middles]) { m.frustumCulled = false; head.add(m); }
    }
    // Her earrings: a gold bead with a deep blue drop.
    if (L.body === 'star') {
      const gold = toon(L.accentColor), gem = toon('#2f55b8');
      for (const s of [-1, 1]) {
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.04 * R, 10, 8), gold);
        bead.position.set(s * 1.0 * R, -0.3 * R, 0.02 * R); head.add(bead);
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.06 * R, 12, 10), gem);
        drop.scale.set(0.8, 1.5, 0.8); drop.position.set(s * 1.0 * R, -0.43 * R, 0.02 * R); head.add(drop);
      }
    }

    // Hair accessory. Sizes were designed for a head of radius 0.42.
    const acc = new THREE.Group();
    const accMat = toon(L.accentColor);
    if (L.accessory === 'starfish') {
      const sh = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 0.11 : 0.05, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
        if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 2 });
      acc.add(new THREE.Mesh(g, accMat));
    } else if (L.accessory === 'flower') {
      for (let i = 0; i < 5; i++) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), accMat);
        const a = (i / 5) * Math.PI * 2;
        p.position.set(Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0); p.scale.set(1, 1, 0.45); acc.add(p);
      }
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 8), toon('#ffe27a')); c.position.z = 0.02; acc.add(c);
    } else if (L.accessory === 'bow') {
      for (const s of [-1, 1]) {
        const g = new THREE.ConeGeometry(0.07, 0.13, 14); g.rotateZ(s * Math.PI / 2);
        const w = new THREE.Mesh(g, accMat); w.position.x = s * 0.07; w.scale.z = 0.5; acc.add(w);
      }
      acc.add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), accMat));
    }
    acc.scale.setScalar((R / 0.42) * 1.5);
    acc.position.set(0.62, 0.52, 0.6).normalize().multiplyScalar(R * accR);
    acc.lookAt(acc.position.clone().multiplyScalar(2));
    acc.rotateZ(0.3);
    if (L.hairStyle === 'mop' && L.accessory === 'flower') {
      // Clipped into the curls above her right ear, turned towards the front.
      acc.position.set(-0.98, 0.5, 0.5).multiplyScalar(R * 1.1);
      acc.lookAt(acc.position.clone().add(new THREE.Vector3(-0.55, 0.2, 0.8)));
      acc.rotateZ(0.3);
    }
    head.add(acc);
  }

  // ------------------------------------------------------------------ pose
  apply(p: Pose, face: FaceState, dt: number) {
    if (this.rigged) { this.rigged.apply(p, face); return; }
    const k = p.k, parts = this.parts;
    const spine = tA.subVectors(p.shC, p.hipC);
    const torsoLen = Math.max(spine.length(), 1e-3);
    const up = new THREE.Vector3().copy(spine).divideScalar(torsoLen);

    // torso
    const shAxis = new THREE.Vector3().subVectors(p.shL, p.shR);
    const hipAxis = new THREE.Vector3().subVectors(p.hipL, p.hipR);
    const shW = shAxis.length();
    this.torso.position.copy(p.hipC);
    frame(this.torso.quaternion, new THREE.Vector3().copy(shAxis).normalize().lerp(tD.copy(hipAxis).normalize(), 0.35), up);
    this.torso.scale.set((shW / 0.4) * 1.12, torsoLen / 0.52, k * (P.shoulderHalf / 0.2) * 1.1);

    // hips and skirt
    this.hips.position.copy(p.hipC);
    frame(this.hips.quaternion, hipAxis, up);
    this.hips.scale.setScalar(k);
    if (parts.skirt) {
      const want = new THREE.Vector3().copy(up).multiplyScalar(-1).lerp(new THREE.Vector3(0, -1, 0), 0.45).normalize();
      this.skirtDir.lerp(want, Math.min(1, dt * 9)).normalize();
      parts.skirt.position.copy(p.hipC);
      frame(parts.skirt.quaternion, hipAxis, new THREE.Vector3().copy(this.skirtDir).multiplyScalar(-1));
      parts.skirt.scale.setScalar(k);
    }

    // The gown's cape hangs from the shoulder line and only leans a little with her body.
    if (parts.cape) {
      const want = new THREE.Vector3().copy(up).lerp(Y, 0.6).normalize();
      this.capeUp.lerp(want, Math.min(1, dt * 7)).normalize();
      parts.cape.position.copy(p.shC);
      frame(parts.cape.quaternion, shAxis, this.capeUp);
      parts.cape.scale.setScalar(shW / (P.shoulderHalf * 2));
    }

    // arms
    const arm = (s: 'L' | 'R', sh: THREE.Vector3, el: THREE.Vector3, wr: THREE.Vector3, hd: THREE.Vector3) => {
      placeSeg(parts['upperArm' + s], sh, el, k);
      placeSeg(parts['sleeve' + s], sh, tB.lerpVectors(sh, el, 0.5), k);
      placeSeg(parts['foreArm' + s], el, wr, k);
      parts['shoulder' + s].position.copy(sh); parts['shoulder' + s].scale.setScalar(k);
      parts['elbow' + s].position.copy(el); parts['elbow' + s].scale.setScalar(k);
      const a = new THREE.Vector3().lerpVectors(el, wr, 0.86), b = new THREE.Vector3().lerpVectors(el, wr, 0.98);
      placeSeg(parts['cuff' + s], a, b, k);
      placeSeg(parts['band' + s], tB.lerpVectors(sh, el, 0.4), tC.lerpVectors(sh, el, 0.52), k);
      const h = parts['hand' + s];
      h.position.lerpVectors(wr, hd, 0.6);
      tA.subVectors(hd, wr);
      if (tA.lengthSq() > 1e-8) h.quaternion.setFromUnitVectors(Y, tA.normalize());
      h.scale.setScalar(k);
    };
    arm('L', p.shL, p.elbowL, p.wristL, p.handL);
    arm('R', p.shR, p.elbowR, p.wristR, p.handR);

    // Props in the right hand: the oar and spear stay mostly upright, leaning a little with the
    // forearm; the lantern hangs straight down from its chain.
    if (parts.prop) {
      if (this.look.prop === 'lantern') {
        // It swings behind her hand a little when the hand moves, then settles. Beside her skirt
        // it rests against the cloth, tipped out and forward, so the skirt never hides it.
        const h = parts.handR.position, sw = this.lanternSwing, lim = 0.7, kk = Math.max(k, 0.2), c01 = THREE.MathUtils.clamp;
        const dx = h.x - p.hipC.x, dz = h.z - p.hipC.z, dist = Math.hypot(dx, dz) || 1e-4;
        const near = c01(1.2 - (dist - 0.22 * kk) / (0.2 * kk), 0, 1) * c01((p.hipC.y + 0.3 * kk - h.y) / (0.2 * kk), 0, 1);
        let tx = (dx / dist) * 0.4 * near, tz = -0.34 * near;
        if (dt > 0 && h.distanceTo(this.lanternPrev) < 0.5 * kk) {
          const g = 0.22 / (kk * dt);
          tx += c01(-(h.x - this.lanternPrev.x) * g, -lim, lim); tz += c01((h.z - this.lanternPrev.z) * g, -lim, lim);
        }
        const f = Math.min(1, dt * 5);
        sw.x += (tx - sw.x) * f; sw.y += (tz - sw.y) * f;
        this.lanternPrev.copy(h);
        parts.prop.rotation.set(sw.y, 0, sw.x);
      }
      else {
        const lean = new THREE.Vector3().subVectors(p.wristR, p.elbowR).normalize();
        frame(parts.prop.quaternion, X, new THREE.Vector3().copy(Y).lerp(lean, 0.18).normalize());
      }
      parts.prop.position.copy(parts.handR.position);
      parts.prop.scale.setScalar(k);
    }
    // The owl perches on her left shoulder, facing the way she faces.
    if (parts.owl) {
      const sk = shW / (P.shoulderHalf * 2);
      parts.owl.position.copy(p.shL).addScaledVector(up, 0.06 * sk).add(tD.subVectors(p.shL, p.shC).multiplyScalar(0.3));
      parts.owl.quaternion.copy(this.torso.quaternion);
      parts.owl.scale.setScalar(sk);
    }

    // legs
    const leg = (s: 'L' | 'R', hip: THREE.Vector3, kn: THREE.Vector3, an: THREE.Vector3, toe: THREE.Vector3) => {
      const names = ['thigh', 'shin', 'knee', 'bootTop', 'foot', 'shortLeg'];
      for (const n of names) if (parts[n + s]) parts[n + s].visible = p.legsVisible;
      if (!p.legsVisible) return;
      placeSeg(parts['thigh' + s], hip, kn, k);
      placeSeg(parts['shin' + s], kn, an, k);
      parts['knee' + s].position.copy(kn); parts['knee' + s].scale.setScalar(k);
      placeSeg(parts['bootTop' + s], new THREE.Vector3().lerpVectors(kn, an, 0.5), an, k);
      placeSeg(parts['shortLeg' + s], hip, new THREE.Vector3().lerpVectors(hip, kn, 0.52), k);
      const f = parts['foot' + s];
      const fwd = new THREE.Vector3().subVectors(toe, an);
      const shinUp = new THREE.Vector3().subVectors(kn, an).normalize();
      if (fwd.lengthSq() < 1e-8) fwd.set(0, 0, 1);
      fwd.normalize();
      const x = new THREE.Vector3().crossVectors(shinUp, fwd);
      if (x.lengthSq() < 1e-6) x.set(1, 0, 0);
      x.normalize();
      const y2 = new THREE.Vector3().crossVectors(fwd, x).normalize();
      tM.makeBasis(x, y2, fwd);
      f.quaternion.setFromRotationMatrix(tM);
      f.position.copy(an).addScaledVector(fwd, 0.055 * k).addScaledVector(y2, -0.015 * k);
      f.scale.setScalar(k);
    };
    leg('L', p.hipL, p.kneeL, p.ankleL, p.toeL);
    leg('R', p.hipR, p.kneeR, p.ankleR, p.toeR);

    // neck and head
    this.head.position.copy(p.headC);
    this.head.quaternion.copy(p.headQuat);
    this.head.scale.setScalar(p.headScale);
    placeSeg(parts.neck, tB.copy(p.headC).lerp(p.shC, 0.3), new THREE.Vector3().copy(p.shC).addScaledVector(up, -0.02 * k), Math.max(k, p.headScale * 0.8));

    this.applyFace(face);
    this.stepHair(p, up, dt);
  }

  private applyFace(f: FaceState) {
    const R = P.headR, u = R / 0.42;
    for (const e of this.eyes) {
      const isLeft = e.side > 0;
      // The tracker already reports how closed each eye is, calibrated to the person.
      const blink = THREE.MathUtils.clamp(isLeft ? f.blinkL : f.blinkR, 0, 1);
      // A big smile squints the eyes a little.
      const squint = Math.max(0, f.smile - 0.45) * 0.35;
      e.lid.rotation.x = THREE.MathUtils.lerp(this.lidOpen, LID_SHUT, Math.max(blink, squint));
      e.lower.rotation.x = this.lowerLid - squint * 0.9;
      e.gaze.rotation.y = THREE.MathUtils.clamp(f.gazeX, -1, 1) * 0.42;
      e.gaze.rotation.x = -THREE.MathUtils.clamp(f.gazeY, -1, 1) * 0.3;
      const up = isLeft ? f.browUpL : f.browUpR, down = isLeft ? f.browDownL : f.browDownR;
      e.brow.position.y = e.browY + (up * 0.05 - down * 0.03) * u;
      e.brow.rotation.z = e.side * (down * 0.4 - up * 0.1);
    }

    const N = Character.MOUTH_N, vPer = (N + 1) * 2, pos = this.mouthPos;
    const open = THREE.MathUtils.clamp((f.jawOpen - 0.04) * 1.35, 0, 1);
    if (this.beakLow) this.beakLow.rotation.x = open * 0.55;
    const smile = THREE.MathUtils.clamp(f.smile * 1.3, -0.6, 1);
    const pucker = THREE.MathUtils.clamp(f.pucker, 0, 1);
    const w = 0.27 * R * (1 + 0.35 * Math.max(smile, 0) - 0.45 * pucker) * (1 - 0.15 * open);
    const cy = -0.56 * R, cx = f.mouthShift * 0.025 * u;
    const lift = smile * 0.045 * u;
    const topH = (0.003 + 0.014 * open) * u, botH = (0.003 + 0.12 * open + 0.02 * pucker) * u;
    const put = (i: number, x: number, y: number, rad: number) => {
      pos.setXYZ(i, x, y, Math.sqrt(Math.max(0, rad * rad - x * x - y * y)));
    };
    const showTeeth = open > 0.12 && smile > 0.15 ? 1 : 0;
    const showTongue = open > 0.3 ? 1 : 0;
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * 2 - 1, bulge = Math.pow(1 - t * t, 0.75);
      const x = cx + t * w, base = cy + lift * t * t;
      const yT = base + topH * bulge, yB = base - botH * bulge, gap = yT - yB;
      put(i * 2, x, yT, R * 1.01); put(i * 2 + 1, x, yB, R * 1.01);
      // tongue: lower middle of the opening
      const tx = cx + t * w * 0.62, tb = Math.pow(1 - t * t, 0.6) * showTongue;
      const tBot = cy + lift * 0.4 - botH * 0.96 * Math.pow(1 - (t * 0.62) ** 2, 0.75);
      put(vPer + i * 2, tx, tBot + botH * 0.42 * tb, R * 1.016); put(vPer + i * 2 + 1, tx, tBot, R * 1.016);
      // teeth: a band under the top lip
      const tt = showTeeth * Math.min(gap * 0.3, 0.02 * u);
      const xx = cx + t * w * 0.88, bb = Math.pow(1 - (t * 0.88) ** 2, 0.75);
      const yTop2 = cy + lift * (t * 0.88) ** 2 + topH * bb;
      put(vPer * 2 + i * 2, xx, yTop2, R * 1.02); put(vPer * 2 + i * 2 + 1, xx, yTop2 - tt * bb, R * 1.02);
      // lips: full in the middle, tapering to the corners, with a soft dip in the top lip
      const lipW = Math.pow(1 - t * t, 0.55);
      const tU = 0.065 * R * lipW * (1 - 0.3 * Math.exp(-((t / 0.16) ** 2))) * (1 - 0.3 * Math.max(smile, 0));
      const tL = 0.09 * R * lipW * (1 - 0.25 * Math.max(smile, 0));
      put(vPer * 3 + i * 2, x, yT + tU, R * 1.009); put(vPer * 3 + i * 2 + 1, x, yT, R * 1.009);
      put(vPer * 4 + i * 2, x, yB, R * 1.009); put(vPer * 4 + i * 2 + 1, x, yB - tL, R * 1.009);
    }
    pos.needsUpdate = true;
    if (this.chinBeard) {
      this.chinBeard.position.set(0, -open * 0.26 * R, -open * 0.1 * R);
      for (const m of this.mustache) m.rotation.z = -m.userData.side * (0.3 - 0.3 * Math.max(smile, 0));
    }
  }

  /** Simple springy hair: each strand is a chain of beads hanging from the head. */
  private stepHair(p: Pose, up: THREE.Vector3, dt: number) {
    if (this.chains.length === 0) return;
    this.head.updateMatrix();
    const hs = p.headScale, headR = P.headR * hs * 1.03;
    const chest = tB.copy(p.shC).addScaledVector(up, -0.16 * (p.shC.distanceTo(p.hipC) / P.torso));
    const chestR = 0.21 * Math.max(p.k, 0.2) * (p.shL.distanceTo(p.shR) / (P.shoulderHalf * 2 * Math.max(p.k, 0.2))) ** 0.5;
    const shoulderR = 0.075 * Math.max(p.k, 0.2);
    const g = 4.2 * hs * Math.min(dt, 0.033) ** 2 * 3600 * 0.0006;
    const a = new THREE.Vector3(), d = new THREE.Vector3();
    const push = (pt: THREE.Vector3, c: THREE.Vector3, r: number) => {
      d.subVectors(pt, c);
      const dist = d.length() || 1e-5;
      if (dist < r) pt.addScaledVector(d, (r - dist) / dist);
    };
    for (const c of this.chains) {
      a.copy(c.anchor).applyMatrix4(this.head.matrix);
      const sp = c.spacing * hs;
      if (!c.init || c.pts[0].distanceTo(a) > 2 * hs) {
        c.pts.forEach((pt, i) => { pt.copy(a); pt.y -= i * sp; c.prev[i].copy(pt); });
        c.init = true;
      }
      if (c.stiffness > 0) {
        // A single springy bun that trails the head slightly.
        c.pts[0].lerp(a, c.stiffness + 0.25);
      } else {
        c.pts[0].copy(a);
        for (let i = 1; i < c.pts.length; i++) {
          const pt = c.pts[i], pv = c.prev[i];
          d.subVectors(pt, pv).multiplyScalar(0.9);
          pv.copy(pt);
          pt.add(d); pt.y -= g;
        }
        for (let it = 0; it < 3; it++) {
          for (let i = 1; i < c.pts.length; i++) {
            const pt = c.pts[i];
            d.subVectors(pt, c.pts[i - 1]);
            const len = d.length() || 1e-5;
            pt.addScaledVector(d, (sp - len) / len);
            const r = c.radii[i] * hs * 0.6;
            push(pt, p.headC, headR + r);
            push(pt, chest, chestR + r);
            push(pt, p.shL, shoulderR + r);
            push(pt, p.shR, shoulderR + r);
          }
        }
      }
      c.meshes.forEach((m, i) => { m.position.copy(c.pts[i]); m.scale.setScalar(hs); });
    }
    this.hair?.update(this.chains, p.headC, p.headQuat, P.headR * hs);
  }
}
