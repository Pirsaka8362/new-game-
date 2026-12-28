import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { GLTFLoader } from "https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";
import { CHARACTERS, FIREBASE_DB_URL, ROOM_CODE } from "./characters.js";

const clientId = "u_" + Math.random().toString(36).slice(2, 7);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x11151c);
scene.fog = new THREE.FogExp2(0x11151c, 0.032);

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("view"), antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

scene.add(new THREE.AmbientLight(0x64748b, 0.65));
const keyLight = new THREE.DirectionalLight(0xcbd5e1, 1.35);
keyLight.position.set(4, 9, 8);
scene.add(keyLight);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.MeshStandardMaterial({ color: 0x191e27, roughness: 0.95 })
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

const grid = new THREE.GridHelper(80, 80, 0x2c3545, 0x202733);
grid.position.y = 0.01;
scene.add(grid);

function makeLabel(text) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(10, 14, 20, 0.75)";
  g.fillRect(20, 12, 216, 40);
  g.fillStyle = "#e2e8f0";
  g.font = "600 24px system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 128, 32);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true }));
  sprite.scale.set(1.5, 0.36, 1);
  sprite.position.y = 2.22;
  return sprite;
}

function createFallbackCharacter(ch, x, z, labelText) {
  const group = new THREE.Group();
  const s = ch.build;
  const skinMat = new THREE.MeshStandardMaterial({ color: ch.skin, roughness: 0.85 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: ch.shirt, roughness: 0.92 });
  const hairMat = new THREE.MeshStandardMaterial({ color: ch.hair, roughness: 0.95 });
  const pantMat = new THREE.MeshStandardMaterial({ color: ch.pants, roughness: 0.94 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x141212, roughness: 0.6 });

  const legGeo = new THREE.CylinderGeometry(0.085 * s, 0.07 * s, 0.72, 10);
  const leftLegGroup = new THREE.Group(); leftLegGroup.position.set(-0.14 * s, 0.78, 0);
  const lLeg = new THREE.Mesh(legGeo, pantMat); lLeg.position.y = -0.36; leftLegGroup.add(lLeg);

  const rightLegGroup = new THREE.Group(); rightLegGroup.position.set(0.14 * s, 0.78, 0);
  const rLeg = new THREE.Mesh(legGeo, pantMat); rLeg.position.y = -0.36; rightLegGroup.add(rLeg);
  group.add(leftLegGroup, rightLegGroup);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25 * s, 0.19 * s, 0.66, 12), shirtMat);
  torso.scale.set(1.12, 1, 0.68); torso.position.y = 1.12;
  group.add(torso);

  const armGeo = new THREE.CylinderGeometry(0.065 * s, 0.055 * s, 0.56, 10);
  const leftArmGroup = new THREE.Group(); leftArmGroup.position.set(-0.33 * s, 1.38, 0);
  const lArm = new THREE.Mesh(armGeo, shirtMat); lArm.position.y = -0.28; leftArmGroup.add(lArm);

  const rightArmGroup = new THREE.Group(); rightArmGroup.position.set(0.33 * s, 1.38, 0);
  const rArm = new THREE.Mesh(armGeo, shirtMat); rArm.position.y = -0.28; rightArmGroup.add(rArm);
  group.add(leftArmGroup, rightArmGroup);

  const headGroup = new THREE.Group(); headGroup.position.y = 1.71;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 16), skinMat);
  head.scale.set(ch.jaw, 1.12, 0.96);
  headGroup.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.021, 8, 8);
  const lEye = new THREE.Mesh(eyeGeo, darkMat); lEye.position.set(-0.062 * ch.jaw, 0.015, 0.168);
  const rEye = new THREE.Mesh(eyeGeo, darkMat); rEye.position.set( 0.062 * ch.jaw, 0.015, 0.168);
  headGroup.add(lEye, rEye);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  cap.scale.set(ch.jaw, 1.12, 1.02); cap.position.y = 0.03;
  headGroup.add(cap);

  group.add(headGroup, makeLabel(labelText));
  group.position.set(x, 0, z);
  group.userData = { baseX: x, baseZ: z, leftLegGroup, rightLegGroup, leftArmGroup, rightArmGroup, torso, isFallback: true };
  return group;
}

const botGroup = new THREE.Group();
scene.add(botGroup);

let glbTemplate = null;
let glbAnimations = [];
let botMeshes = [];
let myCharId = "furkan";
let animMode = "idle";
let botsEnabled = true;

const modelStatus = document.getElementById("modelStatus");
const selectEl = document.getElementById("myCharSelect");

CHARACTERS.forEach(c => {
  const opt = document.createElement("option");
  opt.value = c.id;
  opt.textContent = `${c.name} (1. Şahıs)`;
  selectEl.appendChild(opt);
});
selectEl.value = myCharId;

function rebuildBots() {
  while (botGroup.children.length) botGroup.remove(botGroup.children[0]);
  const others = CHARACTERS.filter(c => c.id !== myCharId).slice(0, 5);
  const pos = [[-4.4, -6.2], [-2.2, -6.6], [0, -7.0], [2.2, -6.6], [4.4, -6.2]];

  botMeshes = others.map((ch, i) => {
    const [x, z] = pos[i];
    if (glbTemplate) {
      const wrap = new THREE.Group();
      const model = glbTemplate.clone(true);
      model.scale.setScalar(ch.build);
      wrap.add(model, makeLabel(`${ch.name} (Bot)`));
      wrap.position.set(x, 0, z);

      const mixer = new THREE.AnimationMixer(model);
      const actions = {};
      glbAnimations.forEach(clip => { actions[clip.name.toLowerCase()] = mixer.clipAction(clip); });
      const idleAction = actions.idle || Object.values(actions)[0];
      if (idleAction) idleAction.play();

      wrap.userData = { baseX: x, baseZ: z, mixer, actions, activeName: "", isFallback: false };
      botGroup.add(wrap);
      return wrap;
    }
    const fb = createFallbackCharacter(ch, x, z, `${ch.name} (Bot)`);
    botGroup.add(fb);
    return fb;
  });
}

const loader = new GLTFLoader();
loader.load(
  "./assets/character.glb",
  (gltf) => {
    glbTemplate = gltf.scene;
    glbAnimations = gltf.animations || [];
    modelStatus.textContent = "Model: character.glb aktif";
    rebuildBots();
  },
  undefined,
  () => {
    modelStatus.textContent = "Model: yedek (character.glb yok)";
    rebuildBots();
  }
);

selectEl.onchange = () => { myCharId = selectEl.value; rebuildBots(); pushPos(); };

const player = { x: 0, y: 1.65, z: 0, yaw: 0, pitch: 0 };
const keys = {};
let joy = { x: 0, y: 0 };
window.addEventListener("keydown", e => keys[e.key.toLowerCase()] = true);
window.addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);

let looking = false, lastX = 0, lastY = 0;
const viewEl = document.getElementById("view");
viewEl.addEventListener("pointerdown", e => { looking = true; lastX = e.clientX; lastY = e.clientY; });
window.addEventListener("pointerup", () => { looking = false; });
window.addEventListener("pointermove", e => {
  if (!looking) return;
  player.yaw -= (e.clientX - lastX) * 0.0045;
  player.pitch = Math.max(-1.1, Math.min(1.1, player.pitch - (e.clientY - lastY) * 0.0045));
  lastX = e.clientX; lastY = e.clientY;
});

const pad = document.getElementById("pad");
const stick = document.getElementById("stick");
function setStick(cx, cy) {
  const r = pad.getBoundingClientRect();
  const dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
  const max = 34, dist = Math.hypot(dx, dy) || 1, cl = Math.min(max, dist);
  const nx = (dx / dist) * cl, ny = (dy / dist) * cl;
  stick.style.transform = `translate(${nx}px, ${ny}px)`;
  joy = { x: nx / max, y: ny / max };
}
pad.addEventListener("pointerdown", e => { e.stopPropagation(); pad.setPointerCapture(e.pointerId); setStick(e.clientX, e.clientY); });
pad.addEventListener("pointermove", e => { if (e.buttons || e.pointerType === "touch") setStick(e.clientX, e.clientY); });
pad.addEventListener("pointerup", () => { stick.style.transform = "translate(0,0)"; joy = { x: 0, y: 0 }; });

const botToggle = document.getElementById("botToggle");
botToggle.onclick = () => {
  botsEnabled = !botsEnabled;
  botGroup.visible = botsEnabled;
  botToggle.textContent = botsEnabled ? "Botlar: Açık (5)" : "Botlar: Kapalı";
  botToggle.classList.toggle("ok", botsEnabled);
};

document.querySelectorAll("#animBar button[data-anim]").forEach(btn => {
  btn.onclick = () => {
    animMode = btn.dataset.anim;
    document.querySelectorAll("#animBar button[data-anim]").forEach(b => b.classList.toggle("active", b === btn));
  };
});

document.getElementById("resetBtn").onclick = () => { player.x = 0; player.z = 0; player.yaw = 0; player.pitch = 0; };

const syncText = document.getElementById("syncText");
async function pushPos() {
  try {
    await fetch(`${FIREBASE_DB_URL}/rooms/${ROOM_CODE}/players/${clientId}.json`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ char: myCharId, x: player.x, z: player.z, yaw: player.yaw, anim: animMode, ts: Date.now() })
    });
    syncText.textContent = `Senkron: Online (${ROOM_CODE})`;
  } catch (_) { syncText.textContent = "Senkron: Yerel mod"; }
}
setInterval(pushPos, 1500);
pushPos();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let last = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - last) / 1000);
  const t = now / 1000;
  last = now;

  let moveF = -joy.y, moveR = joy.x;
  if (keys["w"] || keys["arrowup"]) moveF += 1;
  if (keys["s"] || keys["arrowdown"]) moveF -= 1;
  if (keys["d"] || keys["arrowright"]) moveR += 1;
  if (keys["a"] || keys["arrowleft"]) moveR -= 1;

  const speed = animMode === "run" ? 6.2 : 3.4;
  const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
  if (Math.hypot(moveF, moveR) > 0.05) {
    player.x += (-sin * moveF + cos * moveR) * speed * dt;
    player.z += (-cos * moveF - sin * moveR) * speed * dt;
  }

  camera.position.set(player.x, player.y, player.z);
  camera.rotation.order = "YXZ";
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;

  botMeshes.forEach((m, i) => {
    const u = m.userData;
    if (!u.isFallback) {
      if (u.mixer) u.mixer.update(dt);
      const target = u.actions?.[animMode] || u.actions?.idle;
      if (target && u.activeName !== animMode) {
        Object.values(u.actions).forEach(a => a.stop());
        target.reset().play();
        u.activeName = animMode;
      }
      m.position.x = animMode === "scared" ? u.baseX + Math.sin(t * 42 + i) * 0.05 : u.baseX;
      return;
    }

    const rate = animMode === "run" ? 12 : animMode === "walk" ? 6.5 : 2.5;
    const amp = animMode === "run" ? 0.85 : animMode === "walk" ? 0.5 : 0;
    if (animMode === "scared") {
      m.position.x = u.baseX + Math.sin(t * 42 + i) * 0.05;
      u.leftArmGroup.rotation.x = -1.1; u.rightArmGroup.rotation.x = -1.1;
      u.leftLegGroup.rotation.x = 0; u.rightLegGroup.rotation.x = 0;
    } else {
      m.position.x = u.baseX;
      const sw = Math.sin(t * rate + i * 0.9) * amp;
      u.leftLegGroup.rotation.x = sw; u.rightLegGroup.rotation.x = -sw;
      u.leftArmGroup.rotation.x = -sw * 0.8; u.rightArmGroup.rotation.x = sw * 0.8;
      u.torso.position.y = 1.12 + Math.sin(t * 2.8 + i) * 0.015;
    }
  });

  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
