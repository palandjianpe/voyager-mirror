// A realistic character loaded from a rigged GLB (made with Meshy) and driven by the same
// joint positions as the cartoon characters. Each frame every bone is turned so it points the
// way the matching body part points, working out from the hips; bone lengths stay the model's own.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Pose } from './character';
import type { FaceState } from './tracker';
import { FaceRig, type FaceMap } from './face-rig';

/** Measurements of the loaded model, in the same units the rig uses. */
export interface ModelSize {
  headR: number; torso: number; neck: number; shoulderHalf: number; hipHalf: number;
  upperArm: number; foreArm: number; hand: number; upperLeg: number; lowerLeg: number; foot: number; ankleH: number;
}

const BONES = ['Hips', 'Spine02', 'Spine01', 'Spine', 'neck', 'Head', 'head_end', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
  'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase',
  'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'] as const;

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
const v4 = new THREE.Vector3(), v5 = new THREE.Vector3(), v6 = new THREE.Vector3(), v7 = new THREE.Vector3(), v8 = new THREE.Vector3();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m4 = new THREE.Matrix4();

/** Rotation that turns direction `a` onto direction `b` (both normalised). */
const turn = (a: THREE.Vector3, b: THREE.Vector3, out: THREE.Quaternion) => out.setFromUnitVectors(a, b);

/** An orthonormal frame from a rough x axis and a y axis, as a quaternion. */
function frameQ(x: THREE.Vector3, y: THREE.Vector3, out: THREE.Quaternion) {
  const yy = v1.copy(y).normalize(), z = v2.crossVectors(x, yy);
  if (z.lengthSq() < 1e-10) z.set(0, 0, 1);
  z.normalize();
  const xx = v3.crossVectors(yy, z).normalize();
  return out.setFromRotationMatrix(m4.makeBasis(xx, yy, z));
}

let steps: THREE.DataTexture | null = null;
/** A cartoon-shaded copy of a model's material, keeping its painted texture and surface detail. */
function toonCopy(m: THREE.MeshStandardMaterial) {
  if (!steps) {
    steps = new THREE.DataTexture(new Uint8Array([165, 215, 255]), 3, 1, THREE.RedFormat);
    steps.minFilter = steps.magFilter = THREE.NearestFilter;
    steps.needsUpdate = true;
  }
  return new THREE.MeshToonMaterial({
    map: m.map, normalMap: m.normalMap, normalScale: m.normalScale, color: m.color, gradientMap: steps,
    transparent: m.transparent, alphaTest: m.alphaTest, side: m.side,
  });
}

export class RiggedModel {
  readonly group = new THREE.Group();
  ready = false;
  size: ModelSize | null = null;

  private root = new THREE.Group();        // holds the loaded scene; placed so the hips land on the pose
  private bones = new Map<string, THREE.Bone>();
  private restWorld = new Map<THREE.Bone, THREE.Quaternion>();   // rest orientation in model space
  private restPos = new Map<string, THREE.Vector3>();            // rest joint positions in model space
  private delta = new Map<THREE.Bone, THREE.Quaternion>();       // this frame's turn away from rest
  private order: THREE.Bone[] = [];                               // parents before children
  private restHipFrame = new THREE.Quaternion();
  private restShoulderFrame = new THREE.Quaternion();
  private face: FaceRig | null = null;

  private restLocal = new Map<THREE.Bone, THREE.Vector3>();         // rest offset of each bone from its parent
  private armClear: number;

  /**
   * `faceUrl` is the map of its eyelids, lips and brows; without it the face stays still.
   * `toon` redraws it with the same stepped cartoon shading as the hand-built characters.
   * `armClear` (degrees) keeps the arms at least that far out from the body, for wide clothes.
   */
  constructor(url: string, faceUrl: string | null, onReady: (m: RiggedModel) => void, onError: (e: unknown) => void,
    { toon = false, armClear = 0 }: { toon?: boolean; armClear?: number } = {}) {
    this.armClear = Math.sin(THREE.MathUtils.degToRad(armClear));
    this.group.add(this.root);
    const faceMap: Promise<FaceMap | null> = faceUrl
      ? fetch(faceUrl).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      : Promise.resolve(null);
    Promise.all([new GLTFLoader().loadAsync(url), faceMap]).then(([gltf, map]) => {
      const scene = gltf.scene;
      this.root.add(scene);
      let skinned: THREE.SkinnedMesh | null = null;
      scene.traverse((o) => {
        const mesh = o as THREE.SkinnedMesh;
        if (mesh.isMesh) {
          mesh.frustumCulled = false; mesh.castShadow = false;
          if (toon) mesh.material = toonCopy(mesh.material as THREE.MeshStandardMaterial);
        }
        if (mesh.isSkinnedMesh && !skinned) skinned = mesh;
        if ((o as THREE.Bone).isBone) this.bones.set(o.name, o as THREE.Bone);
      });
      if (!BONES.every((n) => n === 'head_end' || this.bones.has(n))) {
        onError(new Error('The model is missing some expected bones'));
        return;
      }
      // Both of these measure the model, so they run in its rest pose, before it is ever posed.
      this.captureRest();
      if (map && skinned) this.face = new FaceRig(skinned, map, this.b('Head'), toon);
      this.ready = true;
      onReady(this);
    }).catch(onError);
  }

  private b(name: string) { return this.bones.get(name)!; }
  private p(name: string) { return this.restPos.get(name)!; }

  /** Records the rest pose (the T-pose it was rigged in) and measures the body. */
  private captureRest() {
    this.root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    const invQ = new THREE.Quaternion().setFromRotationMatrix(inv);
    for (const [name, bone] of this.bones) {
      this.restWorld.set(bone, bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(invQ));
      this.restPos.set(name, bone.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv));
      this.delta.set(bone, new THREE.Quaternion());
      this.restLocal.set(bone, bone.position.clone());
    }
    const walk = (o: THREE.Object3D) => { if ((o as THREE.Bone).isBone) this.order.push(o as THREE.Bone); o.children.forEach(walk); };
    walk(this.root);

    const P = (n: string) => this.p(n);
    const dist = (a: string, c: string) => P(a).distanceTo(P(c));
    const shMid = v1.addVectors(P('LeftArm'), P('RightArm')).multiplyScalar(0.5).clone();
    const headTop = this.restPos.get('head_end') ?? P('Head').clone().add(new THREE.Vector3(0, 0.2, 0));
    const ankleH = Math.min(P('LeftFoot').y, P('RightFoot').y) - this.footBottom();
    this.size = {
      headR: P('Head').distanceTo(headTop) * 0.55, torso: P('Hips').distanceTo(shMid), neck: Math.max(0.02, dist('neck', 'Head') * 0.6),
      shoulderHalf: dist('LeftArm', 'RightArm') / 2, hipHalf: dist('LeftUpLeg', 'RightUpLeg') / 2,
      upperArm: dist('LeftArm', 'LeftForeArm'), foreArm: dist('LeftForeArm', 'LeftHand'), hand: dist('LeftForeArm', 'LeftHand') * 0.35,
      upperLeg: dist('LeftUpLeg', 'LeftLeg'), lowerLeg: dist('LeftLeg', 'LeftFoot'), foot: dist('LeftFoot', 'LeftToeBase') * 1.3,
      ankleH: Math.max(0.03, ankleH),
    };
    // Rest frames of the hips and the shoulders: x from right to left, y up the spine.
    frameQ(v2.subVectors(P('LeftUpLeg'), P('RightUpLeg')).clone(), v3.subVectors(shMid, P('Hips')).clone(), this.restHipFrame);
    frameQ(v2.subVectors(P('LeftArm'), P('RightArm')).clone(), v3.subVectors(shMid, P('Hips')).clone(), this.restShoulderFrame);
  }

  /** Height of the lowest point of the mesh, so the soles rest on the ground. */
  private footBottom() {
    const box = new THREE.Box3().setFromObject(this.root);
    const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    return box.min.clone().applyMatrix4(inv).y;
  }

  /** `to`, moved if needed so the segment from `from` leans out along `out` by at least `armClear`. */
  private clear(from: THREE.Vector3, to: THREE.Vector3, out: THREE.Vector3, result: THREE.Vector3) {
    const d = v8.subVectors(to, from), len = d.length();
    if (!this.armClear || len < 1e-6) return result.copy(to);
    d.divideScalar(len);
    const lean = d.dot(out);
    if (lean < this.armClear) d.addScaledVector(out, this.armClear - lean).normalize();
    return result.copy(from).addScaledVector(d, len);
  }

  /** Turns the bones to follow the pose, and scales the model to the tracked shoulders. */
  apply(p: Pose, face?: FaceState) {
    if (!this.ready || !this.size) return;
    if (face) this.face?.apply(face);
    const S = this.size;
    // Scale the model to the tracked shoulders and put its hips on the pose's hips.
    const scale = p.shL.distanceTo(p.shR) / (2 * S.shoulderHalf) || 1;
    this.root.scale.setScalar(scale);
    this.root.position.copy(p.hipC).addScaledVector(this.p('Hips'), -scale);

    // Stretch each part to the tracked body's own proportions. In puppet mode the pose is already built
    // from the model's measurements, so nothing changes; laid over a real person (whose head, arms and
    // legs are proportioned unlike a cartoon toddler's) each part grows or shrinks to cover theirs.
    const fit = (bone: string, want: number, rest: number) => {
      const b = this.bones.get(bone); if (!b) return;
      const f = rest > 1e-6 && want > 1e-6 ? THREE.MathUtils.clamp(want / (rest * scale), 0.5, 3) : 1;
      b.position.copy(this.restLocal.get(b)!).multiplyScalar(f);
    };
    const torso = p.hipC.distanceTo(p.shC);
    for (const n of ['Spine02', 'Spine01', 'Spine', 'neck']) fit(n, torso, S.torso);
    for (const s of ['Left', 'Right'] as const) {
      const L = s === 'Left';
      fit(s + 'ForeArm', (L ? p.shL : p.shR).distanceTo(L ? p.elbowL : p.elbowR), S.upperArm);
      fit(s + 'Hand', (L ? p.elbowL : p.elbowR).distanceTo(L ? p.wristL : p.wristR), S.foreArm);
      fit(s + 'Leg', p.legsVisible ? (L ? p.hipL : p.hipR).distanceTo(L ? p.kneeL : p.kneeR) : 0, S.upperLeg);
      fit(s + 'Foot', p.legsVisible ? (L ? p.kneeL : p.kneeR).distanceTo(L ? p.ankleL : p.ankleR) : 0, S.lowerLeg);
    }
    // The head matches the tracked head (headScale is relative to the measured head, which is the model's own).
    this.b('Head').scale.setScalar(THREE.MathUtils.clamp((p.headScale || 1) / scale, 0.3, 4));

    const up = v1.subVectors(p.shC, p.hipC).normalize().clone();
    const hipQ = frameQ(new THREE.Vector3().subVectors(p.hipL, p.hipR), up, new THREE.Quaternion()).multiply(q1.copy(this.restHipFrame).invert());
    const shQ = frameQ(new THREE.Vector3().subVectors(p.shL, p.shR), up, new THREE.Quaternion()).multiply(q1.copy(this.restShoulderFrame).invert());

    const set = (name: string, q: THREE.Quaternion) => { const bone = this.bones.get(name); if (bone) this.delta.get(bone)!.copy(q); };
    // Turn a limb bone so its rest direction (bone → child) follows `want`, starting from its parent's turn.
    const aim = (name: string, child: string, parentQ: THREE.Quaternion, from: THREE.Vector3, to: THREE.Vector3) => {
      const rest = v2.subVectors(this.p(child), this.p(name)).normalize().applyQuaternion(parentQ);
      const want = v3.subVectors(to, from);
      if (want.lengthSq() < 1e-10) { set(name, parentQ); return parentQ.clone(); }
      const q = turn(rest, want.normalize(), new THREE.Quaternion()).multiply(parentQ);
      set(name, q);
      return q;
    };

    set('Hips', hipQ);
    set('Spine02', q2.copy(hipQ).slerp(shQ, 0.33)); set('Spine01', q2.copy(hipQ).slerp(shQ, 0.66)); set('Spine', shQ);
    set('neck', shQ);
    // The head follows the tracked head turn (it is already in world space).
    set('Head', q2.copy(p.headQuat));
    for (const s of ['Left', 'Right'] as const) {
      const L = s === 'Left';
      set(s + 'Shoulder', shQ);
      // Arms swing out from the body at least `armClear`, so they never pass through a wide skirt.
      const sh = L ? p.shL : p.shR;
      const out = v4.subVectors(L ? p.shL : p.shR, L ? p.shR : p.shL).normalize();
      const elbow = this.clear(sh, L ? p.elbowL : p.elbowR, out, v5);
      const wrist = this.clear(elbow, v6.copy(L ? p.wristL : p.wristR).add(v7.subVectors(elbow, L ? p.elbowL : p.elbowR)), out, v6);
      const arm = aim(s + 'Arm', s + 'ForeArm', shQ, sh, elbow);
      const fore = aim(s + 'ForeArm', s + 'Hand', arm, elbow, wrist);
      set(s + 'Hand', fore);
      const thigh = aim(s + 'UpLeg', s + 'Leg', hipQ, L ? p.hipL : p.hipR, L ? p.kneeL : p.kneeR);
      const shin = aim(s + 'Leg', s + 'Foot', thigh, L ? p.kneeL : p.kneeR, L ? p.ankleL : p.ankleR);
      aim(s + 'Foot', s + 'ToeBase', shin, L ? p.ankleL : p.ankleR, L ? p.toeL : p.toeR);
    }

    // World orientation = turn × rest orientation; convert to each bone's local rotation, parents first.
    const rootQ = this.root.getWorldQuaternion(new THREE.Quaternion());
    const world = new Map<THREE.Object3D, THREE.Quaternion>();
    for (const bone of this.order) {
      const parent = bone.parent!;
      const d = this.delta.get(bone)!;
      // Bones we don't drive (toes, head end, ...) just follow their parent's turn.
      if (!BONES.includes(bone.name as typeof BONES[number]) || bone.name === 'head_end' || bone.name.endsWith('ToeBase')) {
        const pd = (parent as THREE.Bone).isBone ? this.delta.get(parent as THREE.Bone) : undefined;
        if (pd) d.copy(pd);
      }
      // Deltas are in scene space, so they apply outside the model's own (root) orientation.
      const w = new THREE.Quaternion().copy(d).multiply(q1.copy(rootQ).multiply(this.restWorld.get(bone)!));
      world.set(bone, w);
      const parentWorld = world.get(parent) ?? parent.getWorldQuaternion(new THREE.Quaternion());
      bone.quaternion.copy(q2.copy(parentWorld).invert().multiply(w));
    }
  }
}
