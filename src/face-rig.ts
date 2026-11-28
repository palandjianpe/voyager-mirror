// Facial expressions for the realistic character. Its 3D model has no expression controls, so
// they are built here when it loads, from a map of where its eyelids, lips and brows are
// (public/characters/islander-face.json, found with src/dev/face-points.ts):
//  - the mesh is split along the line where the lips meet, so the jaw can open the mouth, with a
//    dark mouth and upper teeth behind it;
//  - morph targets open the jaw, smile, pucker and raise or lower each brow;
//  - the eyes are only painted on (a handful of vertices each), so a blink is a small eyelid that
//    slides down over each eye, wearing the skin from just above it.
import * as THREE from 'three';
import type { FaceState } from './tracker';

type V = [number, number, number];
export interface FaceMap { head: V; headTop: V; points: Record<string, V>; lines: Record<string, V[]> }

const TARGETS = ['jaw', 'smile', 'browUpL', 'browUpR', 'browDownL', 'browDownR', 'pucker'] as const;
type Target = typeof TARGETS[number];

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Height of a traced contour at horizontal position x (contours run corner to corner). */
function lineY(line: V[], x: number) {
  const pts = [...line].sort((a, b) => a[0] - b[0]);
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const t = (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0] || 1);
    return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t;
  }
  return pts[pts.length - 1][1];
}

/**
 * Cuts the mesh along the lip line. Every triangle the line passes through (between the mouth
 * corners) is split there, and the new vertices on the line are made twice, once for the upper lip
 * and once for the lower, so the two lips can part. At rest both copies sit in the same place, so
 * the closed mouth looks exactly as before. Returns the rest positions (in `W`'s space) including
 * the new vertices, and which vertices belong to the lower face.
 */
function splitAlongLips(geo: THREE.BufferGeometry, W: Float32Array, lipY: (x: number) => number,
  cornerX: number, lipZ: number): { W: Float32Array; lower: Uint8Array } {
  const n0 = W.length / 3;
  const s = new Float32Array(n0);
  for (let i = 0; i < n0; i++) s[i] = W[i * 3 + 1] - lipY(W[i * 3]);
  const noCut = { W, lower: Uint8Array.from(s, (v) => (v < 0 ? 1 : 0)) };
  const idx = geo.index;
  const attrs = Object.entries(geo.attributes) as [string, THREE.BufferAttribute][];
  if (!idx || attrs.some(([, a]) => (a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute)
    || Object.keys(geo.morphAttributes).length || geo.groups.length > 1) return noCut;

  const above = (i: number) => s[i] >= 0;
  const near = (i: number) => Math.abs(W[i * 3]) < cornerX + 0.012 && W[i * 3 + 2] > lipZ - 0.015 && Math.abs(s[i]) < 0.02;
  const crosses = (a: number, b: number) => above(a) !== above(b) && near(a) && near(b);
  const key = (a: number, b: number) => (a < b ? a * n0 + b : b * n0 + a);

  // An edge cut by a triangle whose other edge is not cut must stay joined, or a crack would open.
  const joined = new Set<number>();
  for (let f = 0; f < idx.count; f += 3) {
    const t = [idx.getX(f), idx.getX(f + 1), idx.getX(f + 2)];
    const cut = [0, 1, 2].filter((e) => crosses(t[e], t[(e + 1) % 3]));
    if (cut.length === 1) joined.add(key(t[cut[0]], t[(cut[0] + 1) % 3]));
  }

  // New vertices, each part of the way along an edge from its upper end `u` to its lower end `l`.
  const extra: { u: number; l: number; t: number; lower: boolean }[] = [];
  const made = new Map<number, [number, number]>();
  const crossing = (a: number, b: number): [number, number] => {
    const k = key(a, b);
    const had = made.get(k); if (had) return had;
    const [u, l] = above(a) ? [a, b] : [b, a];
    const t = s[u] / (s[u] - s[l]);
    const x = W[u * 3] + (W[l * 3] - W[u * 3]) * t;
    const up = n0 + extra.length; extra.push({ u, l, t, lower: false });
    let low = up;
    if (Math.abs(x) < cornerX && !joined.has(k)) { low = n0 + extra.length; extra.push({ u, l, t, lower: true }); }
    const r: [number, number] = [up, low]; made.set(k, r); return r;
  };

  const out: number[] = [];
  for (let f = 0; f < idx.count; f += 3) {
    const t = [idx.getX(f), idx.getX(f + 1), idx.getX(f + 2)];
    const cut = [0, 1, 2].map((e) => crosses(t[e], t[(e + 1) % 3]));
    const count = cut.filter(Boolean).length;
    if (count === 0) { out.push(t[0], t[1], t[2]); continue; }
    if (count === 2) {
      // The corner on its own side of the line gets a small triangle; the other side a quad.
      const lone = cut[0] && cut[2] ? 0 : cut[0] && cut[1] ? 1 : 2;
      const p = t[lone], q = t[(lone + 1) % 3], r = t[(lone + 2) % 3];
      const pq = crossing(p, q), pr = crossing(p, r);
      const side = above(p) ? 0 : 1, other = 1 - side;
      out.push(p, pq[side], pr[side], pq[other], q, r, pq[other], r, pr[other]);
    } else {
      const e = cut.indexOf(true);
      const p = t[e], q = t[(e + 1) % 3], r = t[(e + 2) % 3];
      const m = crossing(p, q)[0];
      out.push(p, m, r, m, q, r);
    }
  }
  if (!extra.length) return noCut;

  const n1 = n0 + extra.length;
  for (const [name, a] of attrs) {
    const size = a.itemSize;
    const Arr = a.array.constructor as new (n: number) => THREE.TypedArray;
    const arr = new Arr(n1 * size); arr.set(a.array as ArrayLike<number>);
    const na = new THREE.BufferAttribute(arr, size, a.normalized);
    const blend = !name.startsWith('skin');   // bone indices and weights are copied, not blended
    extra.forEach((e, k) => {
      for (let c = 0; c < size; c++) {
        const v = blend ? a.getComponent(e.u, c) + (a.getComponent(e.l, c) - a.getComponent(e.u, c)) * e.t
          : a.getComponent(e.lower ? e.l : e.u, c);
        na.setComponent(n0 + k, c, v);
      }
    });
    geo.setAttribute(name, na);
  }
  geo.setIndex(out);

  const W1 = new Float32Array(n1 * 3); W1.set(W);
  const lower = new Uint8Array(n1); lower.set(noCut.lower);
  extra.forEach((e, k) => {
    for (let c = 0; c < 3; c++) W1[(n0 + k) * 3 + c] = W[e.u * 3 + c] + (W[e.l * 3 + c] - W[e.u * 3 + c]) * e.t;
    lower[n0 + k] = e.lower ? 1 : 0;
  });
  return { W: W1, lower };
}

type RGB = [number, number, number];
/** Reads a texture's colours (0–255) at texture positions. */
function texturePixels(tex: THREE.Texture) {
  const img = tex.image as CanvasImageSource & { width: number; height: number };
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  const fr = (v: number) => v - Math.floor(v);
  return (uv: THREE.Vector2): RGB | null => {
    const x = Math.min(c.width - 1, Math.floor(fr(uv.x) * c.width));
    const yy = tex.flipY ? 1 - fr(uv.y) : fr(uv.y);
    const y = Math.min(c.height - 1, Math.floor(yy * c.height));
    const i = (y * c.width + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };
}

/** Distance between the outer eye corners of the adult face the expression sizes were tuned on. */
const ADULT_EYE_SPAN = 0.0887;
const _q = new THREE.Quaternion(), _X = new THREE.Vector3(1, 0, 0);

/**
 * A painted row of teeth for an arch, center outwards: `widths` are the teeth on one side in mm,
 * `archMM` the arch's full length. Upper teeth have their gum at the top, lower ones at the bottom.
 * The sides fade into shadow, as they do inside a real mouth.
 */
function teethMaterial(widths: number[], archMM: number, upper: boolean) {
  const W = 1024, H = 192, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const gumH = H * 0.3, toothTop = upper ? gumH : 0, toothBot = upper ? H : H - gumH;
  g.fillStyle = '#b45a62'; g.fillRect(0, 0, W, H);                    // gum
  g.fillStyle = '#3a1418'; g.fillRect(0, toothTop, W, toothBot - toothTop);   // gaps between teeth
  const px = W / archMM;
  const tooth = (x0: number, x1: number) => {
    const r = Math.min((x1 - x0) * 0.45, 26), inset = 2.5;
    const grad = g.createLinearGradient(0, toothTop, 0, toothBot);
    grad.addColorStop(0, upper ? '#b9a88f' : '#ddd3c2');
    grad.addColorStop(upper ? 0.4 : 0.6, '#ddd3c2');
    grad.addColorStop(1, upper ? '#cfc2ad' : '#a8977f');
    g.fillStyle = grad;
    g.beginPath();
    g.roundRect(x0 + inset, toothTop - (upper ? r : 0), x1 - x0 - inset * 2, toothBot - toothTop + r, upper ? [0, 0, r, r] : [r, r, 0, 0]);
    g.fill();
  };
  for (const side of [1, -1]) {
    let at = W / 2;
    for (const w of widths) { const next = at + side * w * px; tooth(Math.min(at, next), Math.max(at, next)); at = next; }
  }
  // Shadow toward the back of the mouth.
  const shade = g.createLinearGradient(0, 0, W, 0);
  shade.addColorStop(0.2, 'rgba(30,8,10,0.95)'); shade.addColorStop(0.32, 'rgba(30,8,10,0.55)');
  shade.addColorStop(0.44, 'rgba(30,8,10,0.08)'); shade.addColorStop(0.56, 'rgba(30,8,10,0.08)');
  shade.addColorStop(0.68, 'rgba(30,8,10,0.55)'); shade.addColorStop(0.8, 'rgba(30,8,10,0.95)');
  g.fillStyle = shade; g.fillRect(0, 0, W, H);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide });
}

/** One eyelid: a small grid that slides from the upper lid line down to the lower one. */
interface Lid { mesh: THREE.Mesh; x: number[]; yu: number[]; yl: number[]; z: number[][]; lash?: THREE.Mesh }
const LID_COLS = 10, LID_ROWS = 5;

export class FaceRig {
  private mesh: THREE.SkinnedMesh;
  private index: Record<Target, number> = {} as Record<Target, number>;
  private lids: { L: Lid | null; R: Lid | null } = { L: null, R: null };
  private jaw: { pivot: THREE.Object3D; rest: THREE.Quaternion; angle: number } | null = null;

  /**
   * Call while the model is still in its rest pose, unscaled and unmoved, so its rest space is the
   * space the face map was measured in.
   */
  /** `cartoon`: the eyes are big painted cartoon eyes, closed by plain skin lids with a lash line. */
  constructor(mesh: THREE.SkinnedMesh, map: FaceMap, headBone: THREE.Bone, cartoon = false) {
    this.mesh = mesh;
    const geo = mesh.geometry as THREE.BufferGeometry;
    // A skinned mesh is drawn through its bones, not its node: at rest a vertex sits at
    // bindMatrix × position (the node itself may carry an unrelated scale, like Meshy's 0.01 armature).
    const toWorld = mesh.bindMatrix.clone(), toLocal = toWorld.clone().invert();
    const linear = new THREE.Matrix3().setFromMatrix4(toLocal);

    // Every size below is for an adult face. A bigger or smaller face (a cartoon toddler's head is about
    // half again as big) is worked on scaled to that size, and the results are scaled back.
    const u = Math.abs(map.points.lEyeOuter[0] - map.points.rEyeOuter[0]) / ADULT_EYE_SPAN || 1;
    const sc = (p: V): V => [p[0] / u, p[1] / u, p[2] / u];
    const P = Object.fromEntries(Object.entries(map.points).map(([k, p]) => [k, sc(p)])) as Record<string, V>;
    const L = Object.fromEntries(Object.entries(map.lines).map(([k, l]) => [k, l.map(sc)])) as Record<string, V[]>;
    const head = new THREE.Vector3(...sc(map.head));
    const mouthW = Math.abs(P.mouthL[0] - P.mouthR[0]);
    const lipZ = P.lipUpIn[2];
    const lipY = (x: number) => (lineY(L.lipUpper, x) + lineY(L.lipLower, x)) / 2;

    // Rest positions in the face map's space.
    const pos0 = geo.attributes.position as THREE.BufferAttribute;
    let W: Float32Array = new Float32Array(pos0.count * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < pos0.count; i++) { v.fromBufferAttribute(pos0, i).applyMatrix4(toWorld).divideScalar(u); W[i * 3] = v.x; W[i * 3 + 1] = v.y; W[i * 3 + 2] = v.z; }

    const ends = [L.lipUpper[0][0], L.lipUpper[L.lipUpper.length - 1][0]];
    const cornerX = Math.min(...ends.map(Math.abs)) * 0.95;
    const cut = splitAlongLips(geo, W, lipY, cornerX, lipZ);
    W = cut.W;
    const lower = cut.lower;
    const n = W.length / 3;

    const deltas: Record<Target, Float32Array> = {} as Record<Target, Float32Array>;
    for (const t of TARGETS) deltas[t] = new Float32Array(n * 3);
    const add = (t: Target, i: number, dx: number, dy: number, dz: number) => {
      const d = deltas[t]; d[i * 3] += dx; d[i * 3 + 1] += dy; d[i * 3 + 2] += dz;
    };

    const brows = [
      { up: 'browUpL' as Target, down: 'browDownL' as Target, mid: P.lBrow, inner: P.lBrowInner, outer: P.lBrowOuter },
      { up: 'browUpR' as Target, down: 'browDownR' as Target, mid: P.rBrow, inner: P.rBrowInner, outer: P.rBrowOuter },
    ];
    const hinge = new THREE.Vector3(0, P.lipUpIn[1] + 0.012, head.z - 0.02);
    const jawAngle = 0.2;   // radians at full open
    const chinY = P.chin[1];
    for (let i = 0; i < n; i++) {
      const x = W[i * 3], y = W[i * 3 + 1], z = W[i * 3 + 2];
      if (z < head.z - 0.04 || y < chinY - 0.06 || y > P.forehead[1] + 0.02) continue;   // only the face

      // Jaw: the lower face swings down around a hinge behind the mouth, fading at the neck and jaw sides.
      if (lower[i] && z > head.z) {
        const side = 1 - smooth(mouthW * 0.9, mouthW * 1.5, Math.abs(x));
        const neck = smooth(chinY - 0.045, chinY - 0.005, y);
        // Near the lips the opening tapers toward the corners, so the mouth opens in an oval.
        const lipNear = 1 - smooth(0, 0.014, lipY(x) - y);
        const oval = Math.sqrt(clamp01(1 - (x / (cornerX * 1.08)) ** 2));
        const wgt = side * neck * (1 - lipNear + lipNear * (0.25 + 0.75 * oval));
        if (wgt > 0) {
          const dy = y - hinge.y, dz = z - hinge.z, a = jawAngle * wgt;
          const ny = hinge.y + dy * Math.cos(a) - dz * Math.sin(a), nz = hinge.z + dy * Math.sin(a) + dz * Math.cos(a);
          add('jaw', i, 0, ny - y, nz - z);
        }
      }

      // Smile and pucker: pulls around the mouth corners, with the cheeks lifting a little.
      for (const c of [P.mouthL, P.mouthR]) {
        const out = Math.sign(c[0]);
        const d = Math.hypot(x - c[0], y - c[1], (z - c[2]) * 0.6);
        const f = 1 - smooth(0.006, 0.03, d);
        if (f > 0) {
          add('smile', i, out * 0.005 * f, 0.008 * f, -0.0015 * f);
          add('pucker', i, -out * 0.007 * f, 0, 0.003 * f);
        }
        const ck = Math.hypot(x - (c[0] + out * 0.012), y - (c[1] + 0.024), (z - c[2]) * 0.5);
        const fc = 1 - smooth(0.004, 0.024, ck);
        if (fc > 0) add('smile', i, 0, 0.003 * fc, 0.0015 * fc);
      }
      // Pucker also pushes the lips forward a touch.
      const lipD = Math.hypot(x / (mouthW * 0.6), (y - lipY(x)) / 0.012);
      if (lipD < 1 && z > lipZ - 0.012) add('pucker', i, 0, 0, 0.004 * (1 - lipD));

      // Brows: raise or lower each brow, the outer end moving a little less.
      for (const b of brows) {
        const x0 = Math.min(b.inner[0], b.outer[0]) - 0.008, x1 = Math.max(b.inner[0], b.outer[0]) + 0.008;
        if (x < x0 || x > x1) continue;
        const toward = Math.abs(x) > Math.abs(b.mid[0]) ? b.outer : b.inner;
        const by = b.mid[1] + (toward[1] - b.mid[1]) * Math.min(1, Math.abs(x - b.mid[0]) / Math.max(0.001, Math.abs(toward[0] - b.mid[0])));
        const f = 1 - smooth(0.004, 0.02, Math.abs(y - by));
        if (f <= 0) continue;
        const outerFade = 1 - 0.4 * Math.min(1, Math.abs(x - b.inner[0]) / Math.max(0.001, Math.abs(b.outer[0] - b.inner[0])));
        add(b.up, i, 0, 0.006 * f * outerFade, 0.0005 * f);
        add(b.down, i, 0, -0.004 * f * (1.4 - outerFade), -0.0008 * f);
      }
    }

    // Convert to the mesh's own space and install as relative morph targets.
    const morphs: THREE.BufferAttribute[] = [];
    const dv = new THREE.Vector3();
    TARGETS.forEach((t, k) => {
      const d = deltas[t];
      for (let i = 0; i < n; i++) {
        dv.set(d[i * 3], d[i * 3 + 1], d[i * 3 + 2]).multiplyScalar(u).applyMatrix3(linear);
        d[i * 3] = dv.x; d[i * 3 + 1] = dv.y; d[i * 3 + 2] = dv.z;
      }
      const attr = new THREE.Float32BufferAttribute(d, 3); attr.name = t;
      morphs.push(attr); this.index[t] = k;
    });
    geo.morphAttributes.position = morphs;
    geo.morphTargetsRelative = true;
    mesh.updateMorphTargets();

    // The mouth parts and eyelids are built in the scaled space, inside a holder that scales them back
    // and rides on the head bone.
    const holder = new THREE.Group();
    holder.scale.setScalar(u);

    // Inside the mouth, built in rest space (world space here, as the model has not been placed yet).
    // The cavity is the inside of a dark bag sitting behind the lips: only its far wall is drawn, so it
    // fills every view through the opening without ever showing through the face.
    const mouthC = new THREE.Vector3(0, (P.lipUpIn[1] + P.lipLowIn[1]) / 2, lipZ);
    const cavity = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18),
      new THREE.MeshStandardMaterial({ color: '#3a1317', roughness: 0.95, side: THREE.BackSide }));
    cavity.scale.set(Math.max(0.034, mouthW * 0.68), 0.028, 0.04);
    cavity.position.set(0, mouthC.y - 0.006, mouthC.z - 0.038);

    // Upper teeth: an arch following the lips, mostly hidden under the upper lip.
    const upperR = 0.03;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(upperR, upperR * 0.97, 0.012, 40, 1, true, -1.2, 2.4),
      teethMaterial([8.5, 6.5, 7.5, 7, 6.5], upperR * 2.4 * 1000, true));
    upper.position.set(0, mouthC.y + 0.0012, mouthC.z - 0.0065 - upperR);

    // The jaw: lower teeth and tongue swing down with the chin around the same hinge as the skin.
    const pivot = new THREE.Object3D();
    pivot.position.copy(hinge);
    const lowerR = 0.026;
    const lowerTeeth = new THREE.Mesh(new THREE.CylinderGeometry(lowerR * 0.97, lowerR, 0.009, 36, 1, true, -1.15, 2.3),
      teethMaterial([5.5, 6, 7, 7, 6.5], lowerR * 2.3 * 1000, false));
    lowerTeeth.position.set(0, mouthC.y - 0.0062, mouthC.z - 0.011 - lowerR).sub(hinge);
    const tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14),
      new THREE.MeshStandardMaterial({ color: '#8e4048', roughness: 0.5 }));
    tongue.scale.set(0.019, 0.0058, 0.022);
    tongue.position.set(0, mouthC.y - 0.0085, mouthC.z - 0.035).sub(hinge);
    pivot.add(lowerTeeth, tongue);

    holder.add(cavity, upper, pivot);
    for (const m of [cavity, upper, lowerTeeth, tongue]) m.frustumCulled = false;
    this.jaw = { pivot, rest: pivot.quaternion.clone(), angle: jawAngle };

    // Eyelids.
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
    const texture = (material as THREE.MeshStandardMaterial).map;
    if (uv && cartoon && texture?.image) {
      const probe = this.surfaceProbe(W, geo.index!, uv, [L.lLidUp, L.lLidLow, L.rLidUp, L.rLidLow], head.z, 0.04);
      const pixel = texturePixels(texture);
      // Skin colour: the middle of several spots around the eyes that are well clear of them.
      const spots: [number, number][] = [[0, (P.rEyeInner[1] + P.lEyeInner[1]) / 2 - 0.004]];
      for (const e of [P.lEyeOuter, P.rEyeOuter]) spots.push([e[0] * 0.7, e[1] - 0.03], [e[0] * 0.5, e[1] - 0.034]);
      const cols = spots.map(([x, y]) => { const h = probe(x, y); return h ? pixel(h.uv) : null; }).filter((c): c is RGB => !!c);
      const skin: RGB = [0, 1, 2].map((k) => cols.map((c) => c[k]).sort((a, b) => a - b)[cols.length >> 1]) as RGB;
      const lidMat = (material as THREE.MeshStandardMaterial).clone();
      lidMat.map = null; lidMat.normalMap = null;
      lidMat.color = new THREE.Color('#ffffff'); lidMat.vertexColors = true;
      const lashMat = (material as THREE.MeshStandardMaterial).clone();
      lashMat.map = null; lashMat.normalMap = null; lashMat.color = new THREE.Color('#2b1a14');
      this.lids.L = this.makeCartoonLid(P.lEyeInner, P.lEyeOuter, probe, pixel, skin, lidMat, lashMat, holder);
      this.lids.R = this.makeCartoonLid(P.rEyeInner, P.rEyeOuter, probe, pixel, skin, lidMat, lashMat, holder);
    } else if (uv) {
      const probe = this.surfaceProbe(W, geo.index!, uv, [L.lLidUp, L.lLidLow, L.rLidUp, L.rLidLow], head.z);
      this.lids.L = this.makeLid(L.lLidUp, L.lLidLow, probe, material, holder);
      this.lids.R = this.makeLid(L.rLidUp, L.rLidLow, probe, material, holder);
    }
    holder.updateMatrixWorld(true);
    headBone.attach(holder);
  }

  /** Looks straight onto the face at (x, y): the surface depth there and its texture position. */
  private surfaceProbe(W: Float32Array, index: THREE.BufferAttribute, uv: THREE.BufferAttribute, lines: V[][], headZ: number, pad = 0) {
    const all = lines.flat();
    const x0 = Math.min(...all.map((p) => p[0])) - Math.max(pad, 0.015), x1 = Math.max(...all.map((p) => p[0])) + Math.max(pad, 0.015);
    const y0 = Math.min(...all.map((p) => p[1])) - Math.max(pad, 0.015), y1 = Math.max(...all.map((p) => p[1])) + Math.max(pad, 0.03);
    const inBox = (i: number) => W[i * 3] > x0 && W[i * 3] < x1 && W[i * 3 + 1] > y0 && W[i * 3 + 1] < y1 && W[i * 3 + 2] > headZ;
    const tris: number[] = [];
    for (let f = 0; f < index.count; f += 3) {
      const a = index.getX(f), b = index.getX(f + 1), c = index.getX(f + 2);
      if (inBox(a) || inBox(b) || inBox(c)) tris.push(a, b, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(W, 3));
    g.setAttribute('uv', uv);
    g.setIndex(tris);
    const probeMesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
    const ray = new THREE.Raycaster(), dir = new THREE.Vector3(0, 0, -1), from = new THREE.Vector3();
    return (x: number, y: number) => {
      ray.set(from.set(x, y, headZ + 1), dir);
      const hit = ray.intersectObject(probeMesh, false)[0];
      return hit && hit.uv ? { z: hit.point.z, uv: hit.uv.clone() } : null;
    };
  }

  private makeLid(up: V[], low: V[], probe: (x: number, y: number) => { z: number; uv: THREE.Vector2 } | null,
    material: THREE.Material, holder: THREE.Object3D): Lid | null {
    const xs = up.map((p) => p[0]);
    const xa = Math.min(...xs), xb = Math.max(...xs);
    const lid: Lid = { mesh: null!, x: [], yu: [], yl: [], z: [] };
    const uvs: number[] = [];
    for (let c = 0; c < LID_COLS; c++) {
      const x = xa + (xb - xa) * (c / (LID_COLS - 1));
      const yu = lineY(up, x), yl = lineY(low, x), h = Math.max(0, yu - yl);
      lid.x.push(x); lid.yu.push(yu); lid.yl.push(yl);
      const zs: number[] = [];
      for (let r = 0; r < LID_ROWS; r++) {
        const f = r / (LID_ROWS - 1);
        const at = probe(x, yu - h * f);
        // The lid wears the skin just above the eye, its lower edge the lash line.
        const skin = probe(x, yu + 0.0006 + (1 - f) * Math.max(h, 0.004) * 0.9);
        if (!at || !skin) return null;
        zs.push(at.z);
        uvs.push(skin.uv.x, skin.uv.y);
      }
      lid.z.push(zs);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(LID_COLS * LID_ROWS * 3), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const tris: number[] = [];
    const id = (c: number, r: number) => c * LID_ROWS + r;
    for (let c = 0; c < LID_COLS - 1; c++) for (let r = 0; r < LID_ROWS - 1; r++) {
      tris.push(id(c, r), id(c, r + 1), id(c + 1, r), id(c + 1, r), id(c, r + 1), id(c + 1, r + 1));
    }
    g.setIndex(tris);
    lid.mesh = new THREE.Mesh(g, material);
    lid.mesh.frustumCulled = false;
    this.shapeLid(lid, 1);
    g.computeVertexNormals();      // the closed lid's normals serve for every amount of closing
    lid.mesh.visible = false;
    holder.add(lid.mesh);
    return lid;
  }

  /**
   * A lid for a painted cartoon eye. The eye's outline is found in the texture: looking onto the face
   * around the eye, every spot that is clearly not skin (white, iris, pupil, lashes) is eye, and each
   * column of the eye runs from its top to its bottom. The lid is plain skin with a dark lash line.
   */
  private makeCartoonLid(inner: V, outer: V, probe: (x: number, y: number) => { z: number; uv: THREE.Vector2 } | null,
    pixel: (uv: THREE.Vector2) => RGB | null, skin: RGB, lidMat: THREE.Material, lashMat: THREE.Material, holder: THREE.Object3D): Lid | null {
    const cx = (inner[0] + outer[0]) / 2, cy = (inner[1] + outer[1]) / 2, w = Math.abs(outer[0] - inner[0]);
    const N = 56, M = 90, x0 = cx - w, x1 = cx + w, y0 = cy - w, y1 = cy + w;
    const X = (i: number) => x0 + (x1 - x0) * (i / (N - 1)), Y = (j: number) => y0 + (y1 - y0) * (j / (M - 1));
    const eye = (x: number, y: number) => {
      const h = probe(x, y), c = h && pixel(h.uv);
      return !!c && Math.hypot(c[0] - skin[0], c[1] - skin[1], c[2] - skin[2]) > 70;
    };
    const jc = Math.round(((cy - y0) / (y1 - y0)) * (M - 1));
    const found: { x: number; top: number; bot: number }[] = [];
    for (let i = 0; i < N; i++) {
      const col = Array.from({ length: M }, (_, j) => eye(X(i), Y(j)));
      // Start from the eye's middle row (or the nearest eye spot to it) and grow up and down.
      let j0 = -1;
      for (let d = 0; d < M * 0.12 && j0 < 0; d++) { if (col[jc + d]) j0 = jc + d; else if (col[jc - d]) j0 = jc - d; }
      if (j0 < 0) { found.push({ x: X(i), top: NaN, bot: NaN }); continue; }
      let top = j0, bot = j0;
      for (let j = j0 + 1, gap = 0; j < M; j++) { if (col[j]) { top = j; gap = 0; } else if (++gap > 2) break; }
      for (let j = j0 - 1, gap = 0; j >= 0; j--) { if (col[j]) { bot = j; gap = 0; } else if (++gap > 2) break; }
      found.push({ x: X(i), top: Y(top), bot: Y(bot) });
    }
    // The eye is the unbroken run of columns through its middle.
    let a = N >> 1, b = N >> 1;
    if (isNaN(found[a].top)) return null;
    while (a > 0 && !isNaN(found[a - 1].top)) a--;
    while (b < N - 1 && !isNaN(found[b + 1].top)) b++;
    const run = found.slice(a, b + 1);
    if (run.length < 6) return null;
    const at = (x: number, k: 'top' | 'bot') => {
      const t = THREE.MathUtils.clamp((x - run[0].x) / (run[run.length - 1].x - run[0].x), 0, 1) * (run.length - 1);
      const i = Math.min(run.length - 2, Math.floor(t)), f = t - i;
      return run[i][k] + (run[i + 1][k] - run[i][k]) * f;
    };
    const lid: Lid = { mesh: null!, x: [], yu: [], yl: [], z: [] };
    const margin = 0.0016, xa = run[0].x - 0.0016, xb = run[run.length - 1].x + 0.0016;
    const colors: number[] = [];
    const near = (x: number, y: number) => {
      const h = probe(x, y), c = h && pixel(h.uv);
      return c && Math.hypot(c[0] - skin[0], c[1] - skin[1], c[2] - skin[2]) < 60 ? c : skin;
    };
    const lin = (c: RGB) => new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace);
    for (let c = 0; c < LID_COLS; c++) {
      const x = xa + (xb - xa) * (c / (LID_COLS - 1));
      // Average with the neighbouring columns to smooth the outline a little; the lid reaches just past the
      // painted outline all round, closing to a point at the corners.
      const mid = (k: 'top' | 'bot') => (at(x - 0.0008, k) + at(x, k) + at(x + 0.0008, k)) / 3;
      const round = Math.sqrt(Math.max(0, 1 - ((2 * c) / (LID_COLS - 1) - 1) ** 2));
      const top = mid('top') + margin * (0.3 + 0.7 * round);
      const bot = mid('bot') - margin * (0.3 + 0.7 * round);
      lid.x.push(x); lid.yu.push(top); lid.yl.push(Math.min(bot, top));
      const zs: number[] = [];
      for (let r = 0; r < LID_ROWS; r++) {
        const hit = probe(x, top - (top - bot) * (r / (LID_ROWS - 1)));
        zs.push(hit ? hit.z : (zs.length ? zs[zs.length - 1] : cy));
      }
      lid.z.push(zs);
      // The lid takes the skin colour just above the eye at the top, blending to that just below it.
      const above = lin(near(x, top + 0.0018)), below = lin(near(x, bot - 0.0018));
      for (let r = 0; r < LID_ROWS; r++) { const t = above.clone().lerp(below, r / (LID_ROWS - 1)); colors.push(t.r, t.g, t.b); }
    }
    if (lid.z.flat().some((z) => z === cy)) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(LID_COLS * LID_ROWS * 3), 3));
    const tris: number[] = [];
    const id = (c: number, r: number) => c * LID_ROWS + r;
    for (let c = 0; c < LID_COLS - 1; c++) for (let r = 0; r < LID_ROWS - 1; r++) {
      tris.push(id(c, r), id(c, r + 1), id(c + 1, r), id(c + 1, r), id(c, r + 1), id(c + 1, r + 1));
    }
    g.setIndex(tris);
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    lid.mesh = new THREE.Mesh(g, lidMat);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(LID_COLS * 2 * 3), 3));
    const lt: number[] = [];
    for (let c = 0; c < LID_COLS - 1; c++) lt.push(c * 2, c * 2 + 1, c * 2 + 2, c * 2 + 2, c * 2 + 1, c * 2 + 3);
    lg.setIndex(lt);
    lid.lash = new THREE.Mesh(lg, lashMat);
    this.shapeLid(lid, 1);
    g.computeVertexNormals(); lg.computeVertexNormals();
    for (const m of [lid.mesh, lid.lash]) { m.frustumCulled = false; m.visible = false; holder.add(m); }
    return lid;
  }

  /** Lowers a lid: 0 is wide open (folded away along the lash line), 1 is shut. */
  private shapeLid(lid: Lid, w: number) {
    const pos = lid.mesh.geometry.attributes.position as THREE.BufferAttribute;
    for (let c = 0; c < LID_COLS; c++) {
      const h = Math.max(0, lid.yu[c] - lid.yl[c]), zs = lid.z[c];
      for (let r = 0; r < LID_ROWS; r++) {
        const f = (r / (LID_ROWS - 1)) * w;
        const k = Math.min(LID_ROWS - 2, Math.floor(f * (LID_ROWS - 1))), t = f * (LID_ROWS - 1) - k;
        const z = zs[k] + (zs[k + 1] - zs[k]) * t + 0.0009 + 0.0012 * Math.sin(Math.PI * f);
        pos.setXYZ(c * LID_ROWS + r, lid.x[c], lid.yu[c] - (h + 0.0005) * f, z);
      }
    }
    pos.needsUpdate = true;
    if (lid.lash) {
      // The lash line rides along the lid's lower edge, thick in the middle and thin at the corners.
      const lp = lid.lash.geometry.attributes.position as THREE.BufferAttribute;
      for (let c = 0; c < LID_COLS; c++) {
        const k = c * LID_ROWS + LID_ROWS - 1;
        const edge = Math.sin(Math.PI * (c / (LID_COLS - 1)));
        const thick = 0.0007 + 0.0011 * edge;
        lp.setXYZ(c * 2, pos.getX(k), pos.getY(k) + thick, pos.getZ(k) + 0.0003);
        lp.setXYZ(c * 2 + 1, pos.getX(k), pos.getY(k) - 0.0002, pos.getZ(k) + 0.0003);
      }
      lp.needsUpdate = true;
    }
  }

  /** Sets the expression from the tracked face (values are the character's own left and right). */
  apply(f: FaceState) {
    const inf = this.mesh.morphTargetInfluences;
    if (inf) {
      const open = clamp01((f.jawOpen - 0.04) * 1.35);
      inf[this.index.jaw] = open;
      if (this.jaw) this.jaw.pivot.quaternion.copy(this.jaw.rest).multiply(_q.setFromAxisAngle(_X, this.jaw.angle * open));
      inf[this.index.smile] = clamp01(f.smile * 1.3);
      inf[this.index.pucker] = clamp01(f.pucker) * (1 - open);
      inf[this.index.browUpL] = clamp01(f.browUpL);
      inf[this.index.browUpR] = clamp01(f.browUpR);
      inf[this.index.browDownL] = clamp01(f.browDownL);
      inf[this.index.browDownR] = clamp01(f.browDownR);
    }
    for (const [lid, w] of [[this.lids.L, f.blinkL], [this.lids.R, f.blinkR]] as const) {
      if (!lid) continue;
      const k = clamp01(w);
      lid.mesh.visible = k > 0.03;
      if (lid.lash) lid.lash.visible = lid.mesh.visible;
      if (lid.mesh.visible) this.shapeLid(lid, k);
    }
  }
}
