import * as THREE from 'three';
import { createStudio, materials, roundedSlab, disc, lensX, reducedMotion } from './phone.js';

const ease = t => 1 - Math.pow(1 - t, 3);
const clamp01 = t => Math.min(1, Math.max(0, t));

// Camera bar taken apart: each layer slides back along Z as the section scrolls.
export function mountExploded() {
  const section = document.querySelector('.teardown');
  const stage = document.querySelector('#teardown-stage');
  const labels = [...section.querySelectorAll('[data-part]')];
  const { renderer, scene, key } = createStudio();
  key.position.set(-3, 4, 5);
  const m = materials();
  const sensorSilicon = new THREE.MeshPhysicalMaterial({ color: '#191b22', metalness: .85, roughness: .22, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 620] });
  const ceramic = new THREE.MeshStandardMaterial({ color: '#c9a35a', metalness: .8, roughness: .35 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#1d2326', metalness: 0, roughness: .04, transmission: .82, thickness: .04, ior: 1.52, clearcoat: 1, transparent: true, opacity: .9 });

  const bar = new THREE.Group();
  scene.add(bar);
  const layers = [];
  const layer = (...meshes) => { const g = new THREE.Group(); g.add(...meshes); bar.add(g); layers.push(g); return g; };
  const at = (mesh, x, y = 0, z = 0) => { mesh.position.set(x, y, z); return mesh; };

  // Back to front: sensors, lens elements, mount, titanium bar, cover glass, front rings.
  const sensors = layer(
    at(roundedSlab(.34, .3, .02, .02, .004, ceramic), lensX[0]), at(roundedSlab(.24, .2, .015, .012, .003, sensorSilicon), lensX[0], 0, .016),
    at(roundedSlab(.24, .22, .02, .02, .004, ceramic), lensX[1]), at(roundedSlab(.16, .13, .012, .012, .003, sensorSilicon), lensX[1], 0, .016),
  );
  const elements = [];
  for (let i = 0; i < 3; i++) {
    const r = .1 - i * .012;
    const make = x => at(disc(r, .016, glass), x);
    elements.push(layer(make(lensX[0]), make(lensX[1])));
  }
  layer(at(roundedSlab(1.208, .363, .174, .018, .008, m.black), 0));
  layer(at(roundedSlab(1.23, .382, .185, .048, .012, m.frame), 0));
  const cover = layer(at(roundedSlab(1.2, .355, .17, .006, .004, glass), 0));
  layer(...lensX.flatMap(x => [at(disc(.151, .021, m.frame), x), at(disc(.143, .023, m.black), x, 0, .008), at(disc(.091, .019, m.lens), x, 0, .02)]), at(disc(.053, .012, m.flash), .435));
  const resting = layers.map((g, i) => i * .012);

  // Each label follows one part on screen.
  const anchors = { cover: [cover, -.45, -.12], main: [elements[2], lensX[0], .1], sensor: [sensors, lensX[0], -.15], tele: [elements[0], lensX[1], .1], 'tele-sensor': [sensors, lensX[1], -.11] };
  const point = new THREE.Vector3();
  // Leader lines run from each part to its label in a fixed column, so labels never collide.
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'teardown-lines');
  svg.setAttribute('aria-hidden', 'true');
  const leaders = labels.map(() => {
    const line = document.createElementNS(svg.namespaceURI, 'line');
    const dot = document.createElementNS(svg.namespaceURI, 'circle');
    dot.setAttribute('r', 4);
    svg.append(line, dot);
    return [line, dot];
  });
  let size = { width: 1, height: 1 };
  let ends = [];

  const camera = new THREE.PerspectiveCamera(30, 1, .1, 40);
  camera.position.set(0, 0, 3.4);
  let progress = 0;
  let shown = 0;
  let frameRequest = 0;
  let last = performance.now();

  const pose = () => {
    const p = ease(shown);
    bar.rotation.set(.18 + p * .3, -.25 - p * .5, 0);
    layers.forEach((g, i) => { g.position.z = resting[i] + p * (i - layers.length / 2) * .26; });
    renderer.render(scene, camera);
    labels.forEach((label, i) => {
      const [group, x, y] = anchors[label.dataset.part];
      point.set(x, y, 0).applyMatrix4(group.matrixWorld).project(camera);
      const opacity = String(clamp01((shown - Number(label.dataset.from)) * 5));
      const [line, dot] = leaders[i];
      const ax = (point.x + 1) / 2 * size.width, ay = (1 - point.y) / 2 * size.height;
      line.setAttribute('x1', ax); line.setAttribute('y1', ay);
      line.setAttribute('x2', ends[i].x); line.setAttribute('y2', ends[i].y);
      dot.setAttribute('cx', ax); dot.setAttribute('cy', ay);
      label.style.opacity = line.style.opacity = dot.style.opacity = opacity;
    });
  };
  const tick = now => {
    frameRequest = 0;
    const dt = Math.min((now - last) / 1000, .05);
    last = now;
    shown += (progress - shown) * (1 - Math.exp(-7 * dt));
    if (Math.abs(progress - shown) < 1e-4) shown = progress;
    pose();
    if (shown !== progress) frameRequest = requestAnimationFrame(tick);
  };
  const wake = () => { if (!frameRequest) { last = performance.now(); frameRequest = requestAnimationFrame(tick); } };
  const read = () => {
    if (reducedMotion.matches) { progress = shown = .85; return pose(); }
    const box = section.getBoundingClientRect();
    progress = clamp01(-box.top / Math.max(1, box.height - innerHeight));
    wake();
  };
  const resize = () => {
    const box = stage.getBoundingClientRect();
    const { width, height } = box;
    size = box;
    camera.aspect = width / height;
    const wide = camera.aspect > 1.3;
    camera.position.z = 3.9 * Math.max(1, (wide ? 1.3 : .8) / camera.aspect);
    // Leave room for the label column on the right, or the label grid below on narrow screens.
    camera.setViewOffset(width, height, wide ? width * .14 : 0, wide ? 0 : height * .14, width, height);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    ends = labels.map(label => {
      const r = label.getBoundingClientRect();
      return { x: r.left - box.left - 8, y: r.top - box.top + r.height / 2 };
    });
    pose();
  };
  addEventListener('scroll', read, { passive: true });
  reducedMotion.addEventListener('change', read);
  const canvas = renderer.domElement;
  canvas.addEventListener('webglcontextlost', () => section.classList.remove('live'), { once: true });
  stage.append(canvas, svg);
  section.classList.add('live');
  new ResizeObserver(resize).observe(stage);
  resize();
  read();
}
