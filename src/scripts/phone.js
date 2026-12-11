import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const damp = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));

// The model is built in local coordinates with its rear panel facing +Z.
export function roundedSlab(width, height, radius, depth, bevel, material) {
  const x = width / 2;
  const y = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-x + radius, -y);
  shape.lineTo(x - radius, -y);
  shape.quadraticCurveTo(x, -y, x, -y + radius);
  shape.lineTo(x, y - radius);
  shape.quadraticCurveTo(x, y, x - radius, y);
  shape.lineTo(-x + radius, y);
  shape.quadraticCurveTo(-x, y, -x, y - radius);
  shape.lineTo(-x, -y + radius);
  shape.quadraticCurveTo(-x, -y, -x + radius, -y);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelSegments: 4, bevelSize: bevel, bevelThickness: bevel, curveSegments: 16,
  });
  geometry.translate(0, 0, -depth / 2);
  return new THREE.Mesh(geometry, material);
}

export function disc(radius, thickness, material) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness, 64), material);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}

function canvasTexture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function wallpaper(ctx) {
  ctx.beginPath();
  ctx.roundRect(0, 0, 384, 816, 38);
  ctx.clip();
  ctx.fillStyle = '#7c2a0e';
  ctx.fillRect(0, 0, 384, 816);
  const bands = [['#ef9843','#7a2c0d'],['#ffbf69','#aa430f'],['#ee9041','#78200c'],['#d56329','#53140f']];
  for (const [i, colors] of bands.entries()) {
    const y = 125 + i * 160;
    const gradient = ctx.createLinearGradient(0, y, 50, y + 155);
    gradient.addColorStop(0, colors[0]);
    gradient.addColorStop(1, colors[1]);
    ctx.beginPath();
    ctx.moveTo(-20, y + 95);
    ctx.bezierCurveTo(115, y - 42, 232, y + 88, 404, y - 118);
    ctx.lineTo(404, 816);
    ctx.lineTo(-20, 816);
    ctx.fillStyle = gradient;
    ctx.fill();
  }
}

// Shared studio: tone mapping, a room environment for real reflections, a key and a rim light.
export function createStudio(canvasOptions = {}) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, ...canvasOptions });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const room = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(room, 0.04).texture;
  room.dispose();
  generator.dispose();
  const key = new THREE.DirectionalLight(0xffdab4, 1.55);
  key.position.set(-4, 3, 4);
  const rim = new THREE.DirectionalLight('#ffe7cd', 2.8);
  rim.position.set(3, 1, -1);
  scene.add(key, rim);
  return { renderer, scene, key, rim };
}

export function materials(color = '#d4c2ac') {
  const satin = canvasTexture(256, 512, ctx => {
    for (let y = 0; y < 512; y++) {
      const sheen = Math.round(191 + 34 * Math.cos(y / 260) + 3 * Math.sin(y * 91.37));
      ctx.fillStyle = 'rgb(' + sheen + ',' + sheen + ',' + sheen + ')';
      ctx.fillRect(0, y, 256, 1);
    }
  });
  satin.repeat.set(1 / 1.41, 1 / 3);
  satin.offset.set(.5, .5);
  return {
    frame: new THREE.MeshStandardMaterial({ color, metalness: .92, roughness: .21 }),
    back: new THREE.MeshStandardMaterial({ color, map: satin, metalness: .66, roughness: .32 }),
    black: new THREE.MeshStandardMaterial({ color: '#141313', metalness: .58, roughness: .17 }),
    lens: new THREE.MeshPhysicalMaterial({ color: '#07151a', metalness: .45, roughness: .06, clearcoat: 1, clearcoatRoughness: .04, iridescence: .35 }),
    shutter: new THREE.MeshStandardMaterial({ color: '#f47b2e', metalness: .45, roughness: .28 }),
    flash: new THREE.MeshStandardMaterial({ color: '#fff0d6', roughness: .3 }),
  };
}

export const lensX = [-.375, .032];

function buildHandset(m) {
  const phone = new THREE.Group();
  const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); phone.add(mesh); return mesh; };
  add(roundedSlab(1.41, 3, .175, .104, .019, m.frame), 0, 0, 0);
  add(roundedSlab(1.395, 2.986, .167, .012, .01, m.back), 0, 0, .065);
  add(roundedSlab(1.397, 2.982, .169, .012, .009, m.black), 0, 0, -.066);
  add(roundedSlab(1.23, .382, .185, .048, .012, m.frame), 0, 1.10, .105);
  add(roundedSlab(1.208, .363, .174, .018, .008, m.black), 0, 1.10, .141);
  for (const x of lensX) {
    add(disc(.151, .021, m.frame), x, 1.10, .157);
    add(disc(.143, .023, m.black), x, 1.10, .169);
    add(disc(.091, .019, m.lens), x, 1.10, .183);
    add(disc(.05, .008, m.black), x, 1.10, .194);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(.071, 48, 24), m.lens);
    glass.scale.z = .25;
    add(glass, x, 1.10, .201);
    add(new THREE.Mesh(new THREE.TorusGeometry(.126, .004, 8, 64), m.frame), x, 1.10, .183);
  }
  add(disc(.053, .012, m.flash), .435, 1.10, .162);
  phone.userData.key = add(roundedSlab(.044, .25, .018, .06, .01, m.shutter), .721, .40, 0);
  add(roundedSlab(.032, .38, .014, .049, .005, m.frame), -.721, .56, 0);
  add(roundedSlab(.185, .042, .018, .006, .002, m.black), 0, -1.52, 0).rotation.x = Math.PI / 2;
  for (const x of [-.46,-.40,-.34,.34,.40,.46]) add(disc(.014, .006, m.black), x, -1.52, 0).rotation.x = 0;
  const decal = (width, height, texture, y, z) => add(new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false })), 0, y, z);
  const logo = canvasTexture(512, 96, ctx => {
    ctx.fillStyle = '#403c37';
    ctx.font = '38px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('S  O  L  E  N', 256, 65);
  });
  decal(.82, .153, logo, -1.12, .083);
  decal(1.347, 2.926, canvasTexture(384, 816, wallpaper), 0, -.085).rotation.y = Math.PI;
  return phone;
}

// A soft contact shadow that reads as the phone hovering above the ground.
function contactShadow() {
  const texture = canvasTexture(256, 256, ctx => {
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(8,5,3,.55)');
    g.addColorStop(.55, 'rgba(8,5,3,.18)');
    g.addColorStop(1, 'rgba(8,5,3,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .7), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  mesh.position.set(0, -2.05, -.4);
  return mesh;
}

export function mountPhone() {
  const hero = document.querySelector('.light-studio');
  const stage = document.querySelector('#model-stage');
  const poster = stage.querySelector('img');
  const finishControls = document.querySelector('#finish-controls');
  const rotation = document.querySelector('.rotation');
  const { renderer, scene, key, rim } = createStudio();
  const m = materials();
  const phone = buildHandset(m);
  const shadow = contactShadow();
  scene.add(phone, shadow);
  const camera = new THREE.PerspectiveCamera(28, 1, .1, 40);
  camera.position.z = 7.4;

  // Motion state: yaw with inertia, a pointer-led tilt, a slow hover, and a turn as the hero scrolls away.
  let angle = -.56;
  let velocity = 0;
  let tiltX = 0, tiltY = 0, aimX = 0, aimY = 0;
  let scroll = 0;
  let time = 0;
  let intro = reducedMotion.matches ? 1 : 0; // 0→1 on load: the handset arrives from deep in the scene
  let last = performance.now();
  let frameRequest = 0;
  let visible = true;
  let drag;
  const still = () => reducedMotion.matches;

  const pose = () => {
    const hover = still() ? 0 : Math.sin(time * 1.05) * .045;
    const away = Math.pow(1 - intro, 3);
    phone.rotation.set(.16 + tiltX + scroll * .35 + away * .6, angle + tiltY + scroll * 2.4 - away * Math.PI * 1.6, -.31 * (1 - scroll), 'ZXY');
    phone.position.set(away * 1.2, hover + scroll * .5 + away * 2.2, scroll * -.8 - away * 9);
    shadow.scale.setScalar(1 - hover * 2 - scroll * .5);
    shadow.material.opacity = (1 - hover * 4) * (1 - scroll) * (1 - away);
  };
  const tick = now => {
    frameRequest = 0;
    const dt = Math.min((now - last) / 1000, .05);
    last = now;
    time += dt;
    intro = Math.min(1, intro + dt / 1.8);
    if (!drag) {
      angle += velocity * dt;
      velocity *= Math.exp(-3.2 * dt);
      if (Math.abs(velocity) < .002) velocity = 0;
    }
    tiltX = damp(tiltX, aimX, 4, dt);
    tiltY = damp(tiltY, aimY, 4, dt);
    pose();
    renderer.render(scene, camera);
    const settling = velocity || intro < 1 || Math.abs(tiltX - aimX) > 1e-4 || Math.abs(tiltY - aimY) > 1e-4;
    if (visible && (!still() || settling || drag)) frameRequest = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (frameRequest) return;
    last = performance.now();
    frameRequest = requestAnimationFrame(tick);
  };
  const resize = () => {
    const { width, height } = stage.getBoundingClientRect();
    camera.aspect = width / height;
    // Keep the whole handset in frame on narrow stages.
    camera.position.z = 7.4 * Math.max(1, .62 / camera.aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    wake();
  };

  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, angle, t: event.timeStamp };
    velocity = 0;
    canvas.setPointerCapture(event.pointerId);
    wake();
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const next = drag.angle + (event.clientX - drag.x) * .013;
    const dt = Math.max((event.timeStamp - drag.t) / 1000, .008);
    velocity = (next - angle) / dt;
    angle = next;
    drag.t = event.timeStamp;
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = undefined;
    velocity = THREE.MathUtils.clamp(velocity, -9, 9);
    wake();
  });
  hero.addEventListener('pointermove', event => {
    if (still() || event.pointerType !== 'mouse') return;
    const box = hero.getBoundingClientRect();
    aimY = ((event.clientX - box.left) / box.width - .5) * .3;
    aimX = ((event.clientY - box.top) / box.height - .5) * .16;
    wake();
  });
  hero.addEventListener('pointerleave', () => { aimX = aimY = 0; wake(); });
  rotation.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    // Impulse that coasts exactly 30 degrees under the 3.2/s decay.
    velocity += THREE.MathUtils.degToRad(Number(button.dataset.turn)) * 3.2;
    wake();
  });
  addEventListener('scroll', () => {
    if (still()) return;
    const box = hero.getBoundingClientRect();
    scroll = THREE.MathUtils.clamp(-box.top / box.height, 0, 1);
    wake();
  }, { passive: true });
  finishControls.addEventListener('change', event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    m.frame.color.set(input.value);
    m.back.color.set(input.value);
    document.querySelector('#finish-name').textContent = input.dataset.name;
    stage.setAttribute('aria-label', 'Three-dimensional Solen One in ' + input.dataset.name);
    velocity += Math.PI * 2 * 3.2; // one full turn to show the new finish
    if (still()) velocity = 0;
    wake();
  });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  reducedMotion.addEventListener('change', wake);
  const observer = new ResizeObserver(resize);
  canvas.addEventListener('webglcontextlost', () => {
    observer.disconnect();
    cancelAnimationFrame(frameRequest);
    visible = false;
    canvas.remove();
    poster.hidden = false;
    finishControls.hidden = rotation.hidden = true;
    stage.setAttribute('aria-label', 'Champagne Solen One studio photograph');
    document.querySelector('.viewer-status').textContent = 'Switched to the studio photograph';
  }, {once:true});
  resize();
  stage.append(canvas);
  poster.hidden = true;
  finishControls.hidden = rotation.hidden = false;
  observer.observe(stage);
  const amber = new THREE.Color('#ffd3a2');
  const blue = new THREE.Color('#91b6ff');
  return (night) => {
    key.color.copy(amber).lerp(blue, night);
    key.position.x = -4 + 6 * night;
    rim.color.set(night > .5 ? '#bdceff' : '#ffe7cd');
    scene.environmentIntensity = 1.05 - night * .39;
    wake();
  };
}

// Specs section: the handset turns edge-on as you scroll, and the shutter key half-presses, then presses through.
export function mountSpin() {
  const stage = document.querySelector('#spec-stage');
  if (!stage) return;
  const { renderer, scene, key } = createStudio();
  key.position.set(4, 2, 3);
  const phone = buildHandset(materials());
  scene.add(phone);
  const camera = new THREE.PerspectiveCamera(26, 1, .1, 40);
  let progress = 0, shown = 0, frameRequest = 0, last = performance.now();
  const keyRest = phone.userData.key.position.x;

  const pose = () => {
    const p = 1 - Math.pow(1 - shown, 3);
    phone.rotation.set(.12 - p * .1, -.35 - p * 1.25, -.08 + p * .08, 'ZXY');
    // Half-press around 55%, full press past 80%.
    const press = shown > .8 ? .022 : shown > .55 ? .011 : 0;
    phone.userData.key.position.x = keyRest - press;
    camera.position.set(.45 * p, .25 * p, 7 - p * 3);
    camera.lookAt(0, .3 * p, 0);
    renderer.render(scene, camera);
  };
  const tick = now => {
    frameRequest = 0;
    const dt = Math.min((now - last) / 1000, .05);
    last = now;
    shown += (progress - shown) * (1 - Math.exp(-6 * dt));
    if (Math.abs(progress - shown) < 1e-4) shown = progress;
    pose();
    if (shown !== progress) frameRequest = requestAnimationFrame(tick);
  };
  const read = () => {
    if (reducedMotion.matches) { progress = shown = .6; return pose(); }
    const box = stage.getBoundingClientRect();
    progress = Math.min(1, Math.max(0, (innerHeight - box.top) / (innerHeight + box.height)));
    if (!frameRequest) { last = performance.now(); frameRequest = requestAnimationFrame(tick); }
  };
  const resize = () => {
    const { width, height } = stage.getBoundingClientRect();
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    pose();
  };
  const canvas = renderer.domElement;
  canvas.addEventListener('webglcontextlost', () => { canvas.remove(); stage.classList.remove('live'); }, { once: true });
  stage.append(canvas);
  stage.classList.add('live');
  addEventListener('scroll', read, { passive: true });
  reducedMotion.addEventListener('change', read);
  new ResizeObserver(resize).observe(stage);
  resize();
  read();
}
