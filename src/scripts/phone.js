import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// The model is built in local coordinates with its rear panel facing +Z.
function roundedSlab(width, height, radius, depth, bevel, material) {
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
    depth, bevelEnabled: true, bevelSegments: 3, bevelSize: bevel, bevelThickness: bevel, curveSegments: 12,
  });
  geometry.translate(0, 0, -depth / 2);
  return new THREE.Mesh(geometry, material);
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

export function mountPhone() {
  const stage = document.querySelector('#model-stage');
  const poster = stage.querySelector('img');
  const finishControls = document.querySelector('#finish-controls');
  const rotation = document.querySelector('.rotation');
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const studio = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(studio, 0.04).texture;
  studio.dispose();
  generator.dispose();
  const light = new THREE.DirectionalLight(0xffdab4, 1.55);
  light.position.set(-4, 3, 4);
  scene.add(light);
  const rim = new THREE.DirectionalLight('#ffe7cd', 2.8);
  rim.position.set(3, 1, -1);
  scene.add(rim);

  const camera = new THREE.OrthographicCamera(-2, 2, 1.82, -1.82, .1, 25);
  camera.position.z = 7;
  const phone = new THREE.Group();
  scene.add(phone);
  const frame = new THREE.MeshStandardMaterial({ color: '#d4c2ac', metalness: .92, roughness: .21 });
  const satin = canvasTexture(256, 512, ctx => {
    for (let y = 0; y < 512; y++) {
      const sheen = Math.round(191 + 34 * Math.cos(y / 260) + 3 * Math.sin(y * 91.37));
      ctx.fillStyle = 'rgb(' + sheen + ',' + sheen + ',' + sheen + ')';
      ctx.fillRect(0, y, 256, 1);
    }
  });
  satin.repeat.set(1 / 1.41, 1 / 3);
  satin.offset.set(.5, .5);
  const back = new THREE.MeshStandardMaterial({ color: '#d4c2ac', map: satin, metalness: .66, roughness: .32 });
  const black = new THREE.MeshStandardMaterial({ color: '#141313', metalness: .58, roughness: .17 });
  const lens = new THREE.MeshPhysicalMaterial({ color: '#07151a', metalness: .45, roughness: .09, clearcoat: 1 });
  const add = (mesh, x, y, z) => {
    mesh.position.set(x, y, z);
    phone.add(mesh);
    return mesh;
  };
  const disc = (radius, thickness, material, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness, 48), material);
    mesh.rotation.x = Math.PI / 2;
    return add(mesh, x, y, z);
  };
  const decal = (width, height, texture, y, z) => add(new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false })), 0, y, z);

  add(roundedSlab(1.41, 3, .175, .104, .019, frame), 0, 0, 0);
  add(roundedSlab(1.395, 2.986, .167, .012, .01, back), 0, 0, .065);
  add(roundedSlab(1.397, 2.982, .169, .012, .009, black), 0, 0, -.066);
  add(roundedSlab(1.23, .382, .185, .048, .012, frame), 0, 1.10, .105);
  add(roundedSlab(1.208, .363, .174, .018, .008, black), 0, 1.10, .141);
  for (const x of [-.375, .032]) {
    disc(.151, .021, frame, x, 1.10, .157);
    disc(.143, .023, black, x, 1.10, .169);
    disc(.091, .019, lens, x, 1.10, .183);
    disc(.05, .008, black, x, 1.10, .194);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(.071, 32, 16), lens);
    glass.scale.z = .25;
    add(glass, x, 1.10, .201);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.126, .004, 6, 48), frame);
    add(ring, x, 1.10, .183);
  }
  disc(.053, .012, new THREE.MeshStandardMaterial({color:'#fff0d6',roughness:.3}), .435, 1.10, .162);
  const shutter = new THREE.MeshStandardMaterial({color:'#f47b2e',metalness:.45,roughness:.28});
  add(roundedSlab(.044, .25, .018, .06, .01, shutter), .721, .40, 0);
  add(roundedSlab(.032, .38, .014, .049, .005, frame), -.721, .56, 0);
  const port = add(roundedSlab(.185, .042, .018, .006, .002, black), 0, -1.52, 0);
  port.rotation.x = Math.PI / 2;
  for (const x of [-.46,-.40,-.34,.34,.40,.46]) {
    const hole = disc(.014, .006, black, x, -1.52, 0);
    hole.rotation.x = 0;
  }
  const logo = canvasTexture(512, 96, ctx => {
    ctx.fillStyle = '#403c37';
    ctx.font = '38px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('S  O  L  E  N', 256, 65);
  });
  decal(.82, .153, logo, -1.12, .083);
  decal(1.347, 2.926, canvasTexture(384, 816, wallpaper), 0, -.085).rotation.y = Math.PI;

  let angle = -.56;
  let frameRequest = 0;
  const draw = () => {
    phone.rotation.set(.16, angle, -.31, 'ZXY');
    renderer.render(scene, camera);
    frameRequest = 0;
  };
  const redraw = () => { if (!frameRequest) frameRequest = requestAnimationFrame(draw); };
  const resize = () => {
    const { width, height } = stage.getBoundingClientRect();
    const halfWidth = 1.82 * width / height;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    redraw();
  };
  const canvas = renderer.domElement;
  let drag;
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, angle };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    angle = drag.angle + (event.clientX - drag.x) * .013;
    redraw();
  });
  canvas.addEventListener('lostpointercapture', () => { drag = undefined; });
  rotation.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    angle += THREE.MathUtils.degToRad(Number(button.dataset.turn));
    redraw();
  });
  finishControls.addEventListener('change', event => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    frame.color.set(input.value);
    back.color.set(input.value);
    document.querySelector('#finish-name').textContent = input.dataset.name;
    stage.setAttribute('aria-label', 'Three-dimensional Solen One in ' + input.dataset.name);
    redraw();
  });
  const observer = new ResizeObserver(resize);
  canvas.addEventListener('webglcontextlost', () => {
    observer.disconnect();
    cancelAnimationFrame(frameRequest);
    canvas.remove();
    poster.hidden = false;
    finishControls.hidden = rotation.hidden = true;
    stage.setAttribute('aria-label', 'Champagne Solen One studio photograph');
    document.querySelector('.viewer-status').textContent = 'Switched to the studio photograph.';
  }, {once:true});
  resize();
  draw();
  stage.append(canvas);
  poster.hidden = true;
  finishControls.hidden = rotation.hidden = false;
  observer.observe(stage);
  const amber = new THREE.Color('#ffd3a2');
  const blue = new THREE.Color('#91b6ff');
  return (night) => {
    light.color.copy(amber).lerp(blue, night);
    light.position.x = -4 + 6 * night;
    rim.color.set(night > .5 ? '#bdceff' : '#ffe7cd');
    scene.environmentIntensity = 1.05 - night * .39;
    redraw();
  };
}
