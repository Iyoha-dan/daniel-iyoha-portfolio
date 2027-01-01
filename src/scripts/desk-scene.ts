// The 3D desk on /desk: a low-poly desk built from plain shapes (no downloaded models), lit
// for light and dark mode. Loaded lazily by desk.ts only when WebGL works.
//
// Coordinates: the shapes are written in "desk units" from the sketch (desk top 200 x 110,
// height up), then mapped to Three.js metres: X = (x - 100) / 10, Y = z / 10, Z = (y - 55) / 10.
// So +X runs right along the desk, +Z towards the visitor, and the desk top sits at Y = 0.
import {
  AmbientLight,
  Box3,
  BoxGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Raycaster,
  Scene,
  ShadowMaterial,
  Shape,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Object3D,
} from 'three';
import { animate } from 'motion';

const FOREST = '#13281e';
const MINT = '#6fd39c';
const INK = '#1d1d1b';

export type DeskScene = {
  // Glide to an object (or back to the whole desk with null).
  focus(id: string | null): void;
  // Lift an object and show its name tag (keyboard focus and hover use this).
  preview(id: string | null): void;
  setDark(dark: boolean): void;
  destroy(): void;
};

type Options = {
  container: HTMLElement;
  tag: HTMLElement;
  names: Record<string, string>;
  reduceMotion: boolean;
  dark: boolean;
  // false: the desk is simply there, without the objects dropping in.
  arrival?: boolean;
  // The first frame has been drawn.
  onReady?(): void;
  // null: a click on empty space or the bare desk.
  onPick(id: string | null): void;
};

// ---------- shape helpers, in desk units ----------
const S = 0.1;
type Mat = { color: string; emissive?: string; glow?: number; opacity?: number; rough?: number };

function material(m: Mat) {
  const mat = new MeshStandardMaterial({
    color: m.color,
    roughness: m.rough ?? 0.78,
    metalness: 0,
    flatShading: true,
    transparent: m.opacity != null,
    opacity: m.opacity ?? 1,
  });
  if (m.emissive) {
    mat.emissive = new Color(m.emissive);
    mat.emissiveIntensity = m.glow ?? 0.6;
    mat.userData.screen = true; // screens glow brighter in the dark
    mat.userData.baseGlow = mat.emissiveIntensity;
  }
  return mat;
}

function shadowy(mesh: Mesh, cast = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  return mesh;
}

// A box from its corner (x, y, z) and size (w along the desk, d into it, h up).
function box(g: Group, x: number, y: number, z: number, w: number, d: number, h: number, m: Mat, cast = true) {
  const mesh = new Mesh(new BoxGeometry(w * S, h * S, d * S), material(m));
  mesh.position.set((x + w / 2 - 100) * S, (z + h / 2) * S, (y + d / 2 - 55) * S);
  g.add(shadowy(mesh, cast));
  return mesh;
}

// An upright cylinder standing on (cx, cy) at height z.
function cyl(g: Group, cx: number, cy: number, z: number, r: number, h: number, m: Mat, sides = 10) {
  const mesh = new Mesh(new CylinderGeometry(r * S, r * S, h * S, sides), material(m));
  mesh.position.set((cx - 100) * S, (z + h / 2) * S, (cy - 55) * S);
  g.add(shadowy(mesh));
  return mesh;
}

// A flat panel on the face pointing at the visitor (a screen), from x0..x1 and z0..z1 at depth y.
function screen(g: Group, y: number, x0: number, x1: number, z0: number, z1: number, m: Mat) {
  const mesh = new Mesh(new PlaneGeometry((x1 - x0) * S, (z1 - z0) * S), material(m));
  mesh.position.set(((x0 + x1) / 2 - 100) * S, ((z0 + z1) / 2) * S, (y - 55) * S + 0.004);
  g.add(mesh);
  return mesh;
}

// A flat panel lying on a top face at height z.
function decal(g: Group, z: number, x0: number, x1: number, y0: number, y1: number, m: Mat) {
  const mesh = new Mesh(new PlaneGeometry((x1 - x0) * S, (y1 - y0) * S), material(m));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(((x0 + x1) / 2 - 100) * S, z * S + 0.004, ((y0 + y1) / 2 - 55) * S);
  mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}

// ---------- the objects ----------
// idle moves while the object is picked; lit follows how far it's lifted, also with reduced motion.
type Built = { group: Group; anchor: Vector3; idle?: (t: number, lift: number) => void; lit?: (lift: number) => void };

function build(id: string): Built {
  const g = new Group();
  let idle: Built['idle'];
  let lit: Built['lit'];
  let top = 0; // height of the name tag, desk units
  let cx = 0,
    cy = 0;
  switch (id) {
    case 'monitor': {
      box(g, 28, 12, 0, 28, 16, 2, { color: FOREST });
      box(g, 39, 18, 2, 6, 3, 22, { color: FOREST });
      box(g, 10, 22, 20, 64, 4, 38, { color: INK });
      screen(g, 26, 13, 71, 23, 55, { color: '#2817f7', emissive: '#2817f7', glow: 0.35 });
      screen(g, 26.05, 17, 42, 49, 52, { color: '#ffffff', emissive: '#ffffff', glow: 0.25 });
      screen(g, 26.05, 17, 55, 39, 45, { color: '#8f86ff', emissive: '#8f86ff', glow: 0.25 });
      screen(g, 26.05, 17, 30, 28, 33, { color: MINT, emissive: MINT, glow: 0.3 });
      [cx, cy, top] = [42, 24, 62];
      break;
    }
    case 'phone': {
      box(g, 84, 58, 0, 12, 8, 2, { color: '#3a3a36' });
      box(g, 85, 61, 2, 10, 2, 19, { color: INK });
      screen(g, 63, 86, 94, 4, 19, { color: '#5b2fe6', emissive: '#5b2fe6', glow: 0.4 });
      screen(g, 63.05, 87.5, 92.5, 13, 16, { color: '#ffffff', emissive: '#ffffff', glow: 0.3 });
      screen(g, 63.05, 87.5, 92.5, 6, 8, { color: MINT, emissive: MINT, glow: 0.3 });
      [cx, cy, top] = [90, 62, 25];
      break;
    }
    case 'shirt': {
      box(g, 112, 52, 0, 32, 26, 3, { color: '#f3f1ea' });
      box(g, 114, 54, 3, 28, 22, 2.4, { color: '#fbfaf6' });
      // The monogram: a pink ring stitched on the chest.
      const ring = new Mesh(new TorusGeometry(0.42, 0.11, 4, 12), material({ color: '#e8218a' }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set((128 - 100) * S, 5.5 * S, (65 - 55) * S);
      g.add(ring);
      [cx, cy, top] = [128, 65, 10];
      break;
    }
    case 'camera': {
      box(g, 150, 18, 0, 22, 12, 14, { color: '#2e5b44' });
      box(g, 152, 20, 14, 6, 5, 3, { color: INK });
      const lens = new Mesh(new CylinderGeometry(0.42, 0.46, 0.8, 12), material({ color: INK }));
      lens.rotation.x = Math.PI / 2;
      lens.position.set((161 - 100) * S, 7 * S, (34 - 55) * S);
      g.add(shadowy(lens));
      const glass = new Mesh(new CylinderGeometry(0.3, 0.3, 0.02, 12), material({ color: '#7fa8c9', emissive: '#7fa8c9', glow: 0.25, rough: 0.2 }));
      glass.rotation.x = Math.PI / 2;
      glass.position.set((161 - 100) * S, 7 * S, (38 - 55) * S + 0.02);
      g.add(glass);
      [cx, cy, top] = [161, 24, 20];
      break;
    }
    case 'tooth': {
      // The Chew molar, standing on its roots. Picked, it lights up warm from inside, like on the site.
      const enamel = (color: string) => {
        const m = material({ color, emissive: '#ff6a14', rough: 0.3 });
        m.emissiveIntensity = m.userData.baseGlow = 0;
        return m;
      };
      const [white, root] = [enamel('#fbf8f2'), enamel('#efe3d2')];
      const crown = new BoxGeometry(1.5, 1, 1.36, 4, 4, 4);
      const at = crown.attributes.position;
      for (let i = 0; i < at.count; i++) {
        const [u, v, w] = [at.getX(i) / 0.75, at.getY(i) / 0.5, at.getZ(i) / 0.68];
        // Rounded sides that narrow to the neck, and four cusps with a dip between them.
        const side = (1 - 0.22 * Math.min(u * u, w * w)) * (v < 0 ? 1 - 0.16 * v * v : 1 - 0.12 * v * v);
        const cusp = v > 0.9 ? (Math.abs(u) === 0.5 && Math.abs(w) === 0.5 ? 0.14 : u === 0 || w === 0 ? -0.06 : 0) : 0;
        at.setXYZ(i, u * 0.75 * side, v * 0.5 + cusp, w * 0.68 * side);
      }
      crown.computeVertexNormals();
      const body = new Mesh(crown, white);
      body.position.set((84 - 100) * S, 0.98, (83 - 55) * S);
      g.add(shadowy(body));
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const leg = new Mesh(new CylinderGeometry(0.34, 0.15, 0.6, 7), root);
        leg.position.set((84 - 100) * S + dx * 0.3, 0.3, (83 - 55) * S + dz * 0.26);
        leg.rotation.set(-dz * 0.1, 0, dx * 0.1);
        g.add(shadowy(leg));
      }
      lit = (lift) => {
        for (const m of [white, root]) {
          m.userData.baseGlow = lift * 0.55;
          m.emissiveIntensity = m.userData.baseGlow * (m.userData.k ?? 1);
        }
      };
      [cx, cy, top] = [84, 83, 19];
      break;
    }
    case 'car': {
      // The gold supercar. Picked, its bodywork lifts off the engine and settles again.
      const [x0, y0, wide] = [129.5, 36, 9.5];
      const slab = (into: Group, pts: number[][], y: number, w: number, m: Mat) => {
        const side = new Shape(pts.map(([px, pz]) => new Vector2((x0 + px - 100) * S, pz * S)));
        const mesh = new Mesh(new ExtrudeGeometry(side, { depth: w * S, bevelEnabled: false }), material(m));
        mesh.position.z = (y - 55) * S;
        into.add(shadowy(mesh));
      };
      box(g, x0 + 0.5, y0 + 0.5, 0.9, 21.5, wide - 1, 1, { color: INK });
      box(g, x0 + 4, y0 + 3, 1.9, 5, 4, 1.6, { color: '#9aa0a6', rough: 0.4 });
      for (const wx of [4.6, 17.6]) {
        for (const wy of [0.2, wide - 0.2]) {
          const tyre = new Mesh(new CylinderGeometry(0.2, 0.2, 0.17, 12), material({ color: INK }));
          const rim = new Mesh(new CylinderGeometry(0.12, 0.12, 0.19, 10), material({ color: '#d8ad62', rough: 0.4 }));
          for (const part of [tyre, rim]) {
            part.rotation.x = Math.PI / 2;
            part.position.set((x0 + wx - 100) * S, 0.2, (y0 + wy - 55) * S);
            g.add(shadowy(part));
          }
        }
      }
      const shell = new Group();
      g.add(shell);
      slab(shell, [[0, 2], [22.4, 1.6], [22.4, 2.6], [19.4, 4.1], [15.5, 4.5], [1, 5], [0, 4.6]], y0, wide, { color: '#c99a50', rough: 0.45 });
      slab(shell, [[3, 4.7], [15.8, 4.1], [11.4, 6.5], [7.6, 6.6]], y0 + 1.3, wide - 2.6, { color: '#24272b', rough: 0.25 });
      slab(shell, [[3, 4.9], [8, 6.5], [11.2, 6.5], [11, 6.8], [7.6, 6.85], [2.4, 5]], y0 + 1.8, wide - 3.6, { color: '#c99a50', rough: 0.45 });
      box(shell, x0 + 22.35, y0 + 0.8, 2.1, 0.15, wide - 1.6, 0.35, { color: '#ffffff', emissive: '#ffffff', glow: 0.6 });
      idle = (t, lift) => {
        shell.position.y = Math.max(0, Math.sin(t * 1.4)) * 0.28 * lift;
      };
      [cx, cy, top] = [140.5, 41, 13];
      break;
    }
    case 'bottle': {
      // The Òjò perfume: a round glass bottle with a clay ball for a cap.
      cyl(g, 168, 62, 0, 6.5, 1.2, { color: '#cfe0e2', opacity: 0.6, rough: 0.15 }, 14);
      cyl(g, 168, 62, 1.2, 5.6, 6, { color: '#c98a4b', opacity: 0.75, rough: 0.2 }, 14);
      cyl(g, 168, 62, 1.2, 7, 9.4, { color: '#dcebec', opacity: 0.34, rough: 0.1 }, 14).castShadow = false;
      cyl(g, 168, 62, 10.6, 2.4, 1.8, { color: '#7a3b22' }, 10);
      const cap = new Mesh(new IcosahedronGeometry(0.42, 1), material({ color: '#a4512f' }));
      cap.position.set((168 - 100) * S, 15.6 * S, (62 - 55) * S);
      g.add(shadowy(cap));
      [cx, cy, top] = [168, 62, 23];
      break;
    }
    case 'panel': {
      // The Tàn solar panel on its stand, tilted to the light, with the small sun of its logo.
      box(g, 52, 46, 0, 22, 3, 1.4, { color: FOREST });
      box(g, 61.5, 46.5, 1.4, 3, 2, 7, { color: FOREST });
      const face = new Group();
      box(face, 88, 48, -0.6, 24, 14, 1.2, { color: '#d9dde2' });
      box(face, 89, 49, 0.62, 22, 12, 0.2, { color: '#16243c', rough: 0.35 });
      for (const x of [94.3, 99.8, 105.3]) decal(face, 0.86, x, x + 0.4, 49, 61, { color: '#7f93b5' });
      decal(face, 0.86, 89, 111, 54.8, 55.2, { color: '#7f93b5' });
      face.position.set((63 - 100) * S, 9 * S, (48 - 55) * S);
      face.rotation.x = 0.62;
      g.add(face);
      [cx, cy, top] = [63, 48, 17];
      break;
    }
    case 'danfo': {
      // A toy danfo from Lagos in 3D, parcel on the roof rack. Picked, its engine idles.
      const shell = new Group();
      g.add(shell);
      box(shell, 98, 24, 1.8, 26, 12, 9, { color: '#ffd84a' });
      box(shell, 97.8, 23.8, 3.6, 26.4, 12.4, 1.2, { color: INK });
      box(shell, 99.5, 23.85, 6.2, 19, 12.3, 3, { color: '#24313a', rough: 0.4 });
      box(shell, 123.85, 25, 6.2, 0.4, 10, 3, { color: '#24313a', rough: 0.4 });
      box(shell, 101, 25, 10.8, 18, 10, 0.6, { color: INK });
      box(shell, 105, 27, 11.4, 8, 6, 4, { color: '#c8935a' });
      decal(shell, 15.4, 108.2, 109.8, 27, 33, { color: '#ffd84a' });
      for (const [wx, wy] of [[102.5, 24], [119.5, 24], [102.5, 36], [119.5, 36]]) {
        const wheel = new Mesh(new CylinderGeometry(0.24, 0.24, 0.16, 10), material({ color: INK }));
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set((wx - 100) * S, 0.24, (wy - 55) * S);
        g.add(shadowy(wheel));
      }
      idle = (t) => {
        shell.position.y = Math.abs(Math.sin(t * 19)) * 0.012;
      };
      [cx, cy, top] = [111, 30, 18];
      break;
    }
    case 'chart': {
      box(g, 38, 72, 0, 34, 24, 0.6, { color: '#ffffff' });
      [8, 13, 10, 16].forEach((h, i) => box(g, 44 + i * 7, 82, 0.6, 4, 4, h, { color: '#2a4bff' }));
      [cx, cy, top] = [56, 84, 20];
      break;
    }
    case 'jar': {
      // A low-poly bug inside a glass jar; it shuffles about now and then.
      const bug = new Group();
      const body = new Mesh(new IcosahedronGeometry(0.22, 0), material({ color: '#c0392b' }));
      body.scale.set(1, 0.7, 1.3);
      const head = new Mesh(new IcosahedronGeometry(0.12, 0), material({ color: INK }));
      head.position.set(0, 0, 0.27);
      bug.add(body, head);
      bug.position.set((17 - 100) * S, 0.18, (77 - 55) * S);
      g.add(bug);
      cyl(g, 17, 77, 0, 7, 18, { color: '#d7efe3', opacity: 0.38, rough: 0.15 }, 10).castShadow = false;
      cyl(g, 17, 77, 18, 7.4, 3, { color: FOREST }, 10);
      idle = (t) => {
        bug.rotation.y = Math.sin(t * 0.9) * 1.2;
        bug.position.x = (17 - 100) * S + Math.sin(t * 0.6) * 0.18;
        bug.position.z = (77 - 55) * S + Math.cos(t * 0.75) * 0.15;
      };
      [cx, cy, top] = [17, 77, 24];
      break;
    }
    case 'cv': {
      box(g, 138, 86, 0, 28, 20, 3, { color: '#c9c4b4' });
      box(g, 140, 88, 3, 24, 16, 1, { color: '#ffffff' });
      [91, 94, 97, 100].forEach((y, i) => decal(g, 4, 143, i === 0 ? 152 : 160, y, y + 1, { color: '#9a978c' }));
      [cx, cy, top] = [152, 96, 10];
      break;
    }
    case 'handheld': {
      box(g, 98, 88, 0, 20, 11, 3, { color: FOREST });
      decal(g, 3, 104, 112, 89.5, 97.5, { color: MINT, emissive: MINT, glow: 0.45 });
      decal(g, 3, 100, 102.5, 92, 94.5, { color: '#d9e4dd' });
      decal(g, 3, 114, 116, 91, 93, { color: '#d9e4dd' });
      [cx, cy, top] = [108, 94, 9];
      break;
    }
    case 'mug': {
      cyl(g, 189.5, 73.5, 0, 5.5, 13, { color: MINT }, 12);
      decal(g, 12.6, 185.5, 193.5, 69.5, 77.5, { color: '#5a3b22' });
      const handle = new Mesh(new TorusGeometry(0.3, 0.09, 4, 8, Math.PI), material({ color: MINT }));
      handle.rotation.z = -Math.PI / 2;
      handle.position.set((195 - 100) * S, 7 * S, (73.5 - 55) * S);
      g.add(shadowy(handle));
      [cx, cy, top] = [189, 74, 18];
      break;
    }
    case 'lamp': {
      cyl(g, 186, 10, 0, 6, 2, { color: FOREST }, 10);
      cyl(g, 186, 10, 2, 1, 40, { color: FOREST }, 6);
      box(g, 168, 6, 40, 20, 9, 6, { color: FOREST });
      decal(g, 39.9, 170, 186, 7, 14, { color: '#ffe9a8', emissive: '#ffe9a8', glow: 0.5 }).rotation.x = Math.PI / 2;
      [cx, cy, top] = [178, 10, 50];
      break;
    }
  }
  g.userData.id = id;
  g.traverse((o) => (o.userData.id = id));
  return { group: g, anchor: new Vector3((cx - 100) * S, top * S, (cy - 55) * S), idle, lit };
}

export const DESK_IDS = ['monitor', 'phone', 'shirt', 'camera', 'tooth', 'car', 'bottle', 'panel', 'danfo', 'chart', 'jar', 'cv', 'handheld', 'mug', 'lamp'];

export function createDesk(o: Options): DeskScene {
  const { container, tag } = o;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  // Flat low-poly shapes stay crisp at 1.5x; on phones that's far fewer pixels to draw.
  renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.5 : 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  // Shadows are redrawn only when something on the desk moves (see the loop), not every frame.
  renderer.shadowMap.autoUpdate = false;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.prepend(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.5, 200);

  // ---------- lights ----------
  const hemi = new HemisphereLight('#ffffff', '#d8d2bf', 1.5);
  const ambient = new AmbientLight('#ffffff', 0.3);
  const sun = new DirectionalLight('#fffaf0', 2.2);
  sun.position.set(-6, 16, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 12, bottom: -12, near: 1, far: 50 });
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  const lampLight = new PointLight('#ffd98a', 0, 14, 1.6);
  lampLight.position.set((178 - 100) * S, 3.7, (10 - 55) * S + 0.2);
  // No shadows from the lamp: a point light's shadow costs six extra passes.
  scene.add(hemi, ambient, sun, lampLight);

  // ---------- desk ----------
  const desk = new Group();
  [[4, 4], [190, 4], [4, 100], [190, 100]].forEach(([x, y]) => box(desk, x, y, -64, 6, 6, 58, { color: '#b9b29f' }));
  // The top blocks the sun, so things on the desk only shadow the desk, not the floor below.
  box(desk, 0, 0, -6, 200, 110, 6, { color: '#e7e1cf' });
  const floor = new Mesh(new PlaneGeometry(60, 60), new ShadowMaterial({ opacity: 0.14 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -6.4;
  floor.receiveShadow = true;
  scene.add(desk, floor);

  // ---------- objects ----------
  const items = new Map<string, Built & { lift: number; liftTo: number; drop: number }>();
  for (const id of DESK_IDS) {
    const b = build(id);
    items.set(id, { ...b, lift: 0, liftTo: 0, drop: o.reduceMotion || o.arrival === false ? 0 : 1 });
    scene.add(b.group);
  }

  // Invisible, slightly larger boxes take the clicks, so small things (the phone, the mug) are
  // easier to hit, more so on touch screens.
  const pad = matchMedia('(pointer: coarse)').matches ? 0.45 : 0.2;
  const hitMaterial = new MeshBasicMaterial();
  const hitBoxes = [...items.entries()].map(([id, it]) => {
    const b = new Box3().setFromObject(it.group).expandByScalar(pad);
    const size = b.getSize(new Vector3());
    const m = new Mesh(new BoxGeometry(size.x, size.y, size.z), hitMaterial);
    b.getCenter(m.position);
    m.userData.id = id;
    m.updateMatrixWorld();
    return m;
  });

  let dirty = true; // something changed since the last frame
  let shadowsDirty = true; // something on the desk moved
  const wake = () => (dirty = true);

  // Arrival: each object drops onto the desk with a little bounce, one after another.
  function arrive() {
    if (o.reduceMotion || o.arrival === false) return;
    DESK_IDS.forEach((id, i) => {
      const it = items.get(id)!;
      it.group.visible = false;
      setTimeout(() => {
        it.group.visible = true;
        // The spring overshoots below 0; clamping it there turns the overshoot into a bounce.
        animate(1, 0, {
          type: 'spring',
          stiffness: 260,
          damping: 14,
          mass: 0.9,
          onUpdate: (v) => {
            it.drop = Math.max(0, v);
            dirty = shadowsDirty = true;
          },
        });
      }, 150 + i * 90);
    });
    // The camera arrives from higher up and further away, and ends on the object a link asked for.
    cam.pos.copy(restTarget).add(new Vector3(0.2, 1, 0.35).normalize().multiplyScalar(restDistance * 1.25));
    const end = focused ? focusView(focused) : { pos: restPos(), target: restTarget };
    glideTo(end.pos, end.target, 1.6);
  }

  // ---------- camera ----------
  // The resting view looks down on the desk from the front right, like the sketch.
  const restDir = new Vector3(0.62, 0.62, 0.78).normalize();
  const restTarget = new Vector3(0.6, -0.4, 0.6);
  let restDistance = 33;
  const cam = { pos: new Vector3(), target: restTarget.clone() };
  const from = { pos: new Vector3(), target: new Vector3() };
  const to = { pos: new Vector3(), target: new Vector3() };
  const restPos = () => restTarget.clone().addScaledVector(restDir, restDistance);
  cam.pos.copy(restPos());
  let focused: string | null = null;
  let glide: ReturnType<typeof animate> | null = null;

  function glideTo(pos: Vector3, target: Vector3, duration = 0.9) {
    glide?.stop();
    if (o.reduceMotion) {
      cam.pos.copy(pos);
      cam.target.copy(target);
      if (lastPointer) hovered = hitAt(lastPointer.x, lastPointer.y);
      dirty = true;
      return;
    }
    from.pos.copy(cam.pos);
    from.target.copy(cam.target);
    to.pos.copy(pos);
    to.target.copy(target);
    gliding = true;
    glide = animate(0, 1, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (t) => {
        cam.pos.lerpVectors(from.pos, to.pos, t);
        cam.target.lerpVectors(from.target, to.target, t);
        dirty = true;
      },
      onComplete: () => {
        gliding = false;
        // The view moved under a still mouse: check what it points at now.
        if (lastPointer) hovered = hitAt(lastPointer.x, lastPointer.y);
        dirty = true;
      },
    });
  }

  function focusView(id: string) {
    const it = items.get(id)!;
    const target = it.anchor.clone();
    target.y = Math.max(0.4, target.y * 0.55);
    // Closer for small things, further for the monitor and lamp.
    const size = Math.max(2.2, it.anchor.y * 1.4);
    const dir = new Vector3(restDir.x * 0.75, restDir.y * 0.8, restDir.z).normalize();
    return { pos: target.clone().addScaledVector(dir, (9 + size * 2.2) * Math.max(1, 1.25 / camera.aspect)), target };
  }

  // ---------- size ----------
  let lastW = 0;
  let lastH = 0;
  let gliding = false;
  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h || (w === lastW && h === lastH)) return;
    [lastW, lastH] = [w, h];
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Narrow screens step back so the whole desk fits across.
    restDistance = 33 * Math.max(1, 1.25 / camera.aspect);
    camera.updateProjectionMatrix();
    dirty = true;
    if (focused) return;
    // At rest: move to the new resting spot (or make a glide that's under way end there).
    if (gliding) to.pos.copy(restPos());
    else cam.pos.copy(restPos());
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // ---------- pointer ----------
  const ray = new Raycaster();
  const ndc = new Vector2();
  const drift = new Vector2();
  const driftTo = new Vector2();
  let hovered: string | null = null;
  let previewed: string | null = null;

  let lastPointer: { x: number; y: number } | null = null;

  function hitAt(x: number, y: number): string | null {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const found = ray.intersectObjects(hitBoxes, false)[0];
    return (found?.object as Object3D | undefined)?.userData.id ?? null;
  }
  const hit = (e: PointerEvent) => hitAt(e.clientX, e.clientY);

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      const r = container.getBoundingClientRect();
      driftTo.set(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2);
      lastPointer = { x: e.clientX, y: e.clientY };
      hovered = hit(e);
      dirty = true;
      renderer.domElement.style.cursor = hovered ? 'pointer' : '';
    }
  };
  const onLeave = () => {
    hovered = null;
    lastPointer = null;
    dirty = true;
    driftTo.set(0, 0);
    renderer.domElement.style.cursor = '';
  };
  // A tap counts as a pick only if the finger didn't travel (so scrolling the page past the desk is safe).
  let down: { x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY });
  const onUp = (e: PointerEvent) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
    down = null;
    o.onPick(hit(e));
  };
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerleave', onLeave);
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);

  // ---------- theme ----------
  const lightsFor = (dark: boolean) =>
    dark ? { hemi: 0.35, ambient: 0.12, sun: 0.35, lamp: 26, glow: 2.2 } : { hemi: 1.5, ambient: 0.3, sun: 2.2, lamp: 0, glow: 1 };
  const screens: MeshStandardMaterial[] = [];
  scene.traverse((obj) => {
    const m = (obj as Mesh).material as MeshStandardMaterial | undefined;
    if (m?.userData?.screen) screens.push(m);
  });
  let lightAnim: ReturnType<typeof animate> | null = null;
  function setDark(dark: boolean, instant = false) {
    const goal = lightsFor(dark);
    const start = { hemi: hemi.intensity, ambient: ambient.intensity, sun: sun.intensity, lamp: lampLight.intensity, glow: screens[0]?.userData.k ?? 1 };
    const apply = (t: number) => {
      hemi.intensity = start.hemi + (goal.hemi - start.hemi) * t;
      ambient.intensity = start.ambient + (goal.ambient - start.ambient) * t;
      sun.intensity = start.sun + (goal.sun - start.sun) * t;
      lampLight.intensity = start.lamp + (goal.lamp - start.lamp) * t;
      const k = start.glow + (goal.glow - start.glow) * t;
      screens.forEach((m) => {
        m.userData.k = k;
        m.emissiveIntensity = m.userData.baseGlow * k;
      });
      dirty = true;
    };
    lightAnim?.stop();
    if (instant || o.reduceMotion) apply(1);
    else lightAnim = animate(0, 1, { duration: 0.7, ease: 'easeOut', onUpdate: apply });
  }
  setDark(o.dark, true);

  // ---------- name tag ----------
  const v = new Vector3();
  function placeTag(id: string | null) {
    if (!id) {
      tag.hidden = true;
      return;
    }
    const it = items.get(id)!;
    v.copy(it.anchor);
    v.y += 0.35 + it.lift * 0.35;
    v.project(camera);
    tag.hidden = false;
    tag.textContent = o.names[id];
    tag.style.transform = `translate(${((v.x + 1) / 2) * container.clientWidth}px, ${((1 - v.y) / 2) * container.clientHeight}px) translate(-50%, -100%)`;
  }

  // ---------- loop ----------
  // Frames are drawn only while something changes (a glide, a drop, a lift, the camera drift,
  // the light), so an idle desk costs nothing.
  let running = true;
  let drawn = false;
  let visible = true;
  let raf = 0;
  const start = performance.now();
  const up = new Vector3(0, 1, 0);
  const right = new Vector3().crossVectors(up, restDir).normalize();
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    const t = (now - start) / 1000;

    // The camera leans a little towards the mouse.
    if (!o.reduceMotion && drift.distanceTo(driftTo) > 0.002) {
      drift.lerp(driftTo, 0.06);
      dirty = true;
    }

    const active = hovered ?? previewed ?? focused;
    for (const [id, it] of items) {
      it.liftTo = id === active ? 1 : 0;
      if (Math.abs(it.liftTo - it.lift) > 0.002) {
        it.lift += (it.liftTo - it.lift) * (o.reduceMotion ? 1 : 0.18);
        it.lit?.(it.lift);
        dirty = shadowsDirty = true;
      }
      // The bug only stirs while you look at its jar.
      // They run until the object is back down, so nothing is left hanging halfway.
      if (it.idle && (id === active || it.lift > 0.002) && !o.reduceMotion) {
        it.idle(t, it.lift);
        dirty = shadowsDirty = true;
      }
    }
    if (!dirty) return;
    dirty = false;

    camera.position.copy(cam.pos).addScaledVector(right, drift.x * 0.9).addScaledVector(up, -drift.y * 0.6);
    camera.lookAt(cam.target);
    for (const it of items.values()) {
      it.group.position.y = it.lift * 0.35 + it.drop * 9;
      const glow = it.lift * 0.1;
      it.group.traverse((obj) => {
        const m = (obj as Mesh).material as MeshStandardMaterial | undefined;
        if (m && !m.userData.screen && m.emissive) {
          m.emissive.set(MINT);
          m.emissiveIntensity = glow;
        }
      });
    }
    placeTag(hovered ?? previewed ?? null);
    if (shadowsDirty) renderer.shadowMap.needsUpdate = true;
    shadowsDirty = false;
    renderer.render(scene, camera);
    if (!drawn) {
      drawn = true;
      o.onReady?.();
    }
  }

  // Compile the shaders first (off the main thread where the browser allows), then start: this
  // keeps the first frames from freezing the page on a phone.
  camera.position.copy(cam.pos);
  camera.lookAt(cam.target);
  renderer
    .compileAsync(scene, camera)
    .catch(() => {})
    .then(() => {
      if (!running) return;
      arrive();
      raf = requestAnimationFrame(frame);
    });

  // Nothing renders while the desk is scrolled off screen.
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    dirty = true;
  });
  io.observe(container);

  return {
    focus(id) {
      focused = id;
      dirty = true;
      if (id) {
        const view = focusView(id);
        glideTo(view.pos, view.target);
      } else glideTo(restPos(), restTarget);
    },
    preview(id) {
      previewed = id;
      dirty = true;
    },
    setDark,
    destroy() {
      if (!running) return;
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
