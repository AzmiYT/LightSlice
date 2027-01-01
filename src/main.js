import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const game = document.querySelector('#game');
const loading = document.querySelector('#loading-screen');
const startScreen = document.querySelector('#start-screen');
const startButton = document.querySelector('#start-button');
const difficultySelect = document.querySelector('#difficulty-select');
const mapSelect = document.querySelector('#map-select');
const positionSelect = document.querySelector('#position-select');
let selectedPosition='short',positionRig=null,helicopterRotor=null;
const graphicsSelect = document.querySelector('#graphics-select');
const modeSelect = document.querySelector('#mode-select');
const modeDescription = document.querySelector('#mode-description');
const menuProfile = document.querySelector('#menu-profile');
const dailyCard = document.querySelector('#daily-card');
const hud = document.querySelector('#hud');
const crosshair = document.querySelector('#crosshair');
const scopeOverlay = document.querySelector('#scope-overlay');
const modeLabel = document.querySelector('#mode-label');
const ammoLabel = document.querySelector('#ammo');
const statusLabel = document.querySelector('#status');
const sessionTimeLabel = document.querySelector('#session-time');
const statsLabel = document.querySelector('#stats');
const endSessionButton = document.querySelector('#end-session-button');
const resultsScreen = document.querySelector('#results-screen');

let scene, camera, renderer;
let started = false;
const QUALITY_PRESETS = { low: { pixelRatio: .8, rain: 90, buildings: 12, puddles: 8, spray: 8, targets: 10 }, medium: { pixelRatio: 1.15, rain: 220, buildings: 20, puddles: 16, spray: 16, targets: 14 }, high: { pixelRatio: 1.5, rain: 420, buildings: 28, puddles: 24, spray: 24, targets: 18 } };
let qualityLevel = 'medium';
let qualitySettings = QUALITY_PRESETS.medium;
const SAVE_KEY = 'lightslice-profile-v1';
let profile = { credits: 0, xp: 0, level: 1, bestScore: 0, contractsCompleted: 0, records: {}, dailyClaimed: '' };
try { const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (saved && typeof saved === 'object') profile = { ...profile, ...saved }; } catch (error) { /* Local persistence is optional. */ }
profile.records = profile.records && typeof profile.records === 'object' ? profile.records : {};
profile.dailyClaimed = typeof profile.dailyClaimed === 'string' ? profile.dailyClaimed : '';
let contract = { goal: 3, progress: 0, reward: 250, remaining: 90, duration: 90 };
let combo = 0, comboTimer = 0, sessionCredits = 0, sessionContracts = 0, systemsHudClock = 0;
let selectedMode = 'contracts', modeTimeRemaining = 0, modeHits = 0, modeHeadshots = 0, dailyCompleted = false;
const MODE_CONFIG = { contracts: { label: 'CONTRACT RUN', duration: 0 }, timeattack: { label: 'TIME ATTACK', duration: 120 }, precision: { label: 'PRECISION TRIAL', duration: 90 }, daily: { label: 'DAILY OPS', duration: 120 } };
const dailyKey = (() => { const d = new Date(); return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-'); })();
const dailyGoal = 10 + (Number(dailyKey.slice(-2)) % 6);
let scoped = false;
const WEAPONS = { sniper:{name:'M700 SNIPER',magazine:15,reload:2.15,delay:650,damage:250,pellets:1,spread:.0002,zoom:18,recoil:.16,range:260,automatic:false}, rifle:{name:'AR-15',magazine:30,reload:1.75,delay:115,damage:85,pellets:1,spread:.0045,zoom:34,recoil:.075,range:190,automatic:true}, pistol:{name:'9MM PISTOL',magazine:17,reload:1.35,delay:240,damage:100,pellets:1,spread:.006,zoom:48,recoil:.09,range:115,automatic:false}, shotgun:{name:'PUMP SHOTGUN',magazine:8,reload:2.4,delay:850,damage:70,pellets:8,spread:.035,zoom:52,recoil:.22,range:75,automatic:false} };
const weaponOrder=['sniper','rifle','pistol','shotgun'];
const AMMO_TYPES={standard:{spread:1,damage:1,label:'STANDARD'},precision:{spread:.58,damage:1.2,label:'PRECISION'},heavy:{spread:1.18,damage:1.35,label:'HEAVY'}};
const ammoOrder=['standard','precision','heavy'];
let activeAmmo='standard';
const weaponAmmo={sniper:15,rifle:30,pistol:17,shotgun:8};
let activeWeapon='sniper', ammo=15, isFiring=false, weaponSway=0, windStrength=(Math.random()-.5)*2, scopeZoom=18;
let score = 0;
let shotsFired = 0;
let targetsHit = 0;
let sessionStartedAt = 0;
let pausedAt = 0;
let pausedDuration = 0;
let lastTimerDisplay = '';
let selectedDifficulty = 'standard';
let yaw = 0;
let pitch = -0.12;
let reloadTimer = 0;
let lastShotAt = 0;
let rifle, muzzleFlash, boltHandle, boltCycle = 0, recoil = 0;
let audioContext;
let rainAudioStarted = false;
let breathRemaining = 3.2;
let rainAudioGain, windAudioGain, windGustClock = 0, lastWindAudioUpdate = 0;
const keys = new Set();
const targets = [];
const vehicles = [];
const shellCasings = [];
const hitEffects = [];
const hitParticleGeometry = new THREE.SphereGeometry(.03, 5, 5);
const hitParticleMaterials = {
  normal: new THREE.MeshBasicMaterial({ color: 0xd9e4df, transparent: true, opacity: .9, depthWrite: false }),
  head: new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: .9, depthWrite: false })
};
const casingGeometry = new THREE.CylinderGeometry(.035, .035, .14, 8);
const casingMaterial = new THREE.MeshStandardMaterial({ color: 0xc49a45, metalness: .78, roughness: .28 });
let rainGeometry, rainPositions, rainVelocities, rainStreaks;
let lightningLight, nextLightningAt = 0, lightningStartedAt = 0, pendingThunderAt = 0;
const raycaster = new THREE.Raycaster();
const clock = new THREE.Clock();
const finalScore = document.querySelector('#final-score');
const finalAccuracy = document.querySelector('#final-accuracy');
const finalHits = document.querySelector('#final-hits');
const finalShots = document.querySelector('#final-shots');
const finalTime = document.querySelector('#final-time');
const replayButton = document.querySelector('#replay-button');
const scoreLabel = document.createElement('span');
scoreLabel.id = 'score';
scoreLabel.textContent = 'SCORE 000';
document.querySelector('.hud-top').append(scoreLabel);

const palette = [0xc77d58, 0x5f8794, 0x8d9b72, 0x8b789d, 0xc2a45e];

function createMaterial(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.88 });
}

function createCity(mapId = 'rainy-city') {
  const mapPresets = {
    'rainy-city': { sky: 0x849ba4, fog: 0x849ba4, ground: 0x687b72, road: 0x29363b, buildingHue: .54, buildingSat: .12, buildingLight: .34, fogNear: 82, fogFar: 235 },
    'industrial-zone': { sky: 0x9a8978, fog: 0x9a8978, ground: 0x625f58, road: 0x292c2d, buildingHue: .08, buildingSat: .16, buildingLight: .29, fogNear: 65, fogFar: 205 },
    'coastal-district': { sky: 0x83b3c2, fog: 0x83b3c2, ground: 0x78918a, road: 0x344247, buildingHue: .49, buildingSat: .2, buildingLight: .43, fogNear: 95, fogFar: 270 }
  };
  const map = mapPresets[mapId] || mapPresets['rainy-city'];
  scene = new THREE.Scene();
  scene.background = new THREE.Color(map.sky);
  scene.fog = new THREE.Fog(map.fog, map.fogNear, map.fogFar);

  camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 400);
  camera.position.set(0, 4, 14);
  updateCameraRotation();
  scene.add(camera);

  renderer = new THREE.WebGLRenderer({ antialias: qualityLevel === 'high', powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, qualitySettings.pixelRatio));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = qualityLevel === 'high';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  game.insertBefore(renderer.domElement, loading);

  scene.add(new THREE.HemisphereLight(mapId === 'industrial-zone' ? 0xd8bda2 : 0xc7d9df, 0x3d4a50, 1.45));
  const sun = new THREE.DirectionalLight(mapId === 'coastal-district' ? 0xffe2bb : 0xd2d9d5, 1.9);
  sun.position.set(-35, 60, 25);
  sun.castShadow = qualityLevel === 'high';
  sun.shadow.mapSize.set(512, 512);
  scene.add(sun);

  lightningLight = new THREE.DirectionalLight(0xdceeff, 0);
  lightningLight.position.set(18, 45, -55);
  scene.add(lightningLight);
  nextLightningAt = performance.now() + 6500 + Math.random() * 9000;

  // A real low-rise building supports the rooftop, with the playable deck clearly above street level.
  const shortBuilding = new THREE.Mesh(new THREE.BoxGeometry(24, 12, 22), createMaterial(0x59666a));
  shortBuilding.position.set(0, 5, 12);
  scene.add(shortBuilding);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(24, 1, 22), createMaterial(0x59666a));
  roof.position.set(0, 11.5, 12);
  roof.receiveShadow = true;
  scene.add(roof);

  const parapetMaterial = createMaterial(0x879394);
  // Keep the rear and side parapets, but use a low front safety wall so it
  // does not block the view down to the street from the shooting position.
  for (const [x, z, sx, sz, wallHeight] of [[0, 23, 24, .5, 1.5], [-12, 12, .5, 22, 1.5], [12, 12, .5, 22, 1.5], [0, 1, 24, .5, .55]]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, wallHeight, sz), parapetMaterial);
    wall.position.set(x, 12 + wallHeight / 2, z);
    scene.add(wall);
  }

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), createMaterial(map.ground));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1;
  ground.receiveShadow = true;
  scene.add(ground);

  // Main street and sidewalks give the rooftop a readable view of the targets.
  const wetRoadMaterial = new THREE.MeshStandardMaterial({
    color: map.road, roughness: .24, metalness: .16
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(18, 150), wetRoadMaterial);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.97, -65);
  road.receiveShadow = true;
  scene.add(road);
  createPuddles();
  for (const x of [-11, 11]) {
    const pavementMaterial = new THREE.MeshStandardMaterial({ color: 0x777f7b, roughness: .42, metalness: .08 });
    const pavement = new THREE.Mesh(new THREE.PlaneGeometry(4, 150), pavementMaterial);
    pavement.rotation.x = -Math.PI / 2;
    pavement.position.set(x, -0.94, -65);
    scene.add(pavement);
  }
  for (let z = -8; z > -135; z -= 12) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(.22, 5), createMaterial(0xd5c9a0));
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, -0.92, z);
    scene.add(dash);
  }

  createStreetDetails();
  createMapLandmarks(mapId);
  createDistrictLayout(mapId);
  createCityGrid(mapId);
  createStreetFurniture(mapId);
  createWorldProps(mapId);
  createTraffic();
  createRain();
  createDistrictAtmosphere(mapId);

  const windowGeometry = new THREE.BoxGeometry(.85, 1.25, .045);
  const windowMaterial = new THREE.MeshStandardMaterial({ color: 0x263b43, emissive: 0x6e827e, emissiveIntensity: .12, roughness: .38, metalness: .22 });
  const reservedAvenues=[-48,-24,0,24,48],reservedCrossings=[-20,-56,-92,-128];
  const buildingPlots=[-36,36];
  for (let i = 0; i < qualitySettings.buildings; i++) {
    // Pick a block interior, not an arbitrary world coordinate. Keep the full
    // building footprint away from every road and intersection.
    const plotX=buildingPlots[Math.floor(Math.random()*buildingPlots.length)];
    const plotZ=-38-Math.floor(Math.random()*4)*36;
    const x=plotX+(Math.random()-.5)*2.2;
    const z=plotZ+(Math.random()-.5)*3.5;
    const w=7+Math.random()*3.5;
    const h=12+Math.random()*38;
    const d=9+Math.random()*5;
    const onAvenue=reservedAvenues.some(roadX=>Math.abs(x-roadX)<(w/2+5.8));
    const onCrossing=reservedCrossings.some(roadZ=>Math.abs(z-roadZ)<(d/2+5.8));
    if(onAvenue||onCrossing)continue;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      createMaterial(new THREE.Color().setHSL(map.buildingHue + (Math.random() - .5) * .08, map.buildingSat, map.buildingLight + Math.random() * .16))
    );
    building.position.set(x, h / 2 - 1, z);
    building.castShadow = false;
    building.receiveShadow = false;
    scene.add(building);

    // Instanced facade panels reduce separate draw calls.
    const columns = Math.max(1, Math.min(4, Math.floor(w / 4)));
    const rows = Math.max(1, Math.min(6, Math.floor(h / 6)));
    const windowPanels = new THREE.InstancedMesh(windowGeometry, windowMaterial, columns * rows);
    let windowIndex = 0;
    const transform = new THREE.Object3D();
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const xOffset = (col - (columns - 1) / 2) * (w / (columns + .5));
        transform.position.set(x + xOffset, -1 + 3.1 + row * 4.2, z + d / 2 + .025);
        transform.updateMatrix();
        windowPanels.setMatrixAt(windowIndex++, transform.matrix);
      }
    }
    windowPanels.instanceMatrix.needsUpdate = true;
    scene.add(windowPanels);
  }

  createTargets();
  createRifle();
  createShootingPosition(selectedPosition);
}



function rebuildSelectedMap(mapId) {
  // Recreate the world when the location changes. The old implementation only
  // refreshed menu records, leaving the original district rendered underneath.
  if (renderer) {
    if (renderer.domElement?.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    renderer.dispose();
    renderer = null;
  }
  if (scene) {
    scene.traverse(object => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) material.dispose();
      }
    });
  }
  targets.length = 0;
  vehicles.length = 0;
  shellCasings.length = 0;
  hitEffects.length = 0;
  positionRig = null;
  helicopterRotor = null;
  rifle = null;
  muzzleFlash = null;
  boltHandle = null;
  scoped = false;
  scopeOverlay.style.display = 'none';
  crosshair.style.display = 'none';
  createCity(mapId);
  if (graphicsSelect) {
    qualityLevel = graphicsSelect.value;
    qualitySettings = QUALITY_PRESETS[qualityLevel] || QUALITY_PRESETS.medium;
  }
  loading.style.display = 'none';
}


function createStreetFurniture(mapId) {
  const metal = new THREE.MeshStandardMaterial({ color: mapId === 'industrial-zone' ? 0x6b716e : 0x46565a, metalness: .55, roughness: .48 });
  const warm = new THREE.MeshStandardMaterial({ color: 0xffd79a, emissive: 0xffb85a, emissiveIntensity: .8 });
  const red = new THREE.MeshStandardMaterial({ color: 0xb7473e, emissive: 0x5b1712, emissiveIntensity: .35 });
  const amber = new THREE.MeshBasicMaterial({ color: 0xe5ad45 });
  const concrete = new THREE.MeshStandardMaterial({ color: 0x777d79, roughness: .9 });
  const green = new THREE.MeshStandardMaterial({ color: mapId === 'coastal-district' ? 0x477d65 : 0x536b55, roughness: .95 });
  for (const side of [-1, 1]) {
    for (let z = -24; z > -145; z -= 28) {
      const x = side * 10.2;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,5.2,8),metal);
      pole.position.set(x,1.6,z);scene.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(.9,.09,.09),metal);
      arm.position.set(x-side*.38,4.12,z);scene.add(arm);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(.42,.13,.34),warm);
      lamp.position.set(x-side*.75,4.05,z);scene.add(lamp);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,2.5,7),createMaterial(0x69513b));
      trunk.position.set(side*10.4,.25,z-7);scene.add(trunk);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.15,8,7),green);
      crown.scale.set(1.05,1.25,.95);crown.position.set(side*10.4,2,z-7);scene.add(crown);
    }
  }
  for (const z of [-20,-56,-92,-128]) {
    for (const x of [-7.3,7.3]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,4.1,8),metal);
      post.position.set(x,1.05,z-5.2);scene.add(post);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(.38,1.05,.32),metal);
      housing.position.set(x,3.1,z-5.2);scene.add(housing);
      for (let i=0;i<3;i++) {
        const lens = new THREE.Mesh(new THREE.SphereGeometry(.105,8,8),i===0?red:i===1?amber:warm);
        lens.position.set(x,3.42-i*.32,z-5.02);scene.add(lens);
      }
    }
  }
}

function createCityGrid(mapId){
 const asphalt=new THREE.MeshStandardMaterial({color:mapId==='coastal-district'?0x303d40:0x252d31,roughness:.82}),paint=createMaterial(0xd1c7a6);
 const avenueXs=[-48,-24,0,24,48],crossingZs=[-20,-56,-92,-128];
 // Wide, continuous streets are reserved first; all buildings sit inside the blocks between them.
 for(const x of avenueXs){const road=new THREE.Mesh(new THREE.PlaneGeometry(x===0?20:12,190),asphalt);road.rotation.x=-Math.PI/2;road.position.set(x,-.965,-72);scene.add(road);for(let z=-155;z<-4;z+=14){const dash=new THREE.Mesh(new THREE.PlaneGeometry(.16,5),paint);dash.rotation.x=-Math.PI/2;dash.position.set(x,-.94,z);scene.add(dash);}}
 for(const z of crossingZs){const road=new THREE.Mesh(new THREE.PlaneGeometry(112,10),asphalt);road.rotation.x=-Math.PI/2;road.position.set(0,-.958,z);scene.add(road);for(let x=-52;x<53;x+=5){const dash=new THREE.Mesh(new THREE.PlaneGeometry(3,.18),paint);dash.rotation.x=-Math.PI/2;dash.position.set(x,-.936,z);scene.add(dash);}for(let x=-5.5;x<=5.5;x+=1.5){const stripe=new THREE.Mesh(new THREE.PlaneGeometry(.85,4),paint);stripe.rotation.x=-Math.PI/2;stripe.position.set(x,-.92,z-5.7);scene.add(stripe);}}
 const palettes={'rainy-city':[0x53646a,0x6c7779,0x8a9290],'industrial-zone':[0x53595a,0x665b4c,0x777268],'coastal-district':[0x9b9b85,0x718a89,0x8d7660]},colors=palettes[mapId]||palettes['rainy-city'];
 const blockXs=[-36,36],blockZs=[-38,-74,-110,-146];
 for(let bx=0;bx<blockXs.length;bx++)for(let bz=0;bz<blockZs.length;bz++){
   const x=blockXs[bx],z=blockZs[bz],w=10.5+(bz%2)*1.2,h=14+(bz%3)*8,d=16;
   const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),createMaterial(colors[(bz+bx)%3]));b.position.set(x,h/2-1,z);scene.add(b);
   const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.2,.35,d+.2),createMaterial(0x3b4548));roof.position.set(x,h-.8,z);scene.add(roof);
 }
}
function createShootingPosition(kind) {
  if (positionRig) {
    scene.remove(positionRig);
    positionRig.traverse(object => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) (Array.isArray(object.material) ? object.material : [object.material]).forEach(material => material.dispose());
    });
    positionRig = null;
  }
  helicopterRotor = null;
  camera.position.set(0,13.1,2.1);pitch=-.68;yaw=0;
  if(kind==='high'){
    positionRig=new THREE.Group();
    const tower=new THREE.Mesh(new THREE.BoxGeometry(22,30,22),createMaterial(0x59666b));tower.position.set(0,14,-34);positionRig.add(tower);
    const deck=new THREE.Mesh(new THREE.BoxGeometry(27,.8,27),createMaterial(0x879394));deck.position.set(0,29.4,-34);positionRig.add(deck);
    const railMat=createMaterial(0x9ba8a7);
    for(const [x,z,w,d] of [[0,-47,27,.35],[0,-21,27,.35],[-13.3,-34,.35,26],[13.3,-34,.35,26]]){const rail=new THREE.Mesh(new THREE.BoxGeometry(w,1.15,d),railMat);rail.position.set(x,30.35,z);positionRig.add(rail);}
    scene.add(positionRig);camera.position.set(0,31.2,-18.5);pitch=-.62;
  }else if(kind==='helicopter'){
    positionRig=new THREE.Group();
    const fuselage=new THREE.Mesh(new THREE.BoxGeometry(2.5,1.35,4.8),new THREE.MeshStandardMaterial({color:0x263b3b,metalness:.45,roughness:.42}));positionRig.add(fuselage);
    const nose=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),new THREE.MeshStandardMaterial({color:0x527078,metalness:.35,roughness:.24,transparent:true,opacity:.72}));nose.scale.set(1.05,.72,.85);nose.position.set(0,.05,-2.05);positionRig.add(nose);
    const tail=new THREE.Mesh(new THREE.BoxGeometry(.24,.25,4.6),createMaterial(0x4b5558));tail.position.set(0,.2,4.15);positionRig.add(tail);
    const fin=new THREE.Mesh(new THREE.BoxGeometry(.2,1.2,.8),createMaterial(0x35474b));fin.position.set(0,.65,6.05);positionRig.add(fin);
    const rotor=new THREE.Group(),bladeMat=createMaterial(0x111719);
    for(let i=0;i<2;i++){const blade=new THREE.Mesh(new THREE.BoxGeometry(.2,.06,8.5),bladeMat);blade.rotation.y=i*Math.PI/2;rotor.add(blade);}
    rotor.position.y=1.05;positionRig.add(rotor);helicopterRotor=rotor;
    const tailRotor=new THREE.Group(),ta=new THREE.Mesh(new THREE.BoxGeometry(.12,.06,1.8),bladeMat),tb=ta.clone();tb.rotation.z=Math.PI/2;tailRotor.add(ta,tb);tailRotor.position.set(.2,.55,6.25);positionRig.add(tailRotor);positionRig.userData.tailRotor=tailRotor;
    positionRig.position.set(0,20,-4);scene.add(positionRig);camera.position.set(0,20.2,-6.9);pitch=-.58;
  }else if(kind==='car'){
    positionRig=new THREE.Group();
    const paint=new THREE.MeshStandardMaterial({color:0x344c59,metalness:.55,roughness:.32}),glass=new THREE.MeshStandardMaterial({color:0x6f9299,metalness:.25,roughness:.18,transparent:true,opacity:.24,side:THREE.DoubleSide}),dark=createMaterial(0x171d20);
    const chassis=new THREE.Mesh(new THREE.BoxGeometry(2.5,.55,5.1),paint);chassis.position.y=.62;positionRig.add(chassis);
    const hood=new THREE.Mesh(new THREE.BoxGeometry(2.45,.35,1.45),paint);hood.position.set(0,1.03,-1.65);positionRig.add(hood);
    const roof=new THREE.Mesh(new THREE.BoxGeometry(2.05,.18,2.15),paint);roof.position.set(0,1.95,.25);positionRig.add(roof);
    for(const x of [-.98,.98])for(const z of [-.75,1.25]){const pillar=new THREE.Mesh(new THREE.BoxGeometry(.13,1.05,.13),paint);pillar.position.set(x,1.48,z);positionRig.add(pillar);}
    const windshield=new THREE.Mesh(new THREE.PlaneGeometry(1.85,.85),glass);windshield.position.set(0,1.48,-.88);windshield.rotation.x=-.16;positionRig.add(windshield);
    const rearGlass=new THREE.Mesh(new THREE.PlaneGeometry(1.8,.75),glass);rearGlass.position.set(0,1.48,1.25);rearGlass.rotation.x=Math.PI+.16;positionRig.add(rearGlass);
    for(const x of [-1.28,1.28])for(const z of [-1.65,1.65]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.24,14),dark);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.48,z);positionRig.add(wheel);}
    positionRig.position.set(0,-1,-12);scene.add(positionRig);camera.position.set(0,2.05,-14.85);pitch=-.38;
  }
  camera.rotation.order='YXZ';updateCameraRotation();
}
function createMapLandmarks(mapId) {
  const addBox = (x, y, z, w, h, d, color, materialOptions = {}) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness: .72, ...materialOptions });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  const addCylinder = (x, y, z, radius, height, color, radialSegments = 12) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, radialSegments), createMaterial(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    scene.add(mesh);
    return mesh;
  };

  if (mapId === 'industrial-zone') {
    const metal = new THREE.MeshStandardMaterial({ color: 0x596064, metalness: .58, roughness: .5 });
    for (const side of [-1, 1]) {
      for (let z = -28; z > -132; z -= 34) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 5.5, 16), metal);
        tank.position.set(side * 24, 1.75, z);
        scene.add(tank);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.22, .22, 16), createMaterial(0x85877f));
        cap.position.set(side * 24, 4.6, z);
        scene.add(cap);
        addBox(side * 18, 3, z - 8, 1.2, 6, 1.2, 0x8a5b3e);
      }
    }
    // A pair of gantry cranes and elevated pipe runs define the industrial skyline.
    for (const z of [-48, -112]) {
      addBox(-34, 12, z, 1.1, 24, 1.1, 0x4a5152);
      addBox(-19, 12, z, 1.1, 24, 1.1, 0x4a5152);
      addBox(-26.5, 24, z, 16, 1.1, 1.1, 0xb06b3e);
      addBox(-26.5, 18, z, .35, 11, .35, 0x9c784d);
      addBox(31, 5.2, z + 9, 18, .45, .45, 0x9c7047, { metalness: .55 });
      for (const x of [24, 38]) addCylinder(x, 3.8, z + 9, .2, 3.2, 0x6a7778, 10);
    }
    for (let z = -20; z > -140; z -= 24) {
      addBox(-15.8, 2.2, z, .45, .45, 7, 0x9b754d, { metalness: .45 });
    }
  } else if (mapId === 'coastal-district') {
    const palmTrunk = createMaterial(0x765b43);
    const frondMaterial = createMaterial(0x477b61);
    for (const side of [-1, 1]) {
      for (let z = -24; z > -140; z -= 27) {
        const x = side * 20;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.2, .34, 5.4, 8), palmTrunk);
        trunk.position.set(x, 1.7, z);
        trunk.rotation.z = side * -.07;
        scene.add(trunk);
        for (let i = 0; i < 6; i++) {
          const frond = new THREE.Mesh(new THREE.ConeGeometry(.16, 2.8, 5), frondMaterial);
          frond.position.set(x + Math.cos(i * Math.PI / 3) * 1.1, 4.25, z + Math.sin(i * Math.PI / 3) * 1.1);
          frond.rotation.z = Math.cos(i * Math.PI / 3) * .9;
          frond.rotation.x = Math.sin(i * Math.PI / 3) * .9;
          scene.add(frond);
        }
      }
    }
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 150),
      new THREE.MeshStandardMaterial({ color: 0x397f91, roughness: .24, metalness: .18 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(58, -1.02, -65);
    scene.add(water);

    // A boardwalk, railings and small moored boats make the waterfront readable.
    addBox(30, -.55, -72, 12, .5, 126, 0x927454);
    for (const z of [-126, -98, -70, -42, -14]) {
      for (const x of [24.3, 35.7]) addBox(x, .35, z, .18, 1.3, .18, 0xe0d0a7);
      addBox(30, .9, z, 11.5, .12, .12, 0xe0d0a7);
    }
    for (const z of [-42, -88, -126]) {
      const hull = addBox(52, -.15, z, 3.2, .65, 8, 0xe9e0c9);
      hull.rotation.y = .08;
      addBox(52, .55, z, 1.8, .8, 2.8, 0x477b89);
      addCylinder(52, 2.6, z, .07, 4.2, 0xf1e9d5, 6);
      const sail = new THREE.Mesh(new THREE.ConeGeometry(1.65, 3.4, 3), createMaterial(0xf0e8d6));
      sail.position.set(52, 3.3, z);
      sail.rotation.z = Math.PI / 2;
      scene.add(sail);
    }
  } else {
    // Downtown's signature clock tower and rooftop water tanks break up the skyline.
    addBox(-31, 13, -78, 9, 28, 9, 0x59666b);
    addBox(-31, 28, -78, 11, 2, 11, 0x38494e);
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(2.1, 24), new THREE.MeshBasicMaterial({ color: 0xe5d7ad }));
    clockFace.position.set(-31, 17, -73.35);
    scene.add(clockFace);
    addBox(-31, 19.2, -73.25, .12, 2.5, .08, 0x303b3d);
    addBox(-30.1, 17, -73.2, 1.8, .12, .08, 0x303b3d);
    for (const x of [-43, 39]) {
      addCylinder(x, 7, -94, 2.4, 4.5, 0x53666b, 14);
      addCylinder(x, 9.3, -94, 2.45, .2, 0x9aa5a2, 14);
    }
  }
}
function createDistrictLayout(mapId) {
  const box=(x,y,z,w,h,d,color,metalness=.08)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.78,metalness}));
    mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
  };
  const cylinder=(x,y,z,r,h,color,metalness=.2)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),new THREE.MeshStandardMaterial({color,roughness:.62,metalness}));
    mesh.position.set(x,y,z);mesh.castShadow=true;scene.add(mesh);return mesh;
  };
  if(mapId==='industrial-zone'){
    // Freight yard: paired tracks, sleepers, cargo stacks and a loading gantry.
    for(const x of [-34,-30]){
      box(x,-.78,-83,.16,.12,112,0x5b6262,.65);
      for(let z=-136;z<-28;z+=3.2)box(x,-.86,z,2.2,.12,.55,0x51473b);
    }
    for(let i=0;i<7;i++){
      const x=-40+(i%3)*4.2,z=-48-Math.floor(i/3)*26,h=2.2+(i%3)*.7;
      const color=[0x8b573d,0x596c70,0x9a7548][i%3];
      box(x,h/2,z,3.8,h,7.5,color,.35);
      for(let y=.45;y<h;y+=.55)box(x,y,z+3.82,3.5,.045,.04,0x2d3739,.5);
    }
    for(const z of [-44,-104]){
      for(const x of [-42,-20])cylinder(x,7,z,.28,14,0x4a5557,.65);
      box(-31,14,z,22,.5,.55,0xb66c3e,.55);
      box(-31,8,z,22,.22,.28,0x7d8581,.5);
      for(let x=-40;x<=-22;x+=3)box(x,11,z,.1,5,.1,0x6b7775,.65);
    }
    // Hazard-striped yard barrier, deliberately outside the pedestrian avenue.
    for(let i=0;i<12;i++)box(-20.5,.7,-32-i*3,.16,1.4,1.2,i%2?0xd19b43:0x303638,.2);
  }else if(mapId==='coastal-district'){
    // A marina-side promenade with mooring posts, a ticket kiosk and low pier sheds.
    box(42,-.55,-76,13,.42,118,0x967653);
    for(const z of [-126,-108,-90,-72,-54,-36]){
      for(const x of [36.2,47.8]){
        cylinder(x,.28,z,.16,.56,0x5d5142);
        cylinder(x,.62,z,.09,.2,0xc7ad7c,.45);
      }
      box(42,.02,z,11.5,.08,.16,0xb99a70);
    }
    box(34,1.25,-34,5,2.5,4.5,0x547c80,.2);
    box(34,2.58,-34,5.2,.16,4.7,0xd8c49a);
    box(34,1.4,-31.68,3.1,1.4,.06,0x244047,.25);
    for(const z of [-52,-92,-132]){
      box(50,.45,z,4.5,.9,7,0xe3d7bd);
      box(50,1.12,z,4.8,.16,7.3,0x477b89,.2);
      for(const x of [48.2,51.8])cylinder(x,1.45,z,.07,.7,0xe8dfca,.5);
    }
    // Buoy lights give the water edge a readable night-time silhouette.
    for(const z of [-42,-72,-102,-132]){
      cylinder(58,.5,z,.18,1,0xd8c18c);
      const glow=new THREE.Mesh(new THREE.SphereGeometry(.22,8,8),new THREE.MeshBasicMaterial({color:0xffd78a}));
      glow.position.set(58,1.15,z);scene.add(glow);
    }
  }else{
    // Downtown civic square: raised planter islands, a transit shelter and a clock plaza.
    for(const z of [-46,-86,-126]){
      box(31,.12,z,13,.24,8,0x777e78);
      for(const x of [26,36]){
        box(x,.62,z,2.6,1.0,2.6,0x4b6557);
        cylinder(x,.95,z,.65,.55,0x617f62);
      }
      box(31,1.6,z+5.4,7,.12,.12,0x536b70,.55);
      for(const x of [27.7,34.3])box(x,.95,z+5.4,.12,1.3,.12,0x46575b,.5);
    }
    // A small glass-sided tram stop anchors the far sidewalk.
    box(-31,1.15,-60,8,2.3,3.2,0x527078,.35);
    box(-31,2.38,-60,8.3,.16,3.5,0x354448,.45);
    box(-31,.92,-58.36,7.4,1.65,.05,0x9bb8b8,.2);
    box(-31,.92,-61.64,7.4,1.65,.05,0x9bb8b8,.2);
    for(const x of [-34.6,-27.4])box(x,1.2,-60,.12,2.4,.12,0x39484b,.6);
    box(31,3.5,-112,9,7,9,0x69777a);
    box(31,7.1,-112,9.4,.22,9.4,0x3e5055,.45);
    for(const x of [27.5,34.5])box(x,4.5,-107.35,.12,2,.12,0xe4c987,.2);
  }
}

let districtAtmosphere = null;
function createDistrictAtmosphere(mapId) {
  districtAtmosphere = null;
  if (mapId === 'industrial-zone') {
    const count = qualityLevel === 'low' ? 18 : qualityLevel === 'medium' ? 32 : 48;
    const positions = new Float32Array(count * 3);
    const drift = new Float32Array(count * 3);
    const life = new Float32Array(count);
    const origins = [];
    for (const x of [-24, 24]) for (const z of [-52, -112]) origins.push(new THREE.Vector3(x, 7, z));
    for (let i = 0; i < count; i++) {
      const origin = origins[i % origins.length];
      positions[i*3] = origin.x + (Math.random()-.5)*1.2;
      positions[i*3+1] = origin.y + Math.random()*8;
      positions[i*3+2] = origin.z + (Math.random()-.5)*1.2;
      drift[i*3] = (Math.random()-.5)*.32;
      drift[i*3+1] = .45 + Math.random()*.5;
      drift[i*3+2] = (Math.random()-.5)*.28;
      life[i] = Math.random();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions,3));
    const material = new THREE.PointsMaterial({color:0x777b78,size:1.05,transparent:true,opacity:.2,depthWrite:false,sizeAttenuation:true});
    const smoke = new THREE.Points(geometry,material);
    smoke.frustumCulled=false;
    scene.add(smoke);
    districtAtmosphere = {kind:'smoke',positions,drift,life,geometry,origins};
  } else if (mapId === 'coastal-district') {
    const count = 14, positions = new Float32Array(count*3), phase = new Float32Array(count);
    for(let i=0;i<count;i++){positions[i*3]=48+(i%4)*4;positions[i*3+1]=-.88;positions[i*3+2]=-18-Math.floor(i/4)*31;phase[i]=Math.random()*Math.PI*2;}
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    const ripples=new THREE.Points(geometry,new THREE.PointsMaterial({color:0xc1d9d5,size:.18,transparent:true,opacity:.38,depthWrite:false}));
    ripples.frustumCulled=false;scene.add(ripples);
    districtAtmosphere={kind:'ripples',positions,phase,geometry};
  }
}
function updateDistrictAtmosphere(delta) {
  if(!districtAtmosphere)return;
  const a=districtAtmosphere;
  if(a.kind==='smoke'){
    for(let i=0;i<a.life.length;i++){
      a.life[i]+=delta*.12;
      const o=i*3;
      a.positions[o]+=a.drift[o]*delta;
      a.positions[o+1]+=a.drift[o+1]*delta;
      a.positions[o+2]+=a.drift[o+2]*delta;
      if(a.life[i]>=1){
        const origin=a.origins[i%a.origins.length];
        a.positions[o]=origin.x+(Math.random()-.5)*1.2;
        a.positions[o+1]=origin.y;
        a.positions[o+2]=origin.z+(Math.random()-.5)*1.2;
        a.life[i]=0;
      }
    }
  }else{
    for(let i=0;i<a.phase.length;i++){
      a.phase[i]+=delta*.8;
      a.positions[i*3+1]=-.9+Math.sin(a.phase[i])*.035;
    }
  }
  a.geometry.attributes.position.needsUpdate=true;
}

function createPuddles() {
  const puddleMaterial = new THREE.MeshStandardMaterial({
    color: 0x8ca9ad, roughness: .12, metalness: .28,
    transparent: true, opacity: .2, depthWrite: false
  });
  // Irregular, flattened patches give the road a wet sheen without costly
  // real-time reflections or additional lights.
  for (let i = 0; i < qualitySettings.puddles; i++) {
    const puddle = new THREE.Mesh(
      new THREE.CircleGeometry(1, 12),
      puddleMaterial
    );
    puddle.rotation.x = -Math.PI / 2;
    puddle.scale.set(.35 + Math.random() * 1.1, .7 + Math.random() * 2.8, 1);
    puddle.position.set((Math.random() - .5) * 15.5, -.955, -10 - Math.random() * 108);
    scene.add(puddle);
  }

  // Faint elongated highlights suggest reflections from the overcast sky.
  const sheenMaterial = new THREE.MeshBasicMaterial({
    color: 0xa9c1c4, transparent: true, opacity: .075, depthWrite: false
  });
  for (let i = 0; i < Math.max(3, Math.floor(qualitySettings.puddles / 2)); i++) {
    const sheen = new THREE.Mesh(new THREE.PlaneGeometry(.12 + Math.random() * .2, 5 + Math.random() * 12), sheenMaterial);
    sheen.rotation.x = -Math.PI / 2;
    sheen.position.set((Math.random() - .5) * 13, -.952, -14 - i * 13);
    scene.add(sheen);
  }
}

function createStreetDetails() {
  const poleMaterial = createMaterial(0x303b3d);
  const lampMaterial = new THREE.MeshStandardMaterial({
    color: 0xffe3a1, emissive: 0xffc96a, emissiveIntensity: 1.2
  });
  const trunkMaterial = createMaterial(0x665044);
  const leafMaterials = [0x617b5c, 0x758b61, 0x8a9868].map(createMaterial);

  // Streetlights sit beyond the sidewalks so they don't obstruct the NPC lanes.
  for (const side of [-1, 1]) {
    for (let z = -18; z > -130; z -= 28) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, 5.4, 8), poleMaterial);
      pole.position.set(side * 14.2, 1.7, z);
      pole.castShadow = true;
      scene.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(.9, .1, .12), poleMaterial);
      arm.position.set(side * 13.8, 4.25, z);
      scene.add(arm);

      const lamp = new THREE.Mesh(new THREE.BoxGeometry(.48, .13, .3), lampMaterial);
      lamp.position.set(side * 13.35, 4.16, z);
      scene.add(lamp);
    }

    // Small trees add scale and colour without crowding the target paths.
    for (let z = -30; z > -130; z -= 32) {
      const x = side * 18;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.18, .25, 2.1, 7), trunkMaterial);
      trunk.position.set(x, .05, z);
      trunk.castShadow = true;
      scene.add(trunk);

      const crown = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.35, 1),
        leafMaterials[Math.floor(Math.random() * leafMaterials.length)]
      );
      crown.position.set(x, 1.65, z);
      crown.scale.set(1, 1.15, 1);
      crown.castShadow = true;
      scene.add(crown);
    }
  }
}


function createWorldProps(mapId) {
  const mat=(color,roughness=.72,metalness=.05)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const addBox=(x,y,z,w,h,d,color,options={})=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color,options.roughness??.72,options.metalness??.05));
    mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
  };
  const addCylinder=(x,y,z,r,h,color)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,10),mat(color));
    mesh.position.set(x,y,z);mesh.castShadow=true;scene.add(mesh);return mesh;
  };

  // Crosswalks and junction markings make the street read as a connected place.
  for(const z of [-42,-88,-126]){
    for(let x=-7.2;x<=7.2;x+=1.8)addBox(x,-.905,z,.92,.035,4.2,0xbfc5c1,{roughness:.9});
    for(const side of [-1,1]){
      addBox(side*9.1,-.91,z,1.8,.035,5.4,0x9b9f99,{roughness:.9});
      addCylinder(side*8.2,.15,z-4,.11,.3,0x343b3d);
      addCylinder(side*8.2,.15,z+4,.11,.3,0x343b3d);
    }
  }

  // Street furniture: shelters, benches, bins, bollards and signal poles.
  for(const z of [-34,-76,-118]){
    const side=z===-76?1:-1;
    const x=side*12.2;
    addBox(x,.12,z,3.8,.22,1.6,0x555d5e);
    addBox(x,.95,z-.72,3.8,.08,.08,0x39494c);
    addBox(x,.95,z+.72,3.8,.08,.08,0x39494c);
    for(const dx of [-1.8,1.8])addBox(x+dx,1.15,z,.08,2.1,.08,0x354448);
    addBox(x,2.15,z,4,.12,1.8,0x6f9297,{roughness:.28,metalness:.22});
    addBox(x,.58,z,2.7,.12,.55,0x6a5948);
    addBox(x+side*2.5,.42,z+.2,.62,.84,.62,mapId==='industrial-zone'?0x596064:0x34484a);
    addBox(x-side*2.5,.42,z-.2,.62,.84,.62,0x3f4b4d);
  }
  for(const z of [-28,-58,-104,-132]){
    for(const side of [-1,1]){
      const x=side*8.5;
      addCylinder(x,.48,z,.12,.96,0x3d4748);
      addBox(x,.98,z,.48,.2,.48,mapId==='coastal-district'?0x397d79:0x8c6c4d);
    }
  }

  // Traffic signals at the marked junctions.
  for(const z of [-42,-88,-126]){
    for(const side of [-1,1]){
      const x=side*9.8;
      addCylinder(x,2.15,z-3,.09,4.3,0x30383a);
      addBox(x,4.05,z-3,.48,1.12,.38,0x202729);
      for(let i=0;i<3;i++){
        const lamp=new THREE.Mesh(new THREE.SphereGeometry(.115,8,8),new THREE.MeshBasicMaterial({color:[0xd94c42,0xe0b64e,0x61b77b][i]}));
        lamp.position.set(x,4.38-i*.32,z-2.78);scene.add(lamp);
      }
    }
  }

  // Each district gets a distinct street-level identity, not just a sky tint.
  if(mapId==='industrial-zone'){
    for(const z of [-32,-64,-96,-128]){
      addBox(-12.8,1.2,z,1.1,2.4,1.1,0x8b5d3d);
      addBox(-12.8,2.5,z,1.25,.18,1.25,0xb77a43);
      addBox(12.8,.9,z,1.8,1.8,1.8,0x4b5659,{metalness:.45});
      addCylinder(12.8,2.1,z,.88,.12,0x929b9a);
    }
    for(const z of [-52,-108]){
      addBox(-15,3.8,z,5,.18,.18,0xb46e3f,{metalness:.4});
      addBox(-15,2.9,z,5,.18,.18,0xb46e3f,{metalness:.4});
      for(let x=-17;x<=-13;x+=2)addCylinder(x,3.35,z,.06,1.2,0x555f61);
    }
  }else if(mapId==='coastal-district'){
    for(const z of [-35,-62,-91,-120]){
      addBox(-13,.15,z,3.8,.3,1.5,0x967653);
      for(let x=-14.5;x<=-11.5;x+=1.5)addCylinder(x,.95,z,.07,1.6,0xe0d0a7);
      addBox(-13,1.72,z,4,.12,.12,0xe0d0a7);
      addBox(13,.55,z,1.2,1.1,1.2,0x397f91,{roughness:.35});
    }
    for(const z of [-48,-102]){
      addBox(-15,2.8,z,5.5,.18,.18,0x9c7651);
      for(let x=-17;x<=-13;x+=2)addCylinder(x,1.5,z,.07,2.8,0x765b43);
    }
  }else{
    for(const z of [-36,-68,-100,-132]){
      addBox(-13,.65,z,1.4,1.3,1.4,0x59666b);
      addBox(-13,1.36,z,1.55,.12,1.55,0x879394);
      addBox(13,.65,z,1.4,1.3,1.4,0x6c7778);
      addBox(13,1.36,z,1.55,.12,1.55,0x879394);
    }
    for(const z of [-54,-112]){
      addBox(-15,2.4,z,4,.14,.14,0x53666b);
      addBox(-15,1.8,z,4,.14,.14,0x53666b);
    }
  }

  // A more layered skyline beyond the playable street.
  for(let i=0;i<14;i++){
    const side=i%2===0?-1:1;
    const x=side*(42+Math.random()*34);
    const z=-28-Math.random()*125;
    const width=9+Math.random()*10,height=18+Math.random()*42,depth=9+Math.random()*12;
    const tower=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),mat(mapId==='industrial-zone'?0x51595a:mapId==='coastal-district'?0x78969b:0x53646a,.9));
    tower.position.set(x,height/2-1,z);tower.castShadow=true;scene.add(tower);
    const roofline=addBox(x,height-.8,z,width+.25,.35,depth+.25,mapId==='industrial-zone'?0x3d4546:0x46565a);
    roofline.castShadow=true;
  }
}


function updateLightning() {
  if (!lightningLight) return;
  const now = performance.now();
  if (!lightningStartedAt && now >= nextLightningAt) {
    lightningStartedAt = now;
    pendingThunderAt = now + 1600 + Math.random() * 2600;
    nextLightningAt = now + 9000 + Math.random() * 13000;
  }
  if (pendingThunderAt && now >= pendingThunderAt) {
    playThunderSound();
    pendingThunderAt = 0;
  }
  if (!lightningStartedAt) return;

  const elapsed = (now - lightningStartedAt) / 1000;
  if (elapsed > .48) {
    lightningLight.intensity = 0;
    lightningStartedAt = 0;
    return;
  }

  // Two uneven bursts mimic a distant lightning strike rather than a
  // constant strobe. The short flashes briefly brighten the whole skyline.
  let pulse = 0;
  if (elapsed < .09) pulse = Math.sin((elapsed / .09) * Math.PI);
  else if (elapsed > .16 && elapsed < .27) pulse = Math.sin(((elapsed - .16) / .11) * Math.PI) * .72;
  lightningLight.intensity = pulse * 3.8;
}

function createRain() {
  // Lightweight camera-following rain: enough streaks to sell the weather,
  // without filling the scene with expensive individual meshes.
  const count = 420;
  rainPositions = new Float32Array(count * 6);
  rainVelocities = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - .5) * 90;
    const y = Math.random() * 42;
    const z = (Math.random() - .5) * 90;
    const length = .55 + Math.random() * .55;
    const offset = i * 6;
    rainPositions[offset] = x;
    rainPositions[offset + 1] = y;
    rainPositions[offset + 2] = z;
    rainPositions[offset + 3] = x - .08;
    rainPositions[offset + 4] = y - length;
    rainPositions[offset + 5] = z;
    rainVelocities[i] = 22 + Math.random() * 13;
  }

  rainGeometry = new THREE.BufferGeometry();
  rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const material = new THREE.LineBasicMaterial({
    color: 0xb9d5df, transparent: true, opacity: .38, depthWrite: false
  });
  rainStreaks = new THREE.LineSegments(rainGeometry, material);
  rainStreaks.frustumCulled = false;
  rainGeometry.setDrawRange(0, qualitySettings.rain * 2);
  scene.add(rainStreaks);
}

function updateRain(delta) {
  if (!rainPositions || !camera) return;
  const cameraPosition = camera.position;
  for (let i = 0; i < qualitySettings.rain; i++) {
    const offset = i * 6;
    rainPositions[offset + 1] -= rainVelocities[i] * delta;
    rainPositions[offset + 4] -= rainVelocities[i] * delta;
    if (rainPositions[offset + 1] < cameraPosition.y - 12) {
      const x = cameraPosition.x + (Math.random() - .5) * 90;
      const y = cameraPosition.y + 26 + Math.random() * 18;
      const z = cameraPosition.z + (Math.random() - .5) * 90;
      const length = .55 + Math.random() * .55;
      rainPositions[offset] = x;
      rainPositions[offset + 1] = y;
      rainPositions[offset + 2] = z;
      rainPositions[offset + 3] = x - .08;
      rainPositions[offset + 4] = y - length;
      rainPositions[offset + 5] = z;
    }
  }
  rainGeometry.attributes.position.needsUpdate = true;
}

function createTyreSpray(vehicle) {
  const count = qualitySettings.spray;
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const lives = new Float32Array(count);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xb9cbd0, size: .11, transparent: true,
    opacity: .48, depthWrite: false, sizeAttenuation: true
  });
  const spray = new THREE.Points(geometry, material);
  spray.frustumCulled = false;
  vehicle.add(spray);
  vehicle.userData.spray = { positions, velocities, lives, geometry };
  for (let i = 0; i < count; i++) resetSprayParticle(vehicle.userData.spray, i, true);
}

function resetSprayParticle(spray, index, initial = false) {
  const offset = index * 3;
  const side = Math.random() > .5 ? 1 : -1;
  spray.positions[offset] = side * (.72 + Math.random() * .22);
  spray.positions[offset + 1] = .18 + Math.random() * .18;
  spray.positions[offset + 2] = .95 + Math.random() * .65;
  spray.velocities[offset] = side * (.4 + Math.random() * 1.1);
  spray.velocities[offset + 1] = .5 + Math.random() * 1.4;
  spray.velocities[offset + 2] = .5 + Math.random() * 1.6;
  spray.lives[index] = initial ? Math.random() * .45 : .28 + Math.random() * .42;
}

function updateTyreSpray(delta) {
  for (const vehicle of vehicles) {
    const spray = vehicle.userData.spray;
    if (!spray) continue;
    for (let i = 0; i < spray.lives.length; i++) {
      const offset = i * 3;
      spray.lives[i] -= delta;
      if (spray.lives[i] <= 0) {
        resetSprayParticle(spray, i);
        continue;
      }
      spray.positions[offset] += spray.velocities[offset] * delta;
      spray.positions[offset + 1] += spray.velocities[offset + 1] * delta;
      spray.positions[offset + 2] += spray.velocities[offset + 2] * delta;
      spray.velocities[offset + 1] -= 2.8 * delta;
    }
    spray.geometry.attributes.position.needsUpdate = true;
  }
}

function createTraffic() {
  const vehicleColors = [0x9c5146, 0x526f83, 0xc4b78f, 0x454b50, 0x7c8b68];
  const tireMaterial = createMaterial(0x202326);
  const windowMaterial = new THREE.MeshStandardMaterial({
    color: 0x9eb9c0, metalness: .25, roughness: .28
  });
  const lightMaterial = new THREE.MeshBasicMaterial({ color: 0xffd58a });
  const tailMaterial = new THREE.MeshBasicMaterial({ color: 0xb63e35 });

  for (let i = 0; i < 5; i++) {
    const vehicle = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({
      color: vehicleColors[i % vehicleColors.length], roughness: .48, metalness: .12
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, .62, 3.5), paint);
    body.position.y = .65;
    vehicle.add(body);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, .58, 1.75), windowMaterial);
    cabin.position.set(0, 1.19, -.12);
    vehicle.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, .12, 1.8), paint);
    roof.position.set(0, 1.49, -.12);
    vehicle.add(roof);

    const wheels=[];
    for (const x of [-.91, .91]) {
      for (const z of [-1.12, 1.12]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.31, .31, .16, 12), tireMaterial);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x, .38, z);
        vehicle.add(wheel);
        wheels.push(wheel);
      }
    }

    for (const x of [-.55, .55]) {
      const headlight = new THREE.Mesh(new THREE.BoxGeometry(.25, .16, .06), lightMaterial);
      headlight.position.set(x, .7, -1.78);
      vehicle.add(headlight);
      const tailLight = new THREE.Mesh(new THREE.BoxGeometry(.25, .16, .06), tailMaterial);
      tailLight.position.set(x, .7, 1.78);
      vehicle.add(tailLight);
    }

    const lane = i % 2 === 0 ? -4.8 : 4.8;
    const direction = i % 2 === 0 ? -1 : 1;
    vehicle.position.set(lane, -1, -12 - i * 24);
    vehicle.rotation.y = direction > 0 ? Math.PI : 0;
    vehicle.userData = { speed: 8 + (i % 3) * 1.7, direction, wheels, travelPhase: Math.random()*Math.PI*2 };
    createTyreSpray(vehicle);
    scene.add(vehicle);
    vehicles.push(vehicle);
  }
}

function createTarget(x, z, direction, speed) {
  const group = new THREE.Group();
  const bodyMaterial = createMaterial(palette[Math.floor(Math.random() * palette.length)]);
  const skinTones = [0x8f5d43, 0xb87955, 0xc99470, 0xe0ad86, 0x704632];
  const hairColors = [0x211d1b, 0x3b2922, 0x66503a, 0x17191c];
  const skinMaterial = createMaterial(skinTones[Math.floor(Math.random() * skinTones.length)]);
  const hairMaterial = createMaterial(hairColors[Math.floor(Math.random() * hairColors.length)]);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.32, .38, 1.05, 8), bodyMaterial);
  body.position.y = .85;
  const head = new THREE.Mesh(new THREE.SphereGeometry(.25, 14, 12), skinMaterial);
  head.position.y = 1.55;
  head.userData.isHead = true;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.095, .11, .16, 8), skinMaterial);
  neck.position.y = 1.34;

  // Hair and simple facial details make the silhouettes read more clearly at range.
  const hair = new THREE.Mesh(new THREE.SphereGeometry(.255, 12, 8), hairMaterial);
  hair.position.set(0, 1.69, -.025);
  hair.scale.set(1, .58, 1);
  const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xe8e3d8 });
  const pupilMaterial = new THREE.MeshBasicMaterial({ color: 0x252525 });
  const eyes = [];
  for (const x of [-.085, .085]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.027, 6, 6), eyeWhite);
    eye.position.set(x, 1.58, .218);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(.012, 6, 6), pupilMaterial);
    pupil.position.set(x, 1.58, .241);
    eyes.push(eye, pupil);
  }

  const trouserColors = [0x303943, 0x4a4540, 0x343b37, 0x514b5c, 0x3b4650];
  const darkClothes = createMaterial(trouserColors[Math.floor(Math.random() * trouserColors.length)]);
  const shoeMaterial = createMaterial(0x242629);
  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();
  leftLeg.position.set(-.17, .55, 0);
  rightLeg.position.set(.17, .55, 0);
  for (const leg of [leftLeg, rightLeg]) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(.2, .62, .23), darkClothes);
    mesh.position.y = -.31;
    leg.add(mesh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(.22, .12, .34), shoeMaterial);
    shoe.position.set(0, -.59, .055);
    leg.add(shoe);
  }

  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  leftArm.position.set(-.42, 1.18, 0);
  rightArm.position.set(.42, 1.18, 0);
  for (const arm of [leftArm, rightArm]) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(.18, .62, .2), bodyMaterial);
    mesh.position.y = -.29;
    arm.add(mesh);
  }

  group.add(body, neck, head, hair, ...eyes, leftLeg, rightLeg, leftArm, rightArm);

  // Small silhouette accessories make pedestrians easier to distinguish at range.
  const accessoryRoll = Math.random();
  if (accessoryRoll < .22) {
    const bagMaterial = createMaterial([0x3c4b4c, 0x6b5944, 0x343b48][Math.floor(Math.random() * 3)]);
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(.42, .52, .2), bagMaterial);
    backpack.position.set(0, .91, -.28);
    group.add(backpack);
    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(.07, .48, .07), bagMaterial);
      strap.position.set(side * .23, 1.05, -.12);
      group.add(strap);
    }
  } else if (accessoryRoll < .4) {
    const capMaterial = createMaterial([0x303d4b, 0x7a493b, 0x4c654d][Math.floor(Math.random() * 3)]);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(.265, 10, 7), capMaterial);
    cap.position.set(0, 1.76, 0);
    cap.scale.set(1, .3, 1);
    group.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(.34, .045, .2), capMaterial);
    brim.position.set(0, 1.72, .23);
    group.add(brim);
  } else if (accessoryRoll < .52) {
    const bagMaterial = createMaterial(0x4a4034);
    const satchel = new THREE.Mesh(new THREE.BoxGeometry(.3, .34, .16), bagMaterial);
    satchel.position.set(.48, .83, .08);
    group.add(satchel);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(.055, .7, .055), bagMaterial);
    strap.position.set(.25, 1.12, .04);
    strap.rotation.z = -.48;
    group.add(strap);
  }
  group.position.set(x, -1, z);
  group.userData = {
    direction, speed, originX: x, hit: false, phase: Math.random() * 6,
    pauseTimer: Math.random() * 1.4,
    lookPhase: Math.random() * Math.PI * 2,
    panicTimer: 0,
    panicDirection: direction,
    head,
    body,
    limbs: [leftLeg, rightLeg, leftArm, rightArm]
  };
  scene.add(group);
  targets.push(group);
}

function createTargets() {
  for (let i = 0; i < qualitySettings.targets; i++) {
    const side = Math.random() > .5 ? 1 : -1;
    // Keep pedestrians inside the open central avenue so side-block buildings never hide targets.
    const x = (Math.random()-.5)*15;
    const z = -16 - Math.random()*132;
    createTarget(x, z, side * (Math.random() > .5 ? 1 : -1), .7 + Math.random() * .65);
  }
}


function createRifle() {
  if(rifle){
    camera.remove(rifle);
    rifle.traverse(object=>{
      if(object.geometry)object.geometry.dispose();
      if(object.material){const mats=Array.isArray(object.material)?object.material:[object.material];for(const mat of mats)mat.dispose();}
    });
  }
  rifle = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x20282b, metalness: .65, roughness: .35 });
  const black = new THREE.MeshStandardMaterial({ color: 0x101416, roughness: .55 });
  const stock = new THREE.Mesh(new THREE.BoxGeometry(.16, .19, .72), createMaterial(0x514b42));
  stock.position.set(0, -.06, .12);
  rifle.add(stock);

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(.18, .16, .48), dark);
  receiver.position.set(0, .015, -.28);
  rifle.add(receiver);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, .92, 12), dark);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, .025, -.91);
  rifle.add(barrel);

  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .13, 12), black);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, .025, -1.38);
  rifle.add(muzzle);

  const scopeBody = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .38, 16), black);
  scopeBody.rotation.x = Math.PI / 2;
  scopeBody.position.set(0, .17, -.38);
  rifle.add(scopeBody);
  for (const z of [-.2, -.56]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.078, .018, 8, 20), dark);
    ring.position.set(0, .17, z);
    rifle.add(ring);
  }

  const grip = new THREE.Mesh(new THREE.BoxGeometry(.11,.25,.14),createMaterial(0x353a38));
  grip.position.set(0,-.2,-.22);grip.rotation.x=-.18;rifle.add(grip);
  const magazine=new THREE.Mesh(new THREE.BoxGeometry(.13,.34,.19),black);magazine.position.set(0,-.22,-.34);magazine.rotation.x=-.12;rifle.add(magazine);
  const handguard=new THREE.Mesh(new THREE.BoxGeometry(.145,.13,.48),black);handguard.position.set(0,.005,-.83);rifle.add(handguard);
  const rail=new THREE.Mesh(new THREE.BoxGeometry(.12,.035,.58),dark);rail.position.set(0,.115,-.66);rifle.add(rail);

  // Small side bolt handle; it cycles after each shot for a tactile rifle action.
  boltHandle = new THREE.Group();
  boltHandle.position.set(.105, .065, -.28);
  const boltStem = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .19, 8), black);
  boltStem.rotation.z = Math.PI / 2;
  boltStem.position.x = .09;
  boltHandle.add(boltStem);
  const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), dark);
  boltKnob.position.x = .19;
  boltHandle.add(boltKnob);
  rifle.add(boltHandle);

  muzzleFlash = new THREE.Mesh(
    new THREE.ConeGeometry(.12, .32, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .9 })
  );
  muzzleFlash.rotation.x = -Math.PI / 2;
  muzzleFlash.position.set(0, .025, -1.58);
  muzzleFlash.visible = false;
  rifle.add(muzzleFlash);

  if(activeWeapon==='pistol'){
    stock.scale.set(.72,.75,.62);barrel.scale.set(.68,.72,.55);
    scopeBody.visible=false;magazine.scale.set(.8,.8,.8);handguard.visible=false;rail.visible=false;
    for(const child of rifle.children)if(child.geometry?.type==='TorusGeometry')child.visible=false;
    muzzle.position.z=-1.03;muzzleFlash.position.z=-1.2;
  }else if(activeWeapon==='rifle'){
    stock.scale.set(1.05,.9,.9);barrel.scale.set(.82,.82,1.05);
    scopeBody.scale.set(1,.75,1.15);muzzle.position.z=-1.5;muzzleFlash.position.z=-1.68;
  }else if(activeWeapon==='shotgun'){
    stock.material.color.setHex(0x654b32);barrel.scale.set(1.25,1.15,.9);
    scopeBody.visible=false;magazine.visible=false;rail.visible=false;handguard.scale.set(1.35,1.25,1.35);
    for(const child of rifle.children)if(child.geometry?.type==='TorusGeometry')child.visible=false;
    muzzle.position.z=-1.38;muzzleFlash.position.z=-1.58;
  }
  rifle.position.set(.43, -.36, -.62);
  camera.add(rifle);
  updateWeaponHud();
}

function ensureAudioContext() {
  audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function startRainAmbience() {
  if (rainAudioStarted) return;
  try {
    const context = ensureAudioContext();
    const length = context.sampleRate * 3;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) samples[i] = Math.random() * 2 - 1;

    const rainSource = context.createBufferSource();
    const rainFilter = context.createBiquadFilter();
    rainAudioGain = context.createGain();
    rainSource.buffer = buffer;
    rainSource.loop = true;
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1850;
    rainFilter.Q.value = .42;
    rainAudioGain.gain.value = .026;
    rainSource.connect(rainFilter).connect(rainAudioGain).connect(context.destination);
    rainSource.start();

    // A quieter low-frequency layer gives the rainfall some outdoor depth.
    const windSource = context.createBufferSource();
    const windFilter = context.createBiquadFilter();
    windAudioGain = context.createGain();
    windSource.buffer = buffer;
    windSource.loop = true;
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 260;
    windAudioGain.gain.value = .012;
    windSource.connect(windFilter).connect(windAudioGain).connect(context.destination);
    windSource.start();
    rainAudioStarted = true;
  } catch (error) {
    // Atmospheric audio is optional and must never block the session.
  }
}

function updateWindGust(delta) {
  if (!rainAudioStarted || !audioContext || audioContext.state !== 'running') return;
  windGustClock += delta;
  if (windGustClock - lastWindAudioUpdate < .25) return;
  lastWindAudioUpdate = windGustClock;
  // Slow, irregular gusts subtly swell the wind and rain bed.
  const swell = .5 + .5 * Math.sin(windGustClock * .43 + Math.sin(windGustClock * .17) * 1.8);
  const rainLevel = .022 + swell * .009;
  const windLevel = .006 + swell * .012;
  const now = audioContext.currentTime;
  rainAudioGain.gain.setTargetAtTime(rainLevel, now, .8);
  windAudioGain.gain.setTargetAtTime(windLevel, now, 1.1);
}

function playThunderSound() {
  // Thunder is deliberately delayed after the flash and built from filtered
  // noise, giving it a soft distant roll instead of another sharp gunshot.
  if (!audioContext || audioContext.state !== 'running') return;
  try {
    const now = audioContext.currentTime;
    const duration = 4.8;
    const buffer = audioContext.createBuffer(1, Math.floor(audioContext.sampleRate * duration), audioContext.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const fade = Math.min(1, i / (audioContext.sampleRate * .18), (samples.length - i) / (audioContext.sampleRate * 1.1));
      samples[i] = (Math.random() * 2 - 1) * Math.max(0, fade);
    }

    const source = audioContext.createBufferSource();
    const lowpass = audioContext.createBiquadFilter();
    const rumble = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    source.buffer = buffer;
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 190;
    rumble.type = 'peaking';
    rumble.frequency.value = 68;
    rumble.Q.value = .8;
    rumble.gain.value = 7;
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.linearRampToValueAtTime(.16, now + .35);
    gain.gain.setValueAtTime(.12, now + 1.2);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    source.connect(lowpass).connect(rumble).connect(gain).connect(audioContext.destination);
    source.start(now);
    source.stop(now + duration);
  } catch (error) {
    // Thunder is atmospheric only; ignore audio failures.
  }
}

function playReloadSound() {
  if (!audioContext || audioContext.state !== 'running') return;
  try {
    const now = audioContext.currentTime;
    const makeClick = (time, frequency, volume, duration = .055) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(frequency, time);
      gain.gain.setValueAtTime(.0001, time);
      gain.gain.exponentialRampToValueAtTime(volume, time + .004);
      gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start(time);
      oscillator.stop(time + duration + .01);
    };
    makeClick(now, 620, .045);
    makeClick(now + .18, 390, .035);
    makeClick(now + .92, 760, .05, .08);
  } catch (error) {
    // Mechanical reload audio is optional.
  }
}

function playHitSound(headshot = false) {
  if (!audioContext || audioContext.state !== 'running') return;
  try {
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();
    oscillator.type = headshot ? 'sine' : 'triangle';
    const startFrequency = headshot ? 920 : 480;
    oscillator.frequency.setValueAtTime(startFrequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(headshot ? 520 : 210, now + .11);
    filter.type = 'lowpass';
    filter.frequency.value = headshot ? 1500 : 850;
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(headshot ? .12 : .075, now + .006);
    gain.gain.exponentialRampToValueAtTime(.0001, now + .16);
    oscillator.connect(filter).connect(gain).connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + .18);
  } catch (error) {
    // Hit confirmation is optional audio feedback.
  }
}

function playShotSound(weaponId = activeWeapon) {
  try {
    ensureAudioContext();
    const now = audioContext.currentTime;

    // A short noise transient supplies the sharp muzzle crack.
    const length = Math.floor(audioContext.sampleRate * .12);
    const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const envelope = Math.pow(1 - i / length, 3);
      samples[i] = (Math.random() * 2 - 1) * envelope;
    }
    const crack = audioContext.createBufferSource();
    const crackFilter = audioContext.createBiquadFilter();
    const crackGain = audioContext.createGain();
    crack.buffer = buffer;
    crackFilter.type = 'bandpass';
    const p={sniper:[760,.25,78,.42,.25],rifle:[1450,.17,118,.25,.17],pistol:[2050,.13,155,.17,.12],shotgun:[520,.3,58,.48,.3]}[weaponId]||[1250,.2,105,.34,.22];
    crackFilter.frequency.value=p[0];crackFilter.Q.value=weaponId==='pistol'?1.15:.7;
    crackGain.gain.setValueAtTime(.0001,now);
    crackGain.gain.exponentialRampToValueAtTime(p[1],now+.003);
    crackGain.gain.exponentialRampToValueAtTime(.0001, now + .12);
    crack.connect(crackFilter).connect(crackGain).connect(audioContext.destination);
    crack.start(now);

    // A low, descending body gives the rifle report weight.
    const oscillator = audioContext.createOscillator();
    const lowpass = audioContext.createBiquadFilter();
    const bodyGain = audioContext.createGain();
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(p[2],now);
    oscillator.frequency.exponentialRampToValueAtTime(p[2]*.32,now+p[3]);
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 440;
    bodyGain.gain.setValueAtTime(.0001, now);
    bodyGain.gain.exponentialRampToValueAtTime(p[4],now+.009);
    bodyGain.gain.exponentialRampToValueAtTime(.0001,now+p[3]+.1);
    oscillator.connect(lowpass).connect(bodyGain).connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now+p[3]+.12);
  } catch (error) {
    // Audio is optional; gameplay remains available if the browser blocks it.
  }
}

function createHitEffect(point, headshot = false) {
  const particleCount = Math.min(headshot ? 7 : 4, Math.max(1, 24 - hitEffects.length));
  const material = headshot ? hitParticleMaterials.head : hitParticleMaterials.normal;
  for (let i = 0; i < particleCount; i++) {
    const particle = new THREE.Mesh(hitParticleGeometry, material);
    particle.position.copy(point);
    const direction = new THREE.Vector3(
      (Math.random() - .5) * 2,
      (Math.random() - .25) * 1.6,
      (Math.random() - .5) * 2
    ).normalize();
    scene.add(particle);
    hitEffects.push({
      mesh: particle,
      velocity: direction.multiplyScalar(1.5 + Math.random() * 3),
      age: 0,
      life: .22 + Math.random() * .16
    });
  }
}

function alertNearbyPedestrians(origin) {
  for (const target of targets) {
    if (target.userData.hit) continue;
    const distance = target.position.distanceTo(origin);
    if (distance > 34) continue;
    const data = target.userData;
    data.panicTimer = 1.8 + Math.random() * 1.4;
    data.panicDirection = target.position.x >= origin.x ? 1 : -1;
    data.direction = data.panicDirection;
    data.pauseTimer = 0;
    if (data.head) data.head.rotation.x = -.12;
  }
}

function updateHitEffects(delta) {
  for (let i = hitEffects.length - 1; i >= 0; i--) {
    const effect = hitEffects[i];
    effect.age += delta;
    effect.velocity.y -= 5 * delta;
    effect.mesh.position.addScaledVector(effect.velocity, delta);
    const fade = Math.max(0, 1 - effect.age / effect.life);
    effect.mesh.scale.setScalar(.5 + fade * .5);
    if (effect.age >= effect.life) {
      scene.remove(effect.mesh);
      hitEffects.splice(i, 1);
    }
  }
}

function ejectShellCasing() {
  if (shellCasings.length >= 10) {
    const oldest = shellCasings.shift();
    scene.remove(oldest.mesh);
  }
  const casing = new THREE.Mesh(casingGeometry, casingMaterial);
  casing.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);

  const cameraRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const cameraUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const cameraForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const origin = new THREE.Vector3();
  camera.getWorldPosition(origin);
  casing.position.copy(origin)
    .addScaledVector(cameraRight, .48)
    .addScaledVector(cameraUp, -.28)
    .addScaledVector(cameraForward, .72);

  scene.add(casing);
  shellCasings.push({
    mesh: casing,
    velocity: cameraRight.multiplyScalar(2.2 + Math.random() * 1.2)
      .addScaledVector(cameraUp, 1.4 + Math.random() * .8)
      .addScaledVector(cameraForward, .4 + Math.random() * .8),
    spin: new THREE.Vector3(7 + Math.random() * 8, 5 + Math.random() * 7, 6 + Math.random() * 8),
    age: 0
  });
}

function updateShellCasings(delta) {
  for (let i = shellCasings.length - 1; i >= 0; i--) {
    const casing = shellCasings[i];
    casing.age += delta;

    if (!casing.landed) {
      casing.velocity.y -= 9.8 * delta;
      casing.mesh.position.addScaledVector(casing.velocity, delta);
      casing.mesh.rotation.x += casing.spin.x * delta;
      casing.mesh.rotation.y += casing.spin.y * delta;
      casing.mesh.rotation.z += casing.spin.z * delta;

      if (casing.mesh.position.y <= .58) {
        casing.mesh.position.y = .58;
        casing.velocity.y *= -.28;
        casing.velocity.x *= .62;
        casing.velocity.z *= .62;
        casing.spin.multiplyScalar(.48);
        if (Math.abs(casing.velocity.y) < .65) {
          casing.velocity.set(0, 0, 0);
          casing.spin.set(0, 0, 0);
          casing.landed = true;
        }
      }
    }

    if (casing.age > 7) {
      scene.remove(casing.mesh);
      shellCasings.splice(i, 1);
    }
  }
}

function showHitMarker() {
  crosshair.dataset.hit = 'true';
  window.setTimeout(() => delete crosshair.dataset.hit, 180);
}

function showBulletTrail(endPoint) {
  const startPoint = new THREE.Vector3();
  camera.getWorldPosition(startPoint);
  const geometry = new THREE.BufferGeometry().setFromPoints([startPoint, endPoint]);
  const material = new THREE.LineBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: .85 });
  const trail = new THREE.Line(geometry, material);
  scene.add(trail);
  window.setTimeout(() => {
    scene.remove(trail);
    geometry.dispose();
    material.dispose();
  }, 75);
}

function updateCameraRotation() {
  if (!camera) return;
  camera.rotation.order = 'YXZ';
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
}

function updateAmmo(){updateWeaponHud();}

function updateStats() {
  const accuracy = shotsFired ? Math.round((targetsHit / shotsFired) * 100) : 0;
  statsLabel.textContent = `SHOTS ${shotsFired} · HITS ${targetsHit} · ACC ${accuracy}%`;
}

function formatDuration(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function updateSessionTimer() {
  if (!sessionStartedAt) return;
  const now = pausedAt || performance.now();
  const formatted = formatDuration(now - sessionStartedAt - pausedDuration);
  if (formatted !== lastTimerDisplay) {
    sessionTimeLabel.textContent = formatted;
    lastTimerDisplay = formatted;
  }
  return formatted;
}


function getRecordKey(){return [(modeSelect?modeSelect.value:selectedMode),(difficultySelect?difficultySelect.value:selectedDifficulty),(mapSelect?mapSelect.value:'rainy-city')].join('|');}
function refreshMenuProfile(){
  if(menuProfile)menuProfile.textContent='LVL '+profile.level+'  ·  ₦'+profile.credits.toLocaleString()+'  ·  BEST '+profile.bestScore.toLocaleString();
  if(dailyCard){const done=profile.dailyClaimed===dailyKey;dailyCard.classList.toggle('is-complete',done);dailyCard.querySelector('[data-daily-status]').textContent=done?'COMPLETED TODAY':dailyGoal+' TARGET HITS · 120 SECONDS';}
  const recordNode=document.querySelector('#menu-record');const record=profile.records[getRecordKey()]||{score:0,accuracy:0};
  if(recordNode)recordNode.textContent='THIS SETUP BEST  '+record.score.toLocaleString()+' PTS  ·  '+record.accuracy+'% ACCURACY';
}
function refreshModeDescription(){
  if(!modeSelect||!modeDescription)return;
  const descriptions={contracts:'Keep completing escalating contracts. Your session ends when you choose.',timeattack:'Two minutes. Earn the highest score you can before the clock runs out.',precision:'A 90-second headshot-focused run. Headshots earn a large score bonus.',daily:'A rotating daily operation: land '+dailyGoal+' target hits in two minutes for a one-time reward.'};
  modeDescription.textContent=descriptions[modeSelect.value]||descriptions.contracts;
}
function recordSession(accuracy){
  const key=getRecordKey();const old=profile.records[key]||{score:0,accuracy:0,hits:0};
  const isBest=score>old.score;profile.records[key]={score:Math.max(score,old.score),accuracy:Math.max(accuracy,old.accuracy),hits:Math.max(targetsHit,old.hits)};
  profile.bestScore=Math.max(profile.bestScore,score);return isBest;
}
function registerModeHit(headshot){
  modeHits++;if(headshot)modeHeadshots++;
  if(selectedMode==='contracts'){registerContractHit();return;}
  combo++;comboTimer=5;addProgress(20+(headshot?15:0)+Math.min(combo,5)*3,25+(headshot?25:0));
  if(selectedMode==='daily'&&!dailyCompleted&&modeHits>=dailyGoal){dailyCompleted=true;profile.dailyClaimed=dailyKey;sessionContracts++;addProgress(250,800);statusLabel.textContent='DAILY OP COMPLETE · +₦800';refreshMenuProfile();}
  updateSystemsHud();
}
function updateModeHud(){
  const label=document.querySelector('#mode-label');if(label)label.textContent=selectedMode==='contracts'?'CONTRACT RUN':MODE_CONFIG[selectedMode].label+' · '+Math.ceil(modeTimeRemaining)+'s';
  const panel=document.querySelector('#systems-panel');if(panel){const heading=panel.querySelector('.system-heading');if(heading)heading.textContent=selectedMode==='contracts'?'CONTRACT':MODE_CONFIG[selectedMode].label;}
}
function saveProfile() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(profile)); } catch (error) {}
}
function xpForNextLevel() { return profile.level * 250; }
function updateSystemsHud() {
  const panel = document.querySelector('#systems-panel');
  if (!panel) return;
  const set = (selector, value) => { const node = panel.querySelector(selector); if (node) node.textContent = value; };
  set('[data-contract-progress]', selectedMode==='daily' ? Math.min(modeHits,dailyGoal)+' / '+dailyGoal : selectedMode==='contracts' ? contract.progress+' / '+contract.goal : modeHits+' HITS');
  set('[data-contract-time]', selectedMode==='contracts' ? Math.ceil(contract.remaining)+'s' : Math.ceil(modeTimeRemaining)+'s');
  set('[data-wallet]', '₦' + profile.credits.toLocaleString());
  set('[data-rank]', 'LVL ' + profile.level + ' · ' + profile.xp + ' / ' + xpForNextLevel() + ' XP');
  set('[data-combo]', combo > 1 ? '×' + combo + ' STREAK' : 'NO STREAK');
}
function addProgress(xp, credits) {
  profile.xp += xp;
  profile.credits += credits;
  sessionCredits += credits;
  while (profile.xp >= xpForNextLevel()) {
    profile.xp -= xpForNextLevel();
    profile.level++;
    statusLabel.textContent = 'RANK UP · LEVEL ' + profile.level;
  }
  saveProfile();
  updateSystemsHud();
}
function resetContract() {
  contract.goal = Math.min(8, 3 + Math.floor(profile.contractsCompleted / 2));
  contract.progress = 0;
  contract.duration = Math.max(55, 90 - profile.contractsCompleted * 2);
  contract.remaining = contract.duration;
  contract.reward = 250 + profile.contractsCompleted * 50;
  updateSystemsHud();
}
function registerContractHit() {
  combo++;
  comboTimer = 5;
  contract.progress++;
  addProgress(35 + combo * 5, 40 + Math.min(5, combo) * 15);
  if (contract.progress >= contract.goal) {
    profile.contractsCompleted++;
    sessionContracts++;
    addProgress(100, contract.reward);
    statusLabel.textContent = 'CONTRACT COMPLETE · +₦' + contract.reward;
    resetContract();
  } else updateSystemsHud();
}
function updateGameSystems(delta) {
  if (pausedAt) return;
  systemsHudClock += delta;
  if (comboTimer > 0) {
    comboTimer -= delta;
    if (comboTimer <= 0) { combo = 0; updateSystemsHud(); }
  }
  if(selectedMode!=='contracts'&&modeTimeRemaining>0){modeTimeRemaining=Math.max(0,modeTimeRemaining-delta);if(modeTimeRemaining<=0){statusLabel.textContent='TIME EXPIRED';endSession();return;}}
  if (selectedMode==='contracts'&&contract.remaining > 0) {
    contract.remaining -= delta;
    if (contract.remaining <= 0) {
      statusLabel.textContent = 'CONTRACT EXPIRED · NEW CONTRACT';
      resetContract();
    }
  }
  if (systemsHudClock >= .2) { systemsHudClock = 0; updateSystemsHud(); updateModeHud(); }
}

function updateWeaponHud(){ const w=WEAPONS[activeWeapon]; ammoLabel.textContent=ammo+' / '+w.magazine+' · RESERVE '+weaponAmmo[activeWeapon]; modeLabel.textContent=scoped?('SCOPED · '+scopeZoom+'° · '+w.name):w.name;
  const label=document.querySelector('#weapon-label'); if(label)label.textContent=w.name+' · '+AMMO_TYPES[activeAmmo].label; }
function switchWeapon(id){ if(!WEAPONS[id]||id===activeWeapon||reloadTimer>0)return; weaponAmmo[activeWeapon]=ammo; activeWeapon=id; ammo=weaponAmmo[id]; scopeZoom=WEAPONS[id].zoom; setScope(false); createRifle(); statusLabel.textContent='EQUIPPED '+WEAPONS[id].name; updateWeaponHud(); }
function setScope(value) {
  scoped = value;
  camera.fov = scoped ? scopeZoom : 70;
  camera.updateProjectionMatrix();
  scopeOverlay.style.display = scoped ? 'block' : 'none';
  crosshair.style.display = scoped ? 'none' : 'block';
  modeLabel.textContent = scoped ? 'SCOPED' : 'HIP FIRE';
  if (rifle) rifle.visible = !scoped;
  updateWeaponHud();
}

function fire(){
  if(!started||document.pointerLockElement!==renderer.domElement||reloadTimer>0)return;
  const w=WEAPONS[activeWeapon],ammoProfile=AMMO_TYPES[activeAmmo],now=performance.now();
  if(now-lastShotAt<w.delay)return;
  if(ammo<=0){statusLabel.textContent='OUT OF AMMO — PRESS R';return;}
  lastShotAt=now;ammo--;weaponAmmo[activeWeapon]=ammo;shotsFired++;updateAmmo();updateStats();
  recoil=w.recoil;boltCycle=1;
  if(muzzleFlash){muzzleFlash.visible=true;window.setTimeout(()=>{if(muzzleFlash)muzzleFlash.visible=false;},65);}
  playShotSound(activeWeapon);ejectShellCasing();

  // Shoot through the exact centre of the rendered camera view. Scoped sniper
  // shots are true centre hitscan; spread is applied in camera-space only to
  // weapons that are meant to be inaccurate.
  camera.updateMatrixWorld(true);
  const origin=new THREE.Vector3();
  camera.getWorldPosition(origin);
  const base=new THREE.Vector3();
  camera.getWorldDirection(base);
  const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
  const up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);
  const spreadScale=scoped&&activeWeapon==='sniper'?0:(scoped ? .22 : 1);
  const hits=[];
  const candidates=targets.filter(t=>!t.userData.hit).concat(vehicles);
  for(let i=0;i<w.pellets;i++){
    const dir=base.clone();
    if(spreadScale>0){
      dir.addScaledVector(right,(Math.random()-.5)*w.spread*ammoProfile.spread*spreadScale);
      dir.addScaledVector(up,(Math.random()-.5)*w.spread*ammoProfile.spread*spreadScale);
      dir.normalize();
    }
    raycaster.set(origin,dir);
    raycaster.near=0;
    raycaster.far=w.range;
    const found=raycaster.intersectObjects(candidates,true);
    if(found.length)hits.push(found[0]);
  }
  raycaster.far=180;
  hits.sort((x,y)=>x.distance-y.distance);
  const firstHit=hits[0];
  const worldObjects=scene.children.filter(o=>o!==camera&&!targets.includes(o)&&!vehicles.includes(o)&&o!==positionRig);
  raycaster.set(origin,base);raycaster.far=w.range;
  const obstruction=raycaster.intersectObjects(worldObjects,true)[0];
  if(obstruction&&(!firstHit||obstruction.distance<firstHit.distance-.08)){showBulletTrail(obstruction.point);alertNearbyPedestrians(origin);statusLabel.textContent='ROUND STOPPED · COVER';return;}
  showBulletTrail(firstHit?firstHit.point:origin.clone().addScaledVector(base,w.range));
  alertNearbyPedestrians(origin);

  const processed=new Set();
  let scored=0;
  for(const hit of hits){
    let target=hit.object;
    while(target&&!targets.includes(target)&&!vehicles.includes(target))target=target.parent;
    if(!target||processed.has(target))continue;
    processed.add(target);
    if(vehicles.includes(target)){
      const last=target.userData.lastHitAt||0;
      if(now-last>900){
        target.userData.lastHitAt=now;
        createHitEffect(hit.point,false);
        score+=50;scored+=50;
      }
      continue;
    }
    if(!targets.includes(target)||target.userData.hit)continue;
    target.userData.hit=true;
    target.userData.hitAt=now;
    target.userData.hitDirection=Math.random()>.5?1:-1;
    const headshot=hit.object.userData.isHead===true;
    let points=Math.round((headshot?w.damage:Math.round(w.damage*.4))*ammoProfile.damage);
    if(selectedMode==='precision'&&headshot)points=Math.round(points*1.8);
    createHitEffect(hit.point,headshot);
    playHitSound(headshot);
    targetsHit++;
    registerModeHit(headshot);
    score+=points;
    scored+=points;
    window.setTimeout(()=>{target.visible=false;},620);
    window.setTimeout(()=>{
      target.position.set((Math.random()-.5)*14,-1,-18-Math.random()*95);
      target.rotation.set(0,0,0);
      for(const limb of target.userData.limbs)limb.rotation.set(0,0,0);
      target.userData.phase=Math.random()*6;
      target.userData.direction=Math.random()>.5?1:-1;
      target.userData.panicTimer=0;
      target.userData.head.rotation.set(0,0,0);
      target.userData.body.rotation.set(0,0,0);
      target.userData.hit=false;
      target.visible=true;
    },2200);
  }
  if(scored>0){
    updateStats();
    scoreLabel.textContent='SCORE '+String(score).padStart(3,'0');
    statusLabel.textContent=w.pellets>1?'SHOTGUN BLAST +'+scored:(firstHit?.object.userData.isHead?'HEADSHOT +'+scored:'TARGET HIT +'+scored);
    showHitMarker();
  }else{
    statusLabel.textContent=w.pellets>1?'SHOTGUN BLAST':'SHOT FIRED';
  }
}
function reload(){
  if(!started||reloadTimer>0||ammo===WEAPONS[activeWeapon].magazine)return;
  reloadTimer=WEAPONS[activeWeapon].reload;
  statusLabel.textContent = 'RELOADING...';
  playReloadSound();
}

function endSession() {
  if (!started) return;
  const accuracy = shotsFired ? Math.round((targetsHit / shotsFired) * 100) : 0;
  profile.bestScore = Math.max(profile.bestScore, score);
  saveProfile();
  finalScore.textContent = String(score);
  finalAccuracy.textContent = `${accuracy}%`;
  finalHits.textContent = String(targetsHit);
  finalShots.textContent = String(shotsFired);
  finalTime.textContent = updateSessionTimer() || '00:00';
  const isBest=recordSession(accuracy);saveProfile();
  const systemSummary=document.querySelector('#final-systems');const record=profile.records[getRecordKey()];
  if(systemSummary)systemSummary.textContent=(isBest?'NEW PERSONAL BEST · ':'')+'₦'+sessionCredits.toLocaleString()+' earned · '+sessionContracts+' objectives · '+MODE_CONFIG[selectedMode].label+' · record '+record.score.toLocaleString()+' pts';
  const extra=document.querySelector('#final-extra');if(extra)extra.textContent=modeHits+' mode hits · '+modeHeadshots+' headshots · '+(dailyCompleted?'Daily operation cleared':'');
  started=false;isFiring=false;refreshMenuProfile();
  resultsScreen.hidden = false;
  hud.style.display = 'none';
  scopeOverlay.style.display = 'none';
  crosshair.style.display = 'none';
  if (document.pointerLockElement) document.exitPointerLock();
  statusLabel.textContent = 'SESSION COMPLETE';
}

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), .05);

  updateRain(delta);
  updateDistrictAtmosphere(delta);
  updateLightning();
  updateWindGust(delta);
  if (started) {
    updateShellCasings(delta);
    updateHitEffects(delta);
  }

  if (started) {
    if((selectedPosition==='helicopter'||selectedPosition==='car')&&positionRig){
      const f=new THREE.Vector3(Math.sin(yaw),0,-Math.cos(yaw)),r=new THREE.Vector3(Math.cos(yaw),0,Math.sin(yaw)),v=(selectedPosition==='helicopter'?20:11)*delta;
      if(keys.has('KeyW'))positionRig.position.addScaledVector(f,v);
      if(keys.has('KeyS'))positionRig.position.addScaledVector(f,-v);
      if(keys.has('KeyA')){if(selectedPosition==='helicopter')positionRig.position.addScaledVector(r,-v);else yaw+=delta*.8;}
      if(keys.has('KeyD')){if(selectedPosition==='helicopter')positionRig.position.addScaledVector(r,v);else yaw-=delta*.8;}
      if(selectedPosition==='helicopter'){
        positionRig.rotation.y=yaw;
        if(keys.has('Space'))positionRig.position.y+=v;
        if(keys.has('ControlLeft')||keys.has('ControlRight'))positionRig.position.y-=v;
        positionRig.position.y=THREE.MathUtils.clamp(positionRig.position.y,7,65);
        positionRig.position.x=THREE.MathUtils.clamp(positionRig.position.x,-85,85);
        positionRig.position.z=THREE.MathUtils.clamp(positionRig.position.z,-155,35);
        if(helicopterRotor)helicopterRotor.rotation.y+=delta*28;
        if(positionRig.userData.tailRotor)positionRig.userData.tailRotor.rotation.x+=delta*30;
        const cockpitOffset=new THREE.Vector3(0,.15,-1.05).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
        camera.position.copy(positionRig.position).add(cockpitOffset);
      }else{
        positionRig.rotation.y=yaw;
        positionRig.position.x=THREE.MathUtils.clamp(positionRig.position.x,-46,46);
        positionRig.position.z=THREE.MathUtils.clamp(positionRig.position.z,-145,15);
        const driverOffset=new THREE.Vector3(0,2.58,-.65).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);
        camera.position.copy(positionRig.position).add(driverOffset);
      }
      updateCameraRotation();
    }
    updateSessionTimer();
    updateGameSystems(delta);
    if(!started){renderer?.render(scene,camera);return;}
    if(isFiring&&WEAPONS[activeWeapon].automatic&&performance.now()-lastShotAt>=WEAPONS[activeWeapon].delay)fire();
    if (rifle) {
      recoil=Math.max(0,recoil-delta*1.4);
      weaponSway=THREE.MathUtils.lerp(weaponSway,scoped ? .0015 : .004,delta*2);
      const idleSway = Math.sin(clock.elapsedTime * 1.6) * weaponSway;
      rifle.position.x = .43 + Math.sin(clock.elapsedTime * 1.15) * weaponSway * .55;
      rifle.position.y = -.36 + Math.sin(clock.elapsedTime * 1.9 + .8) * weaponSway * .7;
      const reloadBlend=reloadTimer>0?Math.sin(Math.min(1,reloadTimer/WEAPONS[activeWeapon].reload)*Math.PI):0;
      rifle.position.z=-.62+recoil+idleSway+reloadBlend*.13;
      rifle.position.y=-.36+Math.sin(clock.elapsedTime*1.9+.8)*weaponSway*.7-reloadBlend*.2;
      rifle.rotation.x=-.025+recoil*.32+reloadBlend*.32;
      rifle.rotation.y = Math.sin(clock.elapsedTime * 1.15) * weaponSway * .7;
      boltCycle = Math.max(0, boltCycle - delta * 5.5);
      if (boltHandle) {
        // Cycle the visible side mechanism on every weapon: AR charging handle
        // and pistol slide both pull rearward, dip slightly, then return.
        const cycle = Math.sin(boltCycle * Math.PI);
        boltHandle.position.z = -.28 + cycle * .105;
        boltHandle.position.y = .065 - cycle * .025;
      }
      rifle.visible = !scoped;
    }

    // A restrained breathing drift makes scoped shots feel less perfectly static.
    if (scoped && camera) {
      const steadying = keys.has('ShiftLeft') || keys.has('ShiftRight');
      if (steadying && breathRemaining > 0) {
        breathRemaining = Math.max(0, breathRemaining - delta);
      } else if (!steadying) {
        breathRemaining = Math.min(3.2, breathRemaining + delta * .8);
      }
      const steady = steadying && breathRemaining > 0;
      const swayScale = steady ? .14 : 1;
      const breath = clock.elapsedTime;
      const swayX = Math.sin(breath * 1.15) * .00085 * swayScale;
      const swayY = Math.sin(breath * .82 + .7) * .00065 * swayScale;
      camera.rotation.y = yaw + swayX;
      camera.rotation.x = pitch + swayY;
      modeLabel.textContent = (steady ? 'STEADY AIM · ' : 'SCOPED · ') + scopeZoom + '°';
    } else if (camera) {
      updateCameraRotation();
    }
    if (reloadTimer > 0) {
      reloadTimer -= delta;
      if (reloadTimer <= 0) {
        ammo=WEAPONS[activeWeapon].magazine;
        weaponAmmo[activeWeapon]=ammo;
        updateAmmo();
        statusLabel.textContent = 'RELOADED';
      }
    }

    updateTyreSpray(delta);
    for (const vehicle of vehicles) {
      const travel=vehicle.userData.direction*vehicle.userData.speed*delta;
      vehicle.position.z+=travel;
      for(const wheel of vehicle.userData.wheels||[])wheel.rotation.x+=travel/.31;
      vehicle.userData.travelPhase+=delta*2.2;
      vehicle.position.y=-1+Math.sin(vehicle.userData.travelPhase)*.012;
      if(vehicle.position.z<-145)vehicle.position.z=-8-Math.random()*18;
      if(vehicle.position.z>-6)vehicle.position.z=-138-Math.random()*18;
    }

    for (const target of targets) {
      if (target.userData.hit) {
        const hitAge = (performance.now() - target.userData.hitAt) / 1000;
        const reaction = THREE.MathUtils.clamp(hitAge / .62, 0, 1);
        target.rotation.z = target.userData.hitDirection * Math.sin(reaction * Math.PI * .5) * .92;
        target.rotation.x = -.12 * Math.sin(reaction * Math.PI);
        target.position.y = -1 - reaction * .58;
        const [hitLeftLeg, hitRightLeg, hitLeftArm, hitRightArm] = target.userData.limbs;
        hitLeftArm.rotation.x = -.9 * reaction;
        hitRightArm.rotation.x = -.9 * reaction;
        hitLeftLeg.rotation.x = .22 * reaction;
        hitRightLeg.rotation.x = -.22 * reaction;
        if (target.userData.head) target.userData.head.rotation.z = target.userData.hitDirection * .18 * reaction;
        continue;
      }
      const data = target.userData;
      data.panicTimer = Math.max(0, (data.panicTimer || 0) - delta);
      data.pauseTimer = Math.max(0, data.pauseTimer - delta);
      const panicking = data.panicTimer > 0;
      const walking = panicking || data.pauseTimer <= 0;
      if (walking) {
        target.position.x += data.direction * data.speed * (panicking ? 2.25 : 1) * delta;
        target.position.x = THREE.MathUtils.clamp(target.position.x, -7.5, 7.5);
        if (Math.abs(target.position.x) >= 7.45) {
          data.direction *= -1;
          data.pauseTimer = .25 + Math.random() * .9;
        }
      }
      target.rotation.y = data.direction > 0 ? Math.PI / 2 : -Math.PI / 2;
      target.position.y = -1 + (walking ? Math.sin(clock.elapsedTime * 5 + data.phase) * .025 : 0);
      const stride = walking ? Math.sin(clock.elapsedTime * data.speed * 7 + data.phase) * .48 : 0;
      const [leftLeg, rightLeg, leftArm, rightArm] = data.limbs;
      leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, stride, delta * 9);
      rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, -stride, delta * 9);
      leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, -stride * .65, delta * 8);
      rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, stride * .65, delta * 8);
      if (data.head) data.head.rotation.y = Math.sin(clock.elapsedTime * .8 + data.lookPhase) * (walking ? .08 : .28);
    }
  }

  renderer?.render(scene, camera);
}

endSessionButton.addEventListener('click', endSession);
replayButton.addEventListener('click', () => window.location.reload());
if(modeSelect)modeSelect.addEventListener('change',()=>{refreshModeDescription();refreshMenuProfile();});
if(difficultySelect)difficultySelect.addEventListener('change',refreshMenuProfile);
if(mapSelect)mapSelect.addEventListener('change',()=>{refreshMenuProfile();if(!started)rebuildSelectedMap(mapSelect.value);});
if(positionSelect)positionSelect.addEventListener('change',()=>{selectedPosition=positionSelect.value;createShootingPosition(selectedPosition);});
refreshModeDescription();refreshMenuProfile();

startButton.addEventListener('click', () => {
  try { ensureAudioContext(); startRainAmbience(); } catch (error) { /* Audio is optional. */ }
  if (!started) {
    selectedDifficulty = difficultySelect.value;
    selectedMode=modeSelect?modeSelect.value:'contracts';modeTimeRemaining=MODE_CONFIG[selectedMode].duration;modeHits=0;modeHeadshots=0;dailyCompleted=profile.dailyClaimed===dailyKey;updateModeHud();
    const difficultySettings = {
      relaxed: { speed: .72, scale: 1.2 },
      standard: { speed: 1, scale: 1 },
      expert: { speed: 1.45, scale: .78 }
    };
    const settings = difficultySettings[selectedDifficulty] || difficultySettings.standard;
    for (const target of targets) {
      target.userData.speed *= settings.speed;
      target.scale.setScalar(settings.scale);
    }
    started=true;
    for(const id of weaponOrder)weaponAmmo[id]=WEAPONS[id].magazine;
    ammo=WEAPONS[activeWeapon].magazine;updateWeaponHud();
    sessionStartedAt=performance.now();
    sessionCredits=0; sessionContracts=0; combo=0; comboTimer=0; resetContract();
    pausedAt = 0;
    pausedDuration = 0;
    loading.style.display = 'none';
    hud.style.display = 'block';
    crosshair.style.display = 'block';
    statusLabel.textContent = selectedMode==='daily'&&dailyCompleted?'DAILY OP ALREADY CLEARED · REPLAY':'ROOFTOP READY';
    updateModeHud();
  }
  renderer.domElement.requestPointerLock?.();
});

document.addEventListener('pointerlockchange', () => {
  if (!started) return;
  if(document.pointerLockElement!==renderer.domElement)isFiring=false;
  if (document.pointerLockElement !== renderer.domElement) {
    if (!pausedAt && !resultsScreen.hidden) return;
    if (!pausedAt) pausedAt = performance.now();
    startScreen.style.display = 'flex';
    startScreen.classList.add('is-paused');
    startScreen.querySelector('h1').textContent = 'PAUSED';
    startButton.textContent = 'RESUME';
    hud.style.display = 'none';
    setScope(false);
  } else {
    if (pausedAt) {
      pausedDuration += performance.now() - pausedAt;
      pausedAt = 0;
    }
    startScreen.style.display = 'none';
    startScreen.classList.remove('is-paused');
    hud.style.display = 'block';
  }
});

document.addEventListener('mousemove', event => {
  if (!started || document.pointerLockElement !== renderer?.domElement) return;
  const sensitivity = scoped ? .0011 : .002;
  yaw -= event.movementX * sensitivity;
  pitch -= event.movementY * sensitivity;
  pitch = THREE.MathUtils.clamp(pitch, -1.25, .65);
  updateCameraRotation();
});

game.addEventListener('contextmenu', event => event.preventDefault());
game.addEventListener('wheel',event=>{if(!scoped||!started)return;event.preventDefault();scopeZoom=THREE.MathUtils.clamp(scopeZoom+Math.sign(event.deltaY)*2,8,65);camera.fov=scopeZoom;camera.updateProjectionMatrix();updateWeaponHud();},{passive:false});
game.addEventListener('mousedown', event => {
  if (!started || document.pointerLockElement !== renderer.domElement) return;
  if (event.button === 2) setScope(true);
  if(event.button===0){isFiring=true;fire();}
});
game.addEventListener('mouseup',event=>{
  if(event.button===0)isFiring=false;
  if(event.button===2&&scoped)setScope(false);
});

window.addEventListener('keydown',event=>{
  keys.add(event.code);
  if(event.code==='KeyR')reload();
  if(event.code==='Digit1')switchWeapon('sniper');
  if(event.code==='Digit2')switchWeapon('rifle');
  if(event.code==='Digit3')switchWeapon('pistol');
  if(event.code==='Digit4')switchWeapon('shotgun');
  if(event.code==='KeyQ')switchWeapon(weaponOrder[(weaponOrder.indexOf(activeWeapon)+1)%weaponOrder.length]);
  if(event.code==='KeyV'){activeAmmo=ammoOrder[(ammoOrder.indexOf(activeAmmo)+1)%ammoOrder.length];updateWeaponHud();statusLabel.textContent='AMMO: '+AMMO_TYPES[activeAmmo].label;}
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => { keys.clear(); isFiring=false; });
window.addEventListener('resize', () => {
  if (!camera || !renderer) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

try {
  qualityLevel = graphicsSelect ? graphicsSelect.value : 'medium';
  qualitySettings = QUALITY_PRESETS[qualityLevel] || QUALITY_PRESETS.medium;
  selectedPosition=positionSelect?positionSelect.value:'short';
  createCity(mapSelect ? mapSelect.value : 'rainy-city');
  if (graphicsSelect) graphicsSelect.addEventListener('change', () => {
    qualityLevel = graphicsSelect.value;
    qualitySettings = QUALITY_PRESETS[qualityLevel] || QUALITY_PRESETS.medium;
    renderer.setPixelRatio(Math.min(devicePixelRatio, qualitySettings.pixelRatio));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = qualityLevel === 'high';
    const sun = scene.children.find(object => object.isDirectionalLight && object !== lightningLight);
    if (sun) sun.castShadow = qualityLevel === 'high';
    if (rainGeometry) rainGeometry.setDrawRange(0, qualitySettings.rain * 2);
  });

  loading.style.display = 'none';
  animate();
} catch (error) {
  loading.querySelector('p').textContent = 'Unable to initialize graphics. Try a browser with WebGL enabled.';
  console.error(error);
}
