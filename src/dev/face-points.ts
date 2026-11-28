// Developer tool, not part of the app: finds the facial features of the realistic character's
// 3D model so expression shapes can be built from them. It renders the head straight on, runs
// MediaPipe's face landmarker on that picture, and traces each landmark back onto the mesh.
// Run it from the browser console on the dev server:
//   const m = await import('/src/dev/face-points.ts'); copy(JSON.stringify(await m.extract()))
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FilesetResolver, FaceLandmarker } from '@mediapipe/tasks-vision';

/** MediaPipe face-mesh landmark indices for the features the expression shapes need. */
const POINTS: Record<string, number> = {
  rEyeOuter: 33, rEyeInner: 133, rEyeUp: 159, rEyeLow: 145, lEyeInner: 362, lEyeOuter: 263, lEyeUp: 386, lEyeLow: 374,
  rBrow: 105, lBrow: 334, rBrowOuter: 70, lBrowOuter: 300, rBrowInner: 107, lBrowInner: 336,
  mouthR: 61, mouthL: 291, lipUpIn: 13, lipLowIn: 14, lipUpOut: 0, lipLowOut: 17, chin: 152, nose: 1, forehead: 10,
};
/** Contours: eyelids and the line where the lips meet (inner lip edge), each traced corner to corner. */
const LINES: Record<string, number[]> = {
  rLidUp: [33, 246, 161, 160, 159, 158, 157, 173, 133], rLidLow: [33, 7, 163, 144, 145, 153, 154, 155, 133],
  lLidUp: [362, 398, 384, 385, 386, 387, 388, 466, 263], lLidLow: [362, 382, 381, 380, 374, 373, 390, 249, 263],
  lipUpper: [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308], lipLower: [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308],
};

export async function extract(url = '/characters/islander-rigged.glb', size = 768) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9a9a9a');
  scene.add(gltf.scene, new THREE.AmbientLight(0xffffff, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(0, 1, 3); scene.add(sun);
  gltf.scene.updateMatrixWorld(true);

  let mesh: THREE.SkinnedMesh | null = null;
  const bones: Record<string, THREE.Vector3> = {};
  gltf.scene.traverse((o) => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) mesh = o as THREE.SkinnedMesh;
    if ((o as THREE.Bone).isBone) bones[o.name] = o.getWorldPosition(new THREE.Vector3());
  });
  if (!mesh) throw new Error('no skinned mesh');
  const head = bones.Head, top = bones.head_end ?? head.clone().add(new THREE.Vector3(0, 0.2, 0));
  // Frame the head: from a little below the chin to the top of the head, looking at the face.
  const h = (top.y - head.y) * 1.9, cy = head.y + (top.y - head.y) * 0.35;
  const cam = new THREE.OrthographicCamera(-h / 2, h / 2, h / 2, -h / 2, 0.01, 10);
  cam.position.set(head.x, cy, head.z + 2); cam.lookAt(head.x, cy, head.z);
  cam.updateMatrixWorld(true);

  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(size, size, false);
  renderer.render(scene, cam);

  const fileset = await FilesetResolver.forVisionTasks('/wasm');
  const lm = await FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: '/models/face_landmarker.task' }, runningMode: 'IMAGE', numFaces: 1,
  });
  const res = lm.detect(canvas);
  lm.close();
  if (!res.faceLandmarks.length) { renderer.dispose(); throw new Error('no face found in the render'); }
  const marks = res.faceLandmarks[0];

  // Trace a landmark back onto the mesh surface (the model is in its rest pose here).
  const ray = new THREE.Raycaster();
  const hit = (i: number) => {
    const p = marks[i];
    ray.setFromCamera(new THREE.Vector2(p.x * 2 - 1, -(p.y * 2 - 1)), cam);
    const hits = ray.intersectObject(mesh!, false);
    const v = hits.length ? hits[0].point : null;
    return v ? [+v.x.toFixed(5), +v.y.toFixed(5), +v.z.toFixed(5)] : null;
  };
  const points: Record<string, number[] | null> = {};
  for (const [name, i] of Object.entries(POINTS)) points[name] = hit(i);
  const lines: Record<string, (number[] | null)[]> = {};
  for (const [name, list] of Object.entries(LINES)) lines[name] = list.map(hit);
  const preview = canvas.toDataURL('image/jpeg', 0.8);
  renderer.dispose();
  return { head: head.toArray(), headTop: top.toArray(), points, lines, missing: Object.entries(points).filter(([, v]) => !v).map(([k]) => k), preview };
}
