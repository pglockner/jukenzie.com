import * as THREE from './vendor/three/three.module.js';

// A 3D interpretation: real sphere geometry, with art-directed soft shadow decals.
// No bitmap data, sound, or images from the original project are used.
const stage = document.querySelector('#stage');
const viewer = document.querySelector('.viewer');
const pauseButton = document.querySelector('#pause');
const stateLabel = document.querySelector('#state-label');
const notice = document.querySelector('#notice');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let paused = motionPreference.matches;
let elapsed = 0;
let previousTime = null;

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.setClearColor('#bcb6be');
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
// Use a negative near plane so tall phone viewports don't clip the foreground floor grid.
const camera = new THREE.OrthographicCamera(-7.5, 7.5, 4.2, -4.2, -30, 80);
camera.position.set(0, 5.8, 19);
camera.lookAt(0, 3.2, 0);
scene.add(new THREE.HemisphereLight('#fff9f4', '#817083', 2.3));
const key = new THREE.DirectionalLight('#fff8f0', 3.0);
key.position.set(-5, 9, 8);
scene.add(key);
const fill = new THREE.DirectionalLight('#e9e6ff', 0.55);
fill.position.set(5, 3, 4);
scene.add(fill);

const wall = new THREE.Mesh(new THREE.PlaneGeometry(64, 38), new THREE.MeshBasicMaterial({ color: '#bcb7bf' }));
wall.position.set(0, 19, -2.6);
scene.add(wall);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(64, 80), new THREE.MeshBasicMaterial({ color: '#b3adb7' }));
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, -0.02, 26);
scene.add(floor);

function gridLines(points, color, opacity) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const lines = new THREE.LineSegments(geometry, material);
  scene.add(lines);
}
const wallPoints = [];
const floorPoints = [];
const minX = -28 * 0.8;
const maxX = 28 * 0.8;
const maxY = 38 * 0.8;
const minZ = -2.6;
const maxZ = minZ + 70 * 0.8;
for (let i = -28; i <= 28; i++) {
  const x = i * 0.8;
  wallPoints.push(x, 0, -2.59, x, maxY, -2.59);
  floorPoints.push(x, 0, minZ, x, 0, maxZ);
}
for (let j = 0; j <= 38; j++) {
  const y = j * 0.8;
  wallPoints.push(minX, y, -2.59, maxX, y, -2.59);
}
for (let k = 0; k <= 70; k++) {
  const z = minZ + k * 0.8;
  floorPoints.push(minX, 0, z, maxX, 0, z);
}
gridLines(wallPoints, '#86268d', 0.67);
gridLines(floorPoints, '#86268d', 0.61);

function checkerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const columns = 12;
  const rows = 8;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      ctx.fillStyle = (row + col) % 2 ? '#f2eee8' : '#d91632';
      ctx.fillRect(col * canvas.width / columns, row * canvas.height / rows, canvas.width / columns, canvas.height / rows);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return texture;
}
const tilt = new THREE.Group();
tilt.rotation.z = THREE.MathUtils.degToRad(-22);
scene.add(tilt);
const sphere = new THREE.Mesh(
  new THREE.SphereGeometry(1.42, 128, 96),
  new THREE.MeshStandardMaterial({ map: checkerTexture(), roughness: 0.72, metalness: 0 })
);
tilt.add(sphere);

// Radial alpha masks give predictable soft shadows and a nod to the original's
// fake shadow. These are not physically calculated shadow maps.
function shadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(41, 24, 48, 0.65)');
  gradient.addColorStop(0.48, 'rgba(41, 24, 48, 0.48)');
  gradient.addColorStop(0.75, 'rgba(41, 24, 48, 0.2)');
  gradient.addColorStop(1, 'rgba(41, 24, 48, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
const softMask = shadowTexture();
function makeShadow() {
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    map: softMask, transparent: true, depthWrite: false, toneMapped: false
  }));
}
const wallShadow = makeShadow();
wallShadow.scale.set(3.8, 3.8, 1);
scene.add(wallShadow);
const floorShadow = makeShadow();
floorShadow.rotation.x = -Math.PI / 2;
scene.add(floorShadow);

function pose(time) {
  const horizontalPhase = time * 0.48 + 0.18;
  const bouncePhase = (time * 0.52 + 0.28) % 1;
  // Parabolic flight, with an instantaneous velocity reversal at contact.
  const height = 1.43 + 2.1 * 4 * bouncePhase * (1 - bouncePhase);
  const x = 3.6 * Math.sin(horizontalPhase);
  tilt.position.set(x, height, 0);
  sphere.rotation.y = -2.6 * Math.sin(horizontalPhase) + 0.35;
  wallShadow.position.set(x + 0.72, height - 0.35, -2.56);
  const lift = height - 1.43;
  floorShadow.position.set(x + 0.25, 0.012, 0.15);
  floorShadow.scale.set(3.15 + lift * 0.48, 2.35 + lift * 0.33, 1);
  floorShadow.material.opacity = 0.67 - lift * 0.13;
}

function resize() {
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  const aspect = width / height;
  // Keep the entire horizontal travel visible even on a portrait screen.
  const visibleHeight = Math.max(8.1, 12.4 / aspect);
  camera.left = -visibleHeight * aspect / 2;
  camera.right = visibleHeight * aspect / 2;
  camera.top = visibleHeight / 2;
  camera.bottom = -visibleHeight / 2;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.render(scene, camera);
}

function updateControls() {
  pauseButton.textContent = paused ? 'Resume motion' : 'Pause motion';
  pauseButton.setAttribute('aria-pressed', String(paused));
  stateLabel.textContent = paused ? 'STILL FRAME' : 'LIVE RENDER';
}
pauseButton.addEventListener('click', () => {
  paused = !paused;
  updateControls();
});
document.querySelector('#reset').addEventListener('click', () => {
  elapsed = 0;
  pose(elapsed);
  renderer.render(scene, camera);
});
document.querySelector('#scanlines').addEventListener('change', event => {
  viewer.classList.toggle('scanlines', event.target.checked);
});
document.querySelector('#save').addEventListener('click', () => {
  // Render immediately before capture; no persistent drawing buffer required.
  renderer.render(scene, camera);
  renderer.domElement.toBlob(blob => {
    if (!blob) { notice.textContent = 'Image export failed. Please try again.'; return; }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'amiga-boing-threejs.png';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    notice.textContent = 'Scene image saved. Page labels and the CSS scanline overlay are not included.';
  }, 'image/png');
});
motionPreference.addEventListener('change', event => {
  if (event.matches) { paused = true; updateControls(); }
});
document.addEventListener('visibilitychange', () => { previousTime = null; });
renderer.domElement.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  paused = true;
  updateControls();
  notice.textContent = 'Graphics context lost. Reload the page to restart the preview.';
});

pose(0);
document.querySelectorAll('button, input').forEach(control => control.disabled = false);
updateControls();
new ResizeObserver(resize).observe(stage);
resize();
renderer.setAnimationLoop(timestamp => {
  const delta = previousTime === null ? 0 : Math.min((timestamp - previousTime) / 1000, 0.05);
  previousTime = timestamp;
  if (!paused && !document.hidden) {
    elapsed += delta;
    pose(elapsed);
  }
  renderer.render(scene, camera);
});
