import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const game = document.querySelector('#game');
const loading = document.querySelector('#loading-screen');
const startScreen = document.querySelector('#start-screen');
const startButton = document.querySelector('#start-button');
const hud = document.querySelector('#hud');
const crosshair = document.querySelector('#crosshair');
const scopeOverlay = document.querySelector('#scope-overlay');
const modeLabel = document.querySelector('#mode-label');
const ammoLabel = document.querySelector('#ammo');
const statusLabel = document.querySelector('#status');

let scene, camera, renderer;
let started = false;
let scoped = false;
let ammo = 5;
const keys = new Set();

function createCity() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9bb5bf);
  scene.fog = new THREE.Fog(0x9bb5bf, 70, 260);

  camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 400);
  camera.position.set(0, 4, 14);
  camera.lookAt(0, 5, -30);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  game.insertBefore(renderer.domElement, loading);

  const ambient = new THREE.HemisphereLight(0xdcecf0, 0x46515a, 2.0);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffe5c2, 2.4);
  sun.position.set(-35, 60, 25);
  sun.castShadow = true;
  scene.add(sun);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(24, 1, 22), new THREE.MeshStandardMaterial({ color: 0x59666a, roughness: 1 }));
  roof.position.set(0, 0, 12);
  roof.receiveShadow = true;
  scene.add(roof);

  const parapetMaterial = new THREE.MeshStandardMaterial({ color: 0x879394, roughness: 1 });
  for (const [x, z, sx, sz] of [[0, 1, 24, .5], [0, 23, 24, .5], [-12, 12, .5, 22], [12, 12, .5, 22]]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, 1.5, sz), parapetMaterial);
    wall.position.set(x, 1.25, z);
    scene.add(wall);
  }

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x687b72, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1;
  ground.receiveShadow = true;
  scene.add(ground);

  // A compact skyline to establish scale and a clear view from the rooftop.
  for (let i = 0; i < 34; i++) {
    const x = (Math.random() - .5) * 150;
    const z = -25 - Math.random() * 145;
    const w = 7 + Math.random() * 13;
    const h = 12 + Math.random() * 48;
    const d = 7 + Math.random() * 12;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(.52 + Math.random() * .08, .12, .27 + Math.random() * .22), roughness: .92 })
    );
    building.position.set(x, h / 2 - 1, z);
    building.castShadow = true;
    building.receiveShadow = true;
    scene.add(building);
  }

  // Distant, harmless target-like pedestrians will be added in a later gameplay pass.
}

function updateAmmo() {
  ammoLabel.textContent = `${ammo} / 5`;
}

function setScope(value) {
  scoped = value;
  camera.fov = scoped ? 24 : 70;
  camera.updateProjectionMatrix();
  scopeOverlay.style.display = scoped ? 'block' : 'none';
  crosshair.style.display = scoped ? 'none' : 'block';
  modeLabel.textContent = scoped ? 'SCOPED' : 'HIP FIRE';
}

function animate() {
  requestAnimationFrame(animate);
  if (started && camera) {
    const speed = 0.12;
    if (keys.has('KeyA')) camera.position.x -= speed;
    if (keys.has('KeyD')) camera.position.x += speed;
    if (keys.has('KeyW')) camera.position.z -= speed;
    if (keys.has('KeyS')) camera.position.z += speed;
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -9, 9);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, 4, 20);
  }
  renderer?.render(scene, camera);
}

startButton.addEventListener('click', () => {
  if (started) return;
  started = true;
  loading.style.display = 'none';
  startScreen.style.display = 'none';
  hud.style.display = 'block';
  crosshair.style.display = 'block';
  statusLabel.textContent = 'ROOFTOP READY';
});

game.addEventListener('contextmenu', event => event.preventDefault());
game.addEventListener('mousedown', event => {
  if (!started) return;
  if (event.button === 2) setScope(true);
  if (event.button === 0) {
    if (ammo > 0) {
      ammo--;
      updateAmmo();
      statusLabel.textContent = 'SHOT FIRED';
    } else {
      statusLabel.textContent = 'RELOAD';
    }
  }
});
game.addEventListener('mouseup', event => {
  if (event.button === 2 && scoped) setScope(false);
});
window.addEventListener('keydown', event => {
  keys.add(event.code);
  if (event.code === 'KeyR' && started) {
    ammo = 5;
    updateAmmo();
    statusLabel.textContent = 'RELOADED';
  }
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());
window.addEventListener('resize', () => {
  if (!camera || !renderer) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

try {
  createCity();
  loading.style.display = 'none';
  animate();
} catch (error) {
  loading.querySelector('p').textContent = 'Unable to initialize graphics. Try a browser with WebGL enabled.';
  console.error(error);
}
